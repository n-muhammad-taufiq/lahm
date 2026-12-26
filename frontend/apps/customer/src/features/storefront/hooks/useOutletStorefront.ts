import { LahmApiError } from '@lahm/api';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert } from 'react-native';
import {
  getGuestDistinctCount,
  getGuestSubtotal,
  useGuestCartStore,
} from '../../cart/stores/useGuestCartStore';
import { homeQueryKeys } from '../../home/hooks/useHomeDiscovery';
import { checkDeliveryServiceability } from '../../home/services/homeDiscovery.service';
import { useCustomerHomeStore } from '../../home/stores/useCustomerHomeStore';
import {
  addServerCartItem,
  fetchOutletDetail,
  fetchOutletProducts,
  fetchServerCart,
  hasStorefrontAccessToken,
  isStorefrontBackendConfigured,
  removeServerCartItem,
  updateServerCartItem,
} from '../services/storefront.service';
import {
  computeNextStepQuantity,
  parseNullableNumeric,
  parseNumeric,
  type ServerCart,
  type StorefrontListEntry,
  type StorefrontProduct,
} from '../types/storefront.types';

export const ALL_ITEMS_SECTION = 'All items';
const SEARCH_DEBOUNCE_MS = 160;

export const storefrontQueryKeys = {
  outlet: (outletId: string) => ['storefront', 'outlet', outletId] as const,
  products: (outletId: string) => ['storefront', 'products', outletId] as const,
  cartDetail: ['customer', 'cart', 'detail'] as const,
};

export type StorefrontActionNotice = {
  tone: 'info' | 'warning' | 'error';
  message: string;
};

export type UseOutletStorefrontOptions = {
  outletId: string;
  searchQuery: string;
  activeSection: string;
};

function makeCartItemKey(product: StorefrontProduct): string {
  return `${product.id}:${product.defaultVariantId}`;
}

export function useOutletStorefront({
  outletId,
  searchQuery,
  activeSection,
}: UseOutletStorefrontOptions) {
  const queryClient = useQueryClient();

  const selectedLocation = useCustomerHomeStore((state) => state.selectedLocation);
  const isAuthenticated = useCustomerHomeStore((state) => state.isAuthenticated);
  const isOffline = useCustomerHomeStore((state) => state.isOffline);

  const guestOutletId = useGuestCartStore((state) => state.outletId);
  const guestOutletName = useGuestCartStore((state) => state.outletName);
  const guestItems = useGuestCartStore((state) => state.items);
  const guestAddItem = useGuestCartStore((state) => state.addItem);
  const guestClearAndAdd = useGuestCartStore((state) => state.clearAndAdd);
  const guestUpdateQuantity = useGuestCartStore((state) => state.updateQuantity);

  const [debouncedQuery, setDebouncedQuery] = useState(searchQuery);
  const [pendingItemIds, setPendingItemIds] = useState<string[]>([]);
  const [actionNotice, setActionNotice] = useState<StorefrontActionNotice | null>(null);
  const pendingSetRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (trimmed.length === 0) {
      const immediateTimer = setTimeout(() => {
        setDebouncedQuery('');
      }, 0);
      return () => clearTimeout(immediateTimer);
    }

    const timer = setTimeout(() => {
      setDebouncedQuery(trimmed);
    }, SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const hasOutletId = outletId.trim().length > 0;
  const isBackendConfigured = isStorefrontBackendConfigured();
  const canFetchAuthenticatedCart =
    isBackendConfigured && isAuthenticated && hasStorefrontAccessToken() && !isOffline;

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

  const outletQuery = useQuery({
    queryKey: storefrontQueryKeys.outlet(outletId),
    queryFn: () => fetchOutletDetail(outletId),
    enabled: isBackendConfigured && hasOutletId && !isOffline,
    retry: (failureCount, error) => {
      if (error instanceof LahmApiError && error.status === 404) {
        return false;
      }
      return failureCount < 2;
    },
  });

  const isNotFound =
    outletQuery.error instanceof LahmApiError && outletQuery.error.status === 404;

  const productsQuery = useQuery({
    queryKey: storefrontQueryKeys.products(outletId),
    queryFn: () => fetchOutletProducts(outletId),
    enabled: isBackendConfigured && hasOutletId && !isOffline && !isNotFound,
  });

  const cartQuery = useQuery({
    queryKey: storefrontQueryKeys.cartDetail,
    queryFn: fetchServerCart,
    enabled: canFetchAuthenticatedCart,
  });

  const outlet = outletQuery.data ?? null;
  const allProducts = useMemo<StorefrontProduct[]>(
    () => productsQuery.data ?? [],
    [productsQuery.data],
  );

  const sections = useMemo<string[]>(() => {
    const seen = new Set<string>();
    const ordered: string[] = [];
    for (const product of allProducts) {
      const label = product.section?.trim();
      if (label && !seen.has(label)) {
        seen.add(label);
        ordered.push(label);
      }
    }
    return ordered;
  }, [allProducts]);

  const sectionPills = useMemo<string[]>(
    () => (sections.length >= 2 ? [ALL_ITEMS_SECTION, ...sections] : []),
    [sections],
  );

  const effectiveSection =
    sectionPills.length > 0 && sectionPills.includes(activeSection)
      ? activeSection
      : ALL_ITEMS_SECTION;

  const filteredProducts = useMemo<StorefrontProduct[]>(() => {
    const normalizedQuery =
      searchQuery.trim().length === 0 ? '' : debouncedQuery.trim().toLowerCase();

    return allProducts.filter((product) => {
      const productSection = product.section?.trim() ?? '';
      const matchesSection =
        effectiveSection === ALL_ITEMS_SECTION || productSection === effectiveSection;
      if (!matchesSection) {
        return false;
      }
      if (normalizedQuery.length === 0) {
        return true;
      }
      const haystack = [product.name, product.description ?? '', productSection]
        .join(' ')
        .toLowerCase();
      return haystack.includes(normalizedQuery);
    });
  }, [allProducts, debouncedQuery, effectiveSection, searchQuery]);

  const listEntries = useMemo<StorefrontListEntry[]>(() => {
    if (sections.length === 0) {
      return filteredProducts.map((product, index) => ({
        type: 'product',
        key: `product:${product.id}`,
        product,
        isFirstInSection: index === 0,
        isLastInSection: index === filteredProducts.length - 1,
      }));
    }

    const grouped = new Map<string, StorefrontProduct[]>();
    const ungrouped: StorefrontProduct[] = [];
    for (const product of filteredProducts) {
      const label = product.section?.trim() ?? '';
      if (label.length > 0) {
        const existing = grouped.get(label);
        if (existing) {
          existing.push(product);
        } else {
          grouped.set(label, [product]);
        }
      } else {
        ungrouped.push(product);
      }
    }

    const entries: StorefrontListEntry[] = [];
    for (const sectionTitle of sections) {
      const items = grouped.get(sectionTitle);
      if (!items || items.length === 0) {
        continue;
      }
      entries.push({
        type: 'section',
        key: `section:${sectionTitle}`,
        title: sectionTitle,
      });
      items.forEach((product, index) => {
        entries.push({
          type: 'product',
          key: `product:${product.id}`,
          product,
          isFirstInSection: index === 0,
          isLastInSection: index === items.length - 1,
        });
      });
    }

    ungrouped.forEach((product, index) => {
      entries.push({
        type: 'product',
        key: `product:${product.id}`,
        product,
        isFirstInSection: index === 0,
        isLastInSection: index === ungrouped.length - 1,
      });
    });

    return entries;
  }, [filteredProducts, sections]);

  const serverCart = isAuthenticated ? (cartQuery.data ?? null) : null;

  const headerCartDistinctCount = isAuthenticated
    ? (serverCart?.distinctItemCount ?? 0)
    : getGuestDistinctCount(guestItems);

  const isCurrentOutletCart = isAuthenticated
    ? Boolean(
        serverCart &&
          serverCart.outletId === outletId &&
          serverCart.distinctItemCount > 0,
      )
    : Boolean(guestOutletId === outletId && guestItems.length > 0);

  const currentOutletDistinctCount = isCurrentOutletCart
    ? isAuthenticated
      ? (serverCart?.distinctItemCount ?? 0)
      : getGuestDistinctCount(guestItems)
    : 0;

  const currentOutletSubtotal = isCurrentOutletCart
    ? isAuthenticated
      ? parseNumeric(serverCart?.subtotal, 0)
      : getGuestSubtotal(guestItems)
    : 0;

  const isOrderingAllowed = Boolean(outlet && outlet.isOpen && outlet.orderingEnabled);

  const serviceable =
    selectedLocation === null ? null : (serviceabilityQuery.data?.serviceable ?? null);

  const markItemPending = useCallback((productId: string, pending: boolean) => {
    const nextSet = new Set(pendingSetRef.current);
    if (pending) {
      nextSet.add(productId);
    } else {
      nextSet.delete(productId);
    }
    pendingSetRef.current = nextSet;
    setPendingItemIds(Array.from(nextSet));
  }, []);

  const syncServerCartCache = useCallback(
    (nextCart: ServerCart) => {
      queryClient.setQueryData(storefrontQueryKeys.cartDetail, nextCart);
      queryClient.setQueryData(homeQueryKeys.cartCount, {
        distinctItemCount: nextCart.distinctItemCount,
      });
    },
    [queryClient],
  );

  const getItemQuantity = useCallback(
    (product: StorefrontProduct): number => {
      if (isAuthenticated) {
        if (!serverCart || serverCart.outletId !== outletId) {
          return 0;
        }
        const match = serverCart.items.find(
          (item) =>
            item.outletProductId === product.id &&
            item.variantId === product.defaultVariantId,
        );
        return match ? parseNumeric(match.quantity, 0) : 0;
      }

      if (guestOutletId !== outletId) {
        return 0;
      }
      const key = makeCartItemKey(product);
      const match = guestItems.find((item) => item.key === key);
      return match ? match.quantity : 0;
    },
    [guestItems, guestOutletId, isAuthenticated, outletId, serverCart],
  );

  const executeServerMutation = useCallback(
    async (product: StorefrontProduct, task: () => Promise<ServerCart>) => {
      markItemPending(product.id, true);
      try {
        const updatedCart = await task();
        syncServerCartCache(updatedCart);
      } catch (error) {
        if (error instanceof LahmApiError && error.status === 409) {
          await cartQuery.refetch();
          setActionNotice({
            tone: 'warning',
            message:
              'Your cart changed on another device. We loaded the latest version — please try again.',
          });
          return;
        }
        const message =
          error instanceof LahmApiError
            ? error.message
            : 'Could not update your cart right now. Please try again.';
        setActionNotice({ tone: 'error', message });
      } finally {
        markItemPending(product.id, false);
      }
    },
    [cartQuery, markItemPending, syncServerCartCache],
  );

  const adjustItemQuantity = useCallback(
    (product: StorefrontProduct, direction: 'increment' | 'decrement') => {
      setActionNotice(null);

      // Revised SRS: controls stay enabled offline; tapping shows an error and queues NOTHING.
      if (isOffline) {
        setActionNotice({
          tone: 'error',
          message: "You're offline. Reconnect to update your cart.",
        });
        return;
      }

      if (!outlet || !isOrderingAllowed || !product.isAvailable) {
        return;
      }

      if (pendingSetRef.current.has(product.id)) {
        return;
      }

      const currentQty = getItemQuantity(product);
      const minOrderQty = parseNumeric(product.minOrderQty, 1);
      const maxOrderQty = parseNullableNumeric(product.maxOrderQty);
      const orderQtyStep = parseNumeric(product.orderQtyStep, 1);
      const availableStock = parseNullableNumeric(product.availableStock);

      const { nextQty, blockedReason } = computeNextStepQuantity({
        currentQty,
        direction,
        minOrderQty,
        maxOrderQty,
        orderQtyStep,
        availableStock,
      });

      if (blockedReason === 'stock') {
        setActionNotice({
          tone: 'warning',
          message: `Only available stock can be added for ${product.name}.`,
        });
        return;
      }
      if (blockedReason === 'max') {
        setActionNotice({
          tone: 'warning',
          message: `Maximum order quantity reached for ${product.name}.`,
        });
        return;
      }

      if (isAuthenticated) {
        if (!hasStorefrontAccessToken()) {
          setActionNotice({
            tone: 'error',
            message: 'Please sign in again to update your cart.',
          });
          return;
        }
        if (cartQuery.isLoading) {
          setActionNotice({
            tone: 'info',
            message: 'Checking your cart — please try again in a moment.',
          });
          return;
        }
        if (cartQuery.isError) {
          void cartQuery.refetch();
          setActionNotice({
            tone: 'warning',
            message:
              "Couldn't load your cart yet. We're refreshing it now — please try again.",
          });
          return;
        }
        const expectedVersion = serverCart?.version ?? 0;
        const existingItem =
          serverCart && serverCart.outletId === outletId
            ? serverCart.items.find(
                (item) =>
                  item.outletProductId === product.id &&
                  item.variantId === product.defaultVariantId,
              )
            : undefined;

        if (direction === 'decrement' && existingItem) {
          if (nextQty <= 0) {
            void executeServerMutation(product, () =>
              removeServerCartItem({
                itemId: existingItem.id,
                expectedVersion,
              }),
            );
            return;
          }
          void executeServerMutation(product, () =>
            updateServerCartItem({
              itemId: existingItem.id,
              quantity: nextQty,
              expectedVersion,
            }),
          );
          return;
        }

        if (direction === 'increment' && existingItem) {
          void executeServerMutation(product, () =>
            updateServerCartItem({
              itemId: existingItem.id,
              quantity: nextQty,
              expectedVersion,
            }),
          );
          return;
        }

        if (
          direction === 'increment' &&
          serverCart &&
          serverCart.outletId !== null &&
          serverCart.outletId !== outletId &&
          serverCart.distinctItemCount > 0
        ) {
          const otherName = serverCart.outletName?.trim() || 'another outlet';
          Alert.alert(
            'Replace cart item?',
            `Your cart contains items from ${otherName}. Clear your current cart and add ${product.name}?`,
            [
              { text: 'Keep current cart', style: 'cancel' },
              {
                text: 'Clear & add',
                style: 'destructive',
                onPress: () => {
                  void executeServerMutation(product, () =>
                    addServerCartItem({
                      outletId,
                      outletProductId: product.id,
                      variantId: product.defaultVariantId,
                      quantity: nextQty,
                      expectedVersion,
                      clearExisting: true,
                    }),
                  );
                },
              },
            ],
          );
          return;
        }

        if (direction === 'increment') {
          void executeServerMutation(product, () =>
            addServerCartItem({
              outletId,
              outletProductId: product.id,
              variantId: product.defaultVariantId,
              quantity: nextQty,
              expectedVersion,
            }),
          );
        }
        return;
      }

      // Guest local cart flow
      const itemKey = makeCartItemKey(product);
      if (direction === 'decrement') {
        guestUpdateQuantity(itemKey, nextQty);
        return;
      }

      const unitPrice = parseNumeric(product.price, 0);
      const result = guestAddItem(
        { id: outlet.id, name: outlet.name },
        {
          key: itemKey,
          outletProductId: product.id,
          productId: product.productId,
          variantId: product.defaultVariantId,
          name: product.name,
          imageUrl: product.imageUrl ?? null,
          unitPrice,
          quantity: currentQty <= 0 ? nextQty : orderQtyStep,
          isAvailable: product.isAvailable,
          minOrderQty,
          maxOrderQty,
          orderQtyStep,
          availableStock,
        },
      );

      if (result === 'conflict') {
        const otherName = guestOutletName?.trim() || 'another outlet';
        Alert.alert(
          'Replace cart item?',
          `Your cart contains items from ${otherName}. Clear your current cart and add ${product.name}?`,
          [
            { text: 'Keep current cart', style: 'cancel' },
            {
              text: 'Clear & add',
              style: 'destructive',
              onPress: () => {
                guestClearAndAdd(
                  { id: outlet.id, name: outlet.name },
                  {
                    key: itemKey,
                    outletProductId: product.id,
                    productId: product.productId,
                    variantId: product.defaultVariantId,
                    name: product.name,
                    imageUrl: product.imageUrl ?? null,
                    unitPrice,
                    quantity: nextQty,
                    isAvailable: product.isAvailable,
                    minOrderQty,
                    maxOrderQty,
                    orderQtyStep,
                    availableStock,
                  },
                );
              },
            },
          ],
        );
      } else if (result === 'limit_reached') {
        setActionNotice({
          tone: 'warning',
          message: `Maximum available quantity reached for ${product.name}.`,
        });
      }
    },
    [
      cartQuery,
      executeServerMutation,
      getItemQuantity,
      guestAddItem,
      guestClearAndAdd,
      guestOutletName,
      guestUpdateQuantity,
      isAuthenticated,
      isOffline,
      isOrderingAllowed,
      outlet,
      outletId,
      serverCart,
    ],
  );

  const dismissActionNotice = useCallback(() => {
    setActionNotice(null);
  }, []);

  const isLoading =
    isBackendConfigured &&
    hasOutletId &&
    !isOffline &&
    (outletQuery.isLoading || (!isNotFound && productsQuery.isLoading));

  const isRefreshing =
    outletQuery.isRefetching ||
    productsQuery.isRefetching ||
    serviceabilityQuery.isRefetching ||
    cartQuery.isRefetching;

  const loadError =
    isBackendConfigured && hasOutletId && !isOffline && !isNotFound
      ? (outletQuery.error ?? productsQuery.error ?? null)
      : null;

  const serviceabilityError =
    isBackendConfigured && selectedLocation !== null && !isOffline && serviceabilityQuery.isError
      ? serviceabilityQuery.error
      : null;

  const cartError =
    canFetchAuthenticatedCart && cartQuery.isError ? cartQuery.error : null;

  const refetchAll = useCallback(async () => {
    if (!isBackendConfigured || !hasOutletId || isOffline) {
      return;
    }
    const tasks: Promise<unknown>[] = [outletQuery.refetch()];
    if (!isNotFound) {
      tasks.push(productsQuery.refetch());
    }
    if (selectedLocation !== null) {
      tasks.push(serviceabilityQuery.refetch());
    }
    if (canFetchAuthenticatedCart) {
      tasks.push(cartQuery.refetch());
    }
    await Promise.allSettled(tasks);
  }, [
    canFetchAuthenticatedCart,
    cartQuery,
    hasOutletId,
    isBackendConfigured,
    isNotFound,
    isOffline,
    outletQuery,
    productsQuery,
    selectedLocation,
    serviceabilityQuery,
  ]);

  return {
    isBackendConfigured,
    isOffline,
    isAuthenticated,
    hasOutletId,
    isNotFound,
    selectedLocation,
    serviceable,
    outlet,
    allProducts,
    filteredProducts,
    listEntries,
    sectionPills,
    effectiveSection,
    isOrderingAllowed,
    headerCartDistinctCount,
    isCurrentOutletCart,
    currentOutletDistinctCount,
    currentOutletSubtotal,
    pendingItemIds,
    actionNotice,
    isLoading,
    isRefreshing,
    loadError,
    serviceabilityError,
    cartError,
    getItemQuantity,
    adjustItemQuantity,
    dismissActionNotice,
    refetchAll,
  };
}
