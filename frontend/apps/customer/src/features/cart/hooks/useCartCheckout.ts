import { LahmApiError } from '@lahm/api';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useMemo, useRef, useState } from 'react';
import { Alert } from 'react-native';
import { homeQueryKeys } from '../../home/hooks/useHomeDiscovery';
import { checkDeliveryServiceability } from '../../home/services/homeDiscovery.service';
import { useCustomerHomeStore } from '../../home/stores/useCustomerHomeStore';
import { useOrderPlacementResultStore } from '../../orders/stores/useOrderPlacementResultStore';
import type { OrderPlacementContextSnapshot } from '../../orders/types/orderResult.types';
import { storefrontQueryKeys } from '../../storefront/hooks/useOutletStorefront';
import {
  computeNextStepQuantity,
  parseNullableNumeric,
  parseNumeric,
  type ServerCart,
} from '../../storefront/types/storefront.types';
import {
  acknowledgeServerPriceChange,
  clearServerCart,
  createCheckoutQuote,
  createOrderIdempotencyKey,
  fetchOutletDetail,
  fetchServerCart,
  hasCartAccessToken,
  isCartBackendConfigured,
  placeCustomerOrder,
  removeServerCartItem,
  updateServerCartItem,
  validateServerCart,
} from '../services/cartCheckout.service';
import { getGuestSubtotal, useGuestCartStore } from '../stores/useGuestCartStore';
import type {
  CartOutletInfo,
  CartSyncStatus,
  DisplayCartItem,
  PaymentMethod,
} from '../types/cart.types';

export type CartNotice = {
  tone: 'info' | 'warning' | 'error';
  message: string;
  retryKind?: 'refresh' | 'place_order';
};

function roundCurrency(value: number): number {
  return Math.round(value * 100) / 100;
}

export function useCartCheckout() {
  const queryClient = useQueryClient();

  const selectedLocation = useCustomerHomeStore((state) => state.selectedLocation);
  const isAuthenticated = useCustomerHomeStore((state) => state.isAuthenticated);
  const isOffline = useCustomerHomeStore((state) => state.isOffline);

  const guestOutletId = useGuestCartStore((state) => state.outletId);
  const guestOutletName = useGuestCartStore((state) => state.outletName);
  const guestItems = useGuestCartStore((state) => state.items);
  const guestUpdateQuantity = useGuestCartStore((state) => state.updateQuantity);
  const guestClearCart = useGuestCartStore((state) => state.clearCart);

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('COD');
  const [pendingItemKeys, setPendingItemKeys] = useState<string[]>([]);
  const [isClearingCart, setIsClearingCart] = useState(false);
  const [isSubmittingOrder, setIsSubmittingOrder] = useState(false);
  const [actionNotice, setActionNotice] = useState<CartNotice | null>(null);

  const setPlacedResult = useOrderPlacementResultStore(
    (state) => state.setPlacedResult,
  );
  const setFailedResult = useOrderPlacementResultStore(
    (state) => state.setFailedResult,
  );
  const setUncertainResult = useOrderPlacementResultStore(
    (state) => state.setUncertainResult,
  );

  const pendingPromisesRef = useRef<Map<string, Promise<void>>>(new Map());
  const idempotencyRef = useRef<{ signature: string; key: string } | null>(null);

  const isBackendConfigured = isCartBackendConfigured();
  const hasAuthToken = hasCartAccessToken();
  const missingAuthCredentials =
    isBackendConfigured && isAuthenticated && !isOffline && !hasAuthToken;
  const canFetchAuth =
    isBackendConfigured && isAuthenticated && hasAuthToken && !isOffline;

  const locationKey = selectedLocation
    ? `${selectedLocation.id ?? ''}:${selectedLocation.latitude ?? ''}:${selectedLocation.longitude ?? ''}:${selectedLocation.postalCode ?? ''}`
    : 'none';

  const serviceabilityQuery = useQuery({
    queryKey: homeQueryKeys.serviceability(locationKey),
    queryFn: () => {
      if (!selectedLocation) {
        return Promise.reject(new Error('No location selected'));
      }
      return checkDeliveryServiceability(selectedLocation);
    },
    enabled: isBackendConfigured && selectedLocation !== null && !isOffline,
  });

  const cartQuery = useQuery({
    queryKey: storefrontQueryKeys.cartDetail,
    queryFn: fetchServerCart,
    enabled: canFetchAuth,
  });

  const serverCart = isAuthenticated ? (cartQuery.data ?? null) : null;
  const activeOutletId = isAuthenticated ? (serverCart?.outletId ?? null) : guestOutletId;

  const outletQuery = useQuery({
    queryKey: storefrontQueryKeys.outlet(activeOutletId ?? ''),
    queryFn: () => {
      if (!activeOutletId) {
        return Promise.reject(new Error('No active outlet'));
      }
      return fetchOutletDetail(activeOutletId);
    },
    enabled:
      isBackendConfigured &&
      !isOffline &&
      typeof activeOutletId === 'string' &&
      activeOutletId.length > 0,
  });

  const deliveryAddressId = selectedLocation?.id ?? '';

  const validateQuery = useQuery({
    queryKey: [
      'customer',
      'cart',
      'validate',
      serverCart?.version ?? 0,
      deliveryAddressId,
    ] as const,
    queryFn: () =>
      validateServerCart(
        deliveryAddressId ? { deliveryAddressId } : undefined,
      ),
    enabled:
      canFetchAuth &&
      serverCart !== null &&
      serverCart.items.length > 0,
  });

  const outletInfo = useMemo<CartOutletInfo | null>(() => {
    if (!activeOutletId) {
      return null;
    }
    const detail = outletQuery.data ?? null;
    const validation = validateQuery.data ?? null;
    const fallbackName = isAuthenticated
      ? (serverCart?.outletName ?? 'Outlet')
      : (guestOutletName ?? 'Outlet');

    const isOpen =
      validation?.outletIsOpen ?? detail?.isOpen ?? true;
    const orderingEnabled =
      validation?.outletOrderingEnabled ?? detail?.orderingEnabled ?? true;
    const statusKnown =
      validation?.outletIsOpen !== undefined || Boolean(detail);

    return {
      id: activeOutletId,
      name: detail?.name ?? fallbackName,
      category: detail?.category,
      isOpen,
      orderingEnabled,
      statusKnown,
      statusMessage: validation?.outletStatusMessage ?? detail?.statusMessage ?? null,
      detail,
    };
  }, [
    activeOutletId,
    guestOutletName,
    isAuthenticated,
    outletQuery.data,
    serverCart?.outletName,
    validateQuery.data,
  ]);

  const displayItems = useMemo<DisplayCartItem[]>(() => {
    if (!isAuthenticated) {
      return guestItems.map((item) => {
        const overMax =
          item.maxOrderQty !== null && item.quantity > item.maxOrderQty;
        const overStock =
          item.availableStock !== null && item.quantity > item.availableStock;
        const stockShortage = overMax || overStock;
        const shortageMessage = overStock
          ? `Only ${item.availableStock} available`
          : overMax
            ? `Maximum ${item.maxOrderQty} per order`
            : null;

        return {
          key: item.key,
          outletProductId: item.outletProductId,
          productId: item.productId,
          variantId: item.variantId,
          name: item.name,
          variantLabel: item.variantLabel ?? null,
          imageUrl: item.imageUrl ?? null,
          unitPrice: item.unitPrice,
          quantity: item.quantity,
          lineTotal: item.isAvailable
            ? roundCurrency(item.unitPrice * item.quantity)
            : 0,
          isAvailable: item.isAvailable,
          minOrderQty: item.minOrderQty,
          maxOrderQty: item.maxOrderQty,
          orderQtyStep: item.orderQtyStep,
          availableStock: item.availableStock,
          stockShortage,
          shortageMessage,
          requiresPriceAck: false,
          previousPrice: null,
          priceVersion: null,
        };
      });
    }

    if (!serverCart) {
      return [];
    }

    const validationMap = new Map(
      (validateQuery.data?.items ?? []).map((entry) => [entry.cartItemId, entry]),
    );

    return serverCart.items.map((item) => {
      const val = validationMap.get(item.id);
      const quantity = parseNumeric(item.quantity, 0);
      const unitPrice =
        val && val.currentPrice !== null
          ? parseNumeric(val.currentPrice, parseNumeric(item.unitPrice, 0))
          : parseNumeric(item.unitPrice, 0);

      const isAvailable = val ? val.isAvailable : item.isAvailable;
      const availableStock = val?.availableStock ?? null;
      const maxOrderQty = val?.maxOrderQty ?? null;
      const minOrderQty = val?.minOrderQty ?? 1;
      const orderQtyStep = val?.orderQtyStep ?? 1;

      const overMax = maxOrderQty !== null && quantity > maxOrderQty;
      const overStock = availableStock !== null && quantity > availableStock;
      const stockShortage = Boolean(val?.stockShortage || overMax || overStock);

      const shortageMessage =
        val?.shortageMessage?.trim() ||
        (overStock && availableStock !== null
          ? `Only ${availableStock} available`
          : overMax && maxOrderQty !== null
            ? `Maximum ${maxOrderQty} per order`
            : stockShortage
              ? 'Reduce quantity to match available stock'
              : null);

      const previousPrice = parseNullableNumeric(val?.previousPrice);
      const requiresPriceAck = Boolean(
        val?.requiresPriceAck &&
          previousPrice !== null &&
          previousPrice < unitPrice,
      );

      return {
        key: `${item.id}:${item.variantId}`,
        serverItemId: item.id,
        outletProductId: item.outletProductId,
        productId: item.productId,
        variantId: item.variantId,
        name: item.name,
        variantLabel: item.variantLabel ?? null,
        imageUrl: item.imageUrl ?? null,
        unitPrice,
        quantity,
        lineTotal: isAvailable ? roundCurrency(unitPrice * quantity) : 0,
        isAvailable,
        minOrderQty,
        maxOrderQty,
        orderQtyStep,
        availableStock,
        stockShortage,
        shortageMessage,
        requiresPriceAck,
        previousPrice,
        priceVersion: val?.priceVersion ?? null,
      };
    });
  }, [guestItems, isAuthenticated, serverCart, validateQuery.data?.items]);

  const availableItems = useMemo(
    () => displayItems.filter((item) => item.isAvailable),
    [displayItems],
  );
  const unavailableCount = displayItems.length - availableItems.length;
  const availableUnitsCount = useMemo(
    () =>
      availableItems.reduce(
        (sum, item) => sum + Math.max(0, item.quantity),
        0,
      ),
    [availableItems],
  );

  const hasStockShortage = displayItems.some(
    (item) => item.isAvailable && item.stockShortage,
  );
  const hasUnackedPriceRise = displayItems.some(
    (item) => item.isAvailable && item.requiresPriceAck,
  );

  const isOutletOrderingAllowed = Boolean(
    outletInfo ? outletInfo.isOpen && outletInfo.orderingEnabled : true,
  );

  const serviceable =
    selectedLocation === null ? null : (serviceabilityQuery.data?.serviceable ?? null);

  const serviceabilityError =
    isBackendConfigured && selectedLocation !== null && !isOffline && serviceabilityQuery.isError
      ? serviceabilityQuery.error
      : null;

  const canFetchQuote =
    canFetchAuth &&
    serverCart !== null &&
    availableItems.length > 0 &&
    deliveryAddressId.length > 0 &&
    serviceable !== false &&
    isOutletOrderingAllowed &&
    !hasStockShortage &&
    !hasUnackedPriceRise &&
    validateQuery.isSuccess;

  const quoteQuery = useQuery({
    queryKey: [
      'customer',
      'checkout',
      'quote',
      serverCart?.id ?? '',
      serverCart?.version ?? 0,
      deliveryAddressId,
      paymentMethod,
    ] as const,
    queryFn: () => {
      if (!serverCart || !deliveryAddressId) {
        return Promise.reject(new Error('Cart or address unavailable for quote'));
      }
      return createCheckoutQuote({
        cartId: serverCart.id,
        cartVersion: serverCart.version,
        deliveryAddressId,
        paymentMethod,
      });
    },
    enabled: canFetchQuote,
  });

  const quote = isAuthenticated ? (quoteQuery.data ?? null) : null;

  const guestSubtotal = useMemo(
    () => getGuestSubtotal(guestItems),
    [guestItems],
  );

  const syncServerCartCache = useCallback(
    (nextCart: ServerCart | null) => {
      queryClient.setQueryData(storefrontQueryKeys.cartDetail, nextCart);
      queryClient.setQueryData(homeQueryKeys.cartCount, {
        distinctItemCount: nextCart?.distinctItemCount ?? 0,
      });
      void queryClient.invalidateQueries({ queryKey: ['customer', 'cart', 'validate'] });
      void queryClient.invalidateQueries({ queryKey: ['customer', 'checkout', 'quote'] });
    },
    [queryClient],
  );

  const syncPendingState = useCallback(() => {
    setPendingItemKeys(Array.from(pendingPromisesRef.current.keys()));
  }, []);

  const runItemTask = useCallback(
    async (itemKey: string, task: () => Promise<void>) => {
      if (pendingPromisesRef.current.has(itemKey)) {
        return;
      }
      const promise = (async () => {
        try {
          await task();
        } finally {
          pendingPromisesRef.current.delete(itemKey);
          syncPendingState();
        }
      })();
      pendingPromisesRef.current.set(itemKey, promise);
      syncPendingState();
      await promise;
    },
    [syncPendingState],
  );

  const handleServerMutationError = useCallback(
    async (error: unknown, fallbackMessage: string) => {
      if (error instanceof LahmApiError && error.status === 409) {
        await Promise.allSettled([
          cartQuery.refetch(),
          validateQuery.refetch(),
          quoteQuery.refetch(),
        ]);
        setActionNotice({
          tone: 'warning',
          message:
            'Your cart changed on another device. We loaded the latest version — please try again.',
        });
        return;
      }

      const message =
        error instanceof LahmApiError ? error.message : fallbackMessage;
      setActionNotice({ tone: 'error', message, retryKind: 'refresh' });
    },
    [cartQuery, quoteQuery, validateQuery],
  );

  const adjustItemQuantity = useCallback(
    (item: DisplayCartItem, direction: 'increment' | 'decrement') => {
      setActionNotice(null);

      // Revised SRS: controls stay enabled offline; tapping shows an error and queues NOTHING.
      if (isOffline) {
        setActionNotice({
          tone: 'error',
          message: "You're offline. Reconnect to update your cart.",
        });
        return;
      }

      if (!item.isAvailable || isClearingCart || isSubmittingOrder) {
        return;
      }

      if (pendingPromisesRef.current.has(item.key)) {
        return;
      }

      const { nextQty, blockedReason } = computeNextStepQuantity({
        currentQty: item.quantity,
        direction,
        minOrderQty: item.minOrderQty,
        maxOrderQty: item.maxOrderQty,
        orderQtyStep: item.orderQtyStep,
        availableStock: item.availableStock,
      });

      if (blockedReason === 'stock') {
        setActionNotice({
          tone: 'warning',
          message: `Maximum available stock reached for ${item.name}.`,
        });
        return;
      }
      if (blockedReason === 'max') {
        setActionNotice({
          tone: 'warning',
          message: `Maximum order quantity reached for ${item.name}.`,
        });
        return;
      }

      if (!isAuthenticated) {
        guestUpdateQuantity(item.key, nextQty);
        return;
      }

      if (!hasCartAccessToken()) {
        setActionNotice({
          tone: 'error',
          message: 'Please sign in again to update your cart.',
        });
        return;
      }
      if (cartQuery.isLoading || cartQuery.isError || !serverCart) {
        void cartQuery.refetch();
        setActionNotice({
          tone: 'warning',
          message: 'Refreshing your cart first — please try again in a moment.',
        });
        return;
      }

      const serverItemId = item.serverItemId;
      if (!serverItemId) {
        return;
      }
      const expectedVersion = serverCart.version;

      void runItemTask(item.key, async () => {
        try {
          const updatedCart =
            nextQty <= 0
              ? await removeServerCartItem({
                  itemId: serverItemId,
                  expectedVersion,
                })
              : await updateServerCartItem({
                  itemId: serverItemId,
                  quantity: nextQty,
                  expectedVersion,
                });
          syncServerCartCache(updatedCart);
        } catch (error) {
          await handleServerMutationError(
            error,
            'Could not update item quantity right now.',
          );
        }
      });
    },
    [
      cartQuery,
      guestUpdateQuantity,
      handleServerMutationError,
      isAuthenticated,
      isClearingCart,
      isOffline,
      isSubmittingOrder,
      runItemTask,
      serverCart,
      syncServerCartCache,
    ],
  );

  const removeItem = useCallback(
    (item: DisplayCartItem) => {
      setActionNotice(null);

      if (isOffline) {
        setActionNotice({
          tone: 'error',
          message: "You're offline. Reconnect to update your cart.",
        });
        return;
      }

      if (isClearingCart || isSubmittingOrder) {
        return;
      }

      const executeRemoval = async () => {
        const existingInFlight = pendingPromisesRef.current.get(item.key);
        if (existingInFlight) {
          await existingInFlight;
        }

        if (!isAuthenticated) {
          guestUpdateQuantity(item.key, 0);
          return;
        }

        const latestCart =
          queryClient.getQueryData<ServerCart>(storefrontQueryKeys.cartDetail) ??
          serverCart;
        if (!latestCart || !item.serverItemId) {
          return;
        }

        // Item might already have been removed if the in-flight update decremented to 0.
        const stillExists = latestCart.items.some(
          (entry) => entry.id === item.serverItemId,
        );
        if (!stillExists) {
          return;
        }

        await runItemTask(item.key, async () => {
          try {
            const updatedCart = await removeServerCartItem({
              itemId: item.serverItemId as string,
              expectedVersion: latestCart.version,
            });
            syncServerCartCache(updatedCart);
          } catch (error) {
            await handleServerMutationError(
              error,
              'Could not remove item right now.',
            );
          }
        });
      };

      void executeRemoval();
    },
    [
      guestUpdateQuantity,
      handleServerMutationError,
      isAuthenticated,
      isClearingCart,
      isOffline,
      isSubmittingOrder,
      queryClient,
      runItemTask,
      serverCart,
      syncServerCartCache,
    ],
  );

  const acknowledgePriceChange = useCallback(
    (item: DisplayCartItem) => {
      setActionNotice(null);

      if (isOffline) {
        setActionNotice({
          tone: 'error',
          message: "You're offline. Reconnect to acknowledge price changes.",
        });
        return;
      }

      if (!isAuthenticated || !item.serverItemId || item.priceVersion === null) {
        return;
      }

      void runItemTask(item.key, async () => {
        try {
          await acknowledgeServerPriceChange({
            itemId: item.serverItemId as string,
            priceVersion: item.priceVersion as string | number,
            displayedPrice: item.unitPrice,
          });
          await Promise.allSettled([
            cartQuery.refetch(),
            validateQuery.refetch(),
            quoteQuery.refetch(),
          ]);
        } catch (error) {
          await handleServerMutationError(
            error,
            'Could not acknowledge price update. Please try again.',
          );
        }
      });
    },
    [
      cartQuery,
      handleServerMutationError,
      isAuthenticated,
      isOffline,
      quoteQuery,
      runItemTask,
      validateQuery,
    ],
  );

  const clearEntireCart = useCallback(() => {
    setActionNotice(null);

    if (isOffline) {
      setActionNotice({
        tone: 'error',
        message: "You're offline. Reconnect to clear your cart.",
      });
      return;
    }

    if (isClearingCart || isSubmittingOrder) {
      return;
    }

    Alert.alert(
      'Clear cart?',
      'Remove all items from your current cart?',
      [
        { text: 'Keep items', style: 'cancel' },
        {
          text: 'Clear cart',
          style: 'destructive',
          onPress: () => {
            const runClear = async () => {
              setIsClearingCart(true);
              try {
                if (pendingPromisesRef.current.size > 0) {
                  await Promise.allSettled(
                    Array.from(pendingPromisesRef.current.values()),
                  );
                }

                if (!isAuthenticated) {
                  guestClearCart();
                  return;
                }

                const latestCart =
                  queryClient.getQueryData<ServerCart>(
                    storefrontQueryKeys.cartDetail,
                  ) ?? serverCart;
                if (!latestCart) {
                  return;
                }

                const clearedCart = await clearServerCart({
                  items: latestCart.items,
                  expectedVersion: latestCart.version,
                });
                syncServerCartCache(
                  clearedCart && clearedCart.items.length > 0
                    ? clearedCart
                    : null,
                );
              } catch (error) {
                await handleServerMutationError(
                  error,
                  'Could not clear your cart right now.',
                );
              } finally {
                setIsClearingCart(false);
              }
            };
            void runClear();
          },
        },
      ],
    );
  }, [
    guestClearCart,
    handleServerMutationError,
    isAuthenticated,
    isClearingCart,
    isOffline,
    isSubmittingOrder,
    queryClient,
    serverCart,
    syncServerCartCache,
  ]);

  const placeOrderBlockedReason = useMemo<string | null>(() => {
    if (availableItems.length === 0) {
      return 'Add at least one available item before placing an order.';
    }
    if (serviceable === false) {
      return 'Order placement is disabled while this address is unserviceable.';
    }
    if (!isOutletOrderingAllowed) {
      return 'Ordering is currently unavailable for this outlet.';
    }
    if (hasStockShortage) {
      return 'Reduce quantities for items exceeding available stock.';
    }
    if (hasUnackedPriceRise) {
      return 'Review and acknowledge price increases before placing your order.';
    }

    if (!isAuthenticated) {
      return null;
    }

    if (cartQuery.isError) {
      return 'Retry loading your cart before placing an order.';
    }
    if (serviceabilityError) {
      return 'Verify your delivery area before placing an order.';
    }
    if (!deliveryAddressId) {
      return 'Select a delivery address before placing your order.';
    }
    if (validateQuery.isError) {
      return 'Unable to validate cart items right now.';
    }
    if (quoteQuery.isError) {
      return 'Unable to calculate checkout quote right now.';
    }
    if (validateQuery.isLoading || quoteQuery.isLoading || !quote) {
      return 'Calculating server checkout quote...';
    }
    return null;
  }, [
    availableItems.length,
    cartQuery.isError,
    deliveryAddressId,
    hasStockShortage,
    hasUnackedPriceRise,
    isAuthenticated,
    isOutletOrderingAllowed,
    quote,
    quoteQuery.isError,
    quoteQuery.isLoading,
    serviceabilityError,
    serviceable,
    validateQuery.isError,
    validateQuery.isLoading,
  ]);

  const submitOrder = useCallback(
    async (): Promise<
      'guest_auth_required' | 'placed' | 'failed' | 'uncertain' | 'blocked'
    > => {
      setActionNotice(null);

      // Revised SRS: Place Order stays enabled offline and shows an error without queueing.
      if (isOffline) {
        setActionNotice({
          tone: 'error',
          message: "You're offline. Reconnect to place your order.",
        });
        return 'blocked';
      }

      if (placeOrderBlockedReason !== null || isSubmittingOrder || isClearingCart) {
        if (placeOrderBlockedReason) {
          setActionNotice({ tone: 'warning', message: placeOrderBlockedReason });
        }
        return 'blocked';
      }

      if (!isAuthenticated) {
        return 'guest_auth_required';
      }

      if (!serverCart || !quote) {
        setActionNotice({
          tone: 'warning',
          message: 'Checkout quote unavailable. Refresh and try again.',
          retryKind: 'refresh',
        });
        return 'blocked';
      }

      const signature = `${serverCart.id ?? ''}:${serverCart.version}:${deliveryAddressId}:${paymentMethod}`;
      const existingKey =
        idempotencyRef.current?.signature === signature
          ? idempotencyRef.current.key
          : createOrderIdempotencyKey();
      idempotencyRef.current = { signature, key: existingKey };

      const snapshot: OrderPlacementContextSnapshot = {
        outletId: serverCart.outletId ?? outletInfo?.id ?? '',
        outletName: outletInfo?.name ?? serverCart.outletName ?? 'Outlet',
        deliveryAddressId,
        deliveryAddressLabel: selectedLocation?.label ?? null,
        paymentMethod,
        quoteId: quote.quoteId,
        cartId: serverCart.id ?? null,
        cartVersion: serverCart.version,
        payableTotal: parseNumeric(quote.grandTotal, 0),
        submittedAtIso: new Date().toISOString(),
      };

      setIsSubmittingOrder(true);
      try {
        const result = await placeCustomerOrder({
          quoteId: quote.quoteId,
          paymentMethod,
          idempotencyKey: existingKey,
        });
        idempotencyRef.current = null;
        setPlacedResult({
          snapshot,
          placedOrder: {
            ...result,
            outletName: snapshot.outletName,
            grandTotal: snapshot.payableTotal,
            paymentMethod,
          },
        });
        syncServerCartCache(null);
        void queryClient.invalidateQueries({ queryKey: ['customer', 'orders'] });
        return 'placed';
      } catch (error) {
        if (error instanceof LahmApiError && error.status === 409) {
          idempotencyRef.current = null;
          void cartQuery.refetch();
          void validateQuery.refetch();
          void quoteQuery.refetch();
          setFailedResult({
            snapshot,
            idempotencyKey: existingKey,
            errorInfo: {
              code: error.code,
              status: 409,
              message:
                'Your cart or quote changed before confirmation. Tap Retry Order to re-verify totals and submit.',
              requiresRequote: true,
            },
          });
          return 'failed';
        }

        const isUncertain =
          error instanceof LahmApiError &&
          (error.code === 'TIMEOUT' || error.code === 'NETWORK_ERROR');

        if (isUncertain) {
          setUncertainResult({
            snapshot,
            idempotencyKey: existingKey,
            errorInfo: {
              code: error.code,
              status: error.status,
              message: error.message,
              requiresRequote: false,
            },
          });
          return 'uncertain';
        }

        setFailedResult({
          snapshot,
          idempotencyKey: existingKey,
          errorInfo: {
            code: error instanceof LahmApiError ? error.code : 'ORDER_FAILED',
            status: error instanceof LahmApiError ? error.status : undefined,
            message:
              error instanceof LahmApiError
                ? error.message
                : 'Order submission failed. Check your connection and retry.',
            requiresRequote: false,
          },
        });
        return 'failed';
      } finally {
        setIsSubmittingOrder(false);
      }
    },
    [
      cartQuery,
      deliveryAddressId,
      isAuthenticated,
      isClearingCart,
      isOffline,
      isSubmittingOrder,
      outletInfo?.id,
      outletInfo?.name,
      paymentMethod,
      placeOrderBlockedReason,
      queryClient,
      quote,
      quoteQuery,
      selectedLocation?.label,
      serverCart,
      setFailedResult,
      setPlacedResult,
      setUncertainResult,
      syncServerCartCache,
      validateQuery,
    ],
  );

  const syncStatus: CartSyncStatus = isOffline
    ? 'offline'
    : !isAuthenticated
      ? 'local'
      : pendingItemKeys.length > 0 ||
          isClearingCart ||
          cartQuery.isRefetching ||
          validateQuery.isFetching ||
          quoteQuery.isFetching
        ? 'syncing'
        : 'synced';

  const isLoading = canFetchAuth && cartQuery.isLoading;

  const isRefreshing =
    cartQuery.isRefetching ||
    validateQuery.isRefetching ||
    quoteQuery.isRefetching ||
    outletQuery.isRefetching ||
    serviceabilityQuery.isRefetching;

  const cartError = canFetchAuth && cartQuery.isError ? cartQuery.error : null;
  const outletError =
    isBackendConfigured &&
    !isOffline &&
    typeof activeOutletId === 'string' &&
    activeOutletId.length > 0 &&
    outletQuery.isError &&
    validateQuery.data?.outletIsOpen === undefined
      ? outletQuery.error
      : null;
  const validateError =
    canFetchAuth && validateQuery.isError ? validateQuery.error : null;
  const quoteError =
    canFetchAuth && quoteQuery.isError ? quoteQuery.error : null;

  const refetchAll = useCallback(async () => {
    if (!isBackendConfigured || isOffline) {
      return;
    }
    const tasks: Promise<unknown>[] = [];
    if (canFetchAuth) {
      tasks.push(cartQuery.refetch());
      if (serverCart && serverCart.items.length > 0) {
        tasks.push(validateQuery.refetch());
      }
      if (canFetchQuote) {
        tasks.push(quoteQuery.refetch());
      }
    }
    if (activeOutletId) {
      tasks.push(outletQuery.refetch());
    }
    if (selectedLocation !== null) {
      tasks.push(serviceabilityQuery.refetch());
    }
    if (tasks.length > 0) {
      await Promise.allSettled(tasks);
    }
  }, [
    activeOutletId,
    canFetchAuth,
    canFetchQuote,
    cartQuery,
    isBackendConfigured,
    isOffline,
    outletQuery,
    quoteQuery,
    selectedLocation,
    serverCart,
    serviceabilityQuery,
    validateQuery,
  ]);

  const dismissActionNotice = useCallback(() => {
    setActionNotice(null);
  }, []);

  const displayPayableTotal = isAuthenticated
    ? quote
      ? parseNumeric(quote.grandTotal, 0)
      : serverCart
        ? parseNumeric(serverCart.subtotal, 0)
        : 0
    : guestSubtotal;

  return {
    isBackendConfigured,
    isAuthenticated,
    missingAuthCredentials,
    isOffline,
    selectedLocation,
    serviceable,
    outletInfo,
    isOutletOrderingAllowed,
    displayItems,
    availableItemsCount: availableItems.length,
    availableUnitsCount,
    unavailableCount,
    hasStockShortage,
    hasUnackedPriceRise,
    quote,
    guestSubtotal,
    displayPayableTotal,
    paymentMethod,
    setPaymentMethod,
    syncStatus,
    pendingItemKeys,
    isClearingCart,
    isSubmittingOrder,
    placeOrderBlockedReason,
    actionNotice,
    isLoading,
    isRefreshing,
    cartError,
    outletError,
    serviceabilityError,
    validateError,
    quoteError,
    adjustItemQuantity,
    removeItem,
    acknowledgePriceChange,
    clearEntireCart,
    submitOrder,
    dismissActionNotice,
    refetchAll,
  };
}
