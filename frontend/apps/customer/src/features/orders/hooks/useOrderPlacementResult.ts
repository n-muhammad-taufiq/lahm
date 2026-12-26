import { LahmApiError } from '@lahm/api';
import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useCallback, useState } from 'react';
import { clearAuthTokens } from '../../auth/services/tokenStorage.service';
import {
  createCheckoutQuote,
  createOrderIdempotencyKey,
  fetchServerCart,
  placeCustomerOrder,
  validateServerCart,
} from '../../cart/services/cartCheckout.service';
import { homeQueryKeys } from '../../home/hooks/useHomeDiscovery';
import { useCustomerHomeStore } from '../../home/stores/useCustomerHomeStore';
import { storefrontQueryKeys } from '../../storefront/hooks/useOutletStorefront';
import { parseNumeric } from '../../storefront/types/storefront.types';
import {
  fetchRecentCustomerOrders,
  findMatchingRecentOrder,
} from '../services/orderReconciliation.service';
import { useOrderPlacementResultStore } from '../stores/useOrderPlacementResultStore';
import type { OrderPlacementContextSnapshot } from '../types/orderResult.types';

export type OrderResultNotice = {
  tone: 'info' | 'warning' | 'error';
  message: string;
  actionKind?: 'orders_tab' | 'sign_in' | 'retry_status';
};

export function useOrderPlacementResult() {
  const queryClient = useQueryClient();
  const isOffline = useCustomerHomeStore((state) => state.isOffline);

  const outcome = useOrderPlacementResultStore((state) => state.outcome);
  const snapshot = useOrderPlacementResultStore((state) => state.snapshot);
  const placedOrder = useOrderPlacementResultStore(
    (state) => state.placedOrder,
  );
  const errorInfo = useOrderPlacementResultStore((state) => state.errorInfo);
  const idempotencyKey = useOrderPlacementResultStore(
    (state) => state.idempotencyKey,
  );

  const setPlacedResult = useOrderPlacementResultStore(
    (state) => state.setPlacedResult,
  );
  const setFailedResult = useOrderPlacementResultStore(
    (state) => state.setFailedResult,
  );
  const setUncertainResult = useOrderPlacementResultStore(
    (state) => state.setUncertainResult,
  );
  const promoteReconciledOrder = useOrderPlacementResultStore(
    (state) => state.promoteReconciledOrder,
  );
  const updateRetryContext = useOrderPlacementResultStore(
    (state) => state.updateRetryContext,
  );
  const clearOrderResult = useOrderPlacementResultStore(
    (state) => state.clearOrderResult,
  );

  const [isRetrying, setIsRetrying] = useState(false);
  const [isCheckingStatus, setIsCheckingStatus] = useState(false);
  const [notice, setNotice] = useState<OrderResultNotice | null>(null);

  const clearCartCachesAfterOrder = useCallback(() => {
    queryClient.setQueryData(storefrontQueryKeys.cartDetail, null);
    queryClient.setQueryData(homeQueryKeys.cartCount, {
      distinctItemCount: 0,
    });
    void queryClient.invalidateQueries({ queryKey: ['customer', 'cart'] });
    void queryClient.invalidateQueries({ queryKey: ['customer', 'orders'] });
  }, [queryClient]);

  const handleUnauthorized = useCallback(async () => {
    await clearAuthTokens();
    setNotice({
      tone: 'error',
      message:
        'Your session expired. Verify your mobile number again to continue.',
      actionKind: 'sign_in',
    });
  }, []);

  const retryOrder = useCallback(async () => {
    setNotice(null);

    if (isOffline) {
      setNotice({
        tone: 'error',
        message: "You're offline. Reconnect to retry placing your order.",
      });
      return;
    }

    if (!snapshot || isRetrying || isCheckingStatus) {
      return;
    }

    setIsRetrying(true);
    let activeSnapshot: OrderPlacementContextSnapshot = snapshot;
    let activeKey = idempotencyKey ?? createOrderIdempotencyKey();

    try {
      if (errorInfo?.requiresRequote) {
        const [freshCart, validation] = await Promise.all([
          fetchServerCart(),
          validateServerCart(
            snapshot.deliveryAddressId
              ? { deliveryAddressId: snapshot.deliveryAddressId }
              : undefined,
          ),
        ]);

        const hasAvailableItems = freshCart.items.some((item) => item.isAvailable);
        const hasBlockers =
          !hasAvailableItems ||
          !validation.valid ||
          validation.outletIsOpen === false ||
          validation.outletOrderingEnabled === false ||
          validation.items.some(
            (item) => item.stockShortage || item.requiresPriceAck,
          );

        if (hasBlockers || !snapshot.deliveryAddressId) {
          setFailedResult({
            snapshot,
            idempotencyKey: activeKey,
            errorInfo: {
              code: 'CHECKOUT_VALIDATION_CHANGED',
              message:
                'Cart availability, pricing, or outlet status changed. Return to Cart & Checkout to review and confirm.',
              requiresRequote: true,
            },
          });
          void queryClient.invalidateQueries({
            queryKey: ['customer', 'cart'],
          });
          return;
        }

        const freshQuote = await createCheckoutQuote({
          cartId: freshCart.id,
          cartVersion: freshCart.version,
          deliveryAddressId: snapshot.deliveryAddressId,
          paymentMethod: snapshot.paymentMethod,
        });

        activeSnapshot = {
          ...snapshot,
          quoteId: freshQuote.quoteId,
          cartId: freshCart.id ?? snapshot.cartId,
          cartVersion: freshCart.version,
          payableTotal: parseNumeric(
            freshQuote.grandTotal,
            snapshot.payableTotal,
          ),
          submittedAtIso: new Date().toISOString(),
        };
        activeKey = createOrderIdempotencyKey();
        updateRetryContext({
          snapshot: activeSnapshot,
          idempotencyKey: activeKey,
        });
      }

      const placed = await placeCustomerOrder({
        quoteId: activeSnapshot.quoteId,
        paymentMethod: activeSnapshot.paymentMethod,
        idempotencyKey: activeKey,
      });

      setPlacedResult({
        snapshot: activeSnapshot,
        placedOrder: {
          ...placed,
          outletName: activeSnapshot.outletName,
          grandTotal: activeSnapshot.payableTotal,
          paymentMethod: activeSnapshot.paymentMethod,
        },
      });
      clearCartCachesAfterOrder();
    } catch (error) {
      if (error instanceof LahmApiError && error.status === 401) {
        await handleUnauthorized();
        return;
      }

      if (error instanceof LahmApiError && error.status === 409) {
        void queryClient.invalidateQueries({ queryKey: ['customer', 'cart'] });
        setFailedResult({
          snapshot: activeSnapshot,
          idempotencyKey: activeKey,
          errorInfo: {
            code: error.code,
            status: 409,
            message:
              'Your cart or quote updated before confirmation. Tap Retry Order to re-verify totals and submit.',
            requiresRequote: true,
          },
        });
        return;
      }

      if (
        error instanceof LahmApiError &&
        (error.code === 'TIMEOUT' || error.code === 'NETWORK_ERROR')
      ) {
        setUncertainResult({
          snapshot: activeSnapshot,
          idempotencyKey: activeKey,
          errorInfo: {
            code: error.code,
            status: error.status,
            message: error.message,
            requiresRequote: false,
          },
        });
        return;
      }

      setFailedResult({
        snapshot: activeSnapshot,
        idempotencyKey: activeKey,
        errorInfo: {
          code: error instanceof LahmApiError ? error.code : 'ORDER_FAILED',
          status: error instanceof LahmApiError ? error.status : undefined,
          message:
            error instanceof LahmApiError
              ? error.message
              : 'Order submission failed. Check your connection and try again.',
          requiresRequote: false,
        },
      });
    } finally {
      setIsRetrying(false);
    }
  }, [
    clearCartCachesAfterOrder,
    errorInfo,
    handleUnauthorized,
    idempotencyKey,
    isCheckingStatus,
    isOffline,
    isRetrying,
    queryClient,
    setFailedResult,
    setPlacedResult,
    setUncertainResult,
    snapshot,
    updateRetryContext,
  ]);

  const checkOrderStatus = useCallback(async () => {
    setNotice(null);

    if (isOffline) {
      setNotice({
        tone: 'error',
        message: "You're offline. Reconnect to check your recent orders.",
      });
      return;
    }

    if (!snapshot || isCheckingStatus || isRetrying) {
      return;
    }

    setIsCheckingStatus(true);
    try {
      const [ordersResult, cartResult] = await Promise.allSettled([
        fetchRecentCustomerOrders({
          limit: 10,
          idempotencyKey: idempotencyKey ?? undefined,
        }),
        fetchServerCart(),
      ]);

      if (ordersResult.status === 'rejected') {
        const err = ordersResult.reason;
        if (err instanceof LahmApiError && err.status === 401) {
          await handleUnauthorized();
          return;
        }
        setNotice({
          tone: 'error',
          message:
            err instanceof LahmApiError
              ? err.message
              : 'Could not verify order status right now. Please try again.',
          actionKind: 'retry_status',
        });
        return;
      }

      const matched = findMatchingRecentOrder(ordersResult.value, {
        snapshot,
        idempotencyKey,
      });

      if (matched) {
        promoteReconciledOrder({
          placedOrder: {
            orderId: matched.orderId,
            orderNumber: matched.orderNumber,
            status: matched.status,
            outletName: matched.outletName ?? snapshot.outletName,
            grandTotal: matched.grandTotal ?? snapshot.payableTotal,
            paymentMethod: matched.paymentMethod ?? snapshot.paymentMethod,
          },
          snapshot: {
            ...snapshot,
            outletName: matched.outletName ?? snapshot.outletName,
            payableTotal: matched.grandTotal ?? snapshot.payableTotal,
            paymentMethod: matched.paymentMethod ?? snapshot.paymentMethod,
          },
        });
        clearCartCachesAfterOrder();
        return;
      }

      const serverCartCleared =
        cartResult.status === 'fulfilled' && cartResult.value.items.length === 0;

      if (serverCartCleared) {
        clearCartCachesAfterOrder();
        setNotice({
          tone: 'warning',
          message:
            'Your cart appears cleared on the server, though this order could not be matched automatically. Open your Orders tab to confirm.',
          actionKind: 'orders_tab',
        });
        return;
      }

      setFailedResult({
        snapshot,
        idempotencyKey: idempotencyKey ?? createOrderIdempotencyKey(),
        errorInfo: {
          code: 'ORDER_NOT_CREATED',
          message:
            'No created order was found on the server. Your cart remains saved — tap Retry Order to submit safely.',
          requiresRequote: false,
        },
      });
    } finally {
      setIsCheckingStatus(false);
    }
  }, [
    clearCartCachesAfterOrder,
    handleUnauthorized,
    idempotencyKey,
    isCheckingStatus,
    isOffline,
    isRetrying,
    promoteReconciledOrder,
    setFailedResult,
    snapshot,
  ]);

  const viewOrder = useCallback(() => {
    const targetOrderId = placedOrder?.orderId?.trim();
    clearOrderResult();
    if (targetOrderId) {
      router.replace({
        pathname: '/orders/[orderId]',
        params: { orderId: targetOrderId },
      });
      return;
    }
    router.replace('/(tabs)/orders');
  }, [clearOrderResult, placedOrder?.orderId]);

  const openOrdersTab = useCallback(() => {
    clearOrderResult();
    router.replace('/(tabs)/orders');
  }, [clearOrderResult]);

  const openSignIn = useCallback(() => {
    router.push('/auth/phone');
  }, []);

  const continueShopping = useCallback(() => {
    clearOrderResult();
    router.replace('/');
  }, [clearOrderResult]);

  const returnToCart = useCallback(() => {
    setNotice(null);
    clearOrderResult();
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace('/cart');
  }, [clearOrderResult]);

  const dismissNotice = useCallback(() => {
    setNotice(null);
  }, []);

  return {
    isOffline,
    outcome,
    snapshot,
    placedOrder,
    errorInfo,
    isRetrying,
    isCheckingStatus,
    notice,
    retryOrder,
    checkOrderStatus,
    viewOrder,
    openOrdersTab,
    openSignIn,
    continueShopping,
    returnToCart,
    dismissNotice,
  };
}
