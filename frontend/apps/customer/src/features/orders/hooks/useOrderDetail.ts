import { LahmApiError } from '@lahm/api';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { clearAuthTokens } from '../../auth/services/tokenStorage.service';
import { createOrderIdempotencyKey } from '../../cart/services/cartCheckout.service';
import { useCustomerHomeStore } from '../../home/stores/useCustomerHomeStore';
import {
  cancelCustomerOrder,
  fetchCustomerOrderDetail,
  hasOrdersAccessToken,
  isOrdersBackendConfigured,
} from '../services/orders.service';
import {
  isOngoingOrderStatus,
  type CustomerOrderDetail,
} from '../types/orderDetail.types';
import { ordersQueryKeys } from './useMyOrders';

const ACTIVE_ORDER_POLL_INTERVAL_MS = 15_000;

export type OrderDetailNotice = {
  tone: 'info' | 'warning' | 'error' | 'success';
  title?: string;
  message: string;
};

function extractDetailErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof LahmApiError && error.message.trim().length > 0) {
    return error.message;
  }
  if (error instanceof Error && error.message.trim().length > 0) {
    return error.message;
  }
  return fallback;
}

export type UseOrderDetailResult = {
  order: CustomerOrderDetail | null;
  isBackendConfigured: boolean;
  isAuthenticated: boolean;
  isOffline: boolean;
  isInvalidOrderId: boolean;
  isInitialLoading: boolean;
  isRefreshing: boolean;
  isCancelling: boolean;
  loadError: string | null;
  refreshError: string | null;
  actionNotice: OrderDetailNotice | null;
  sessionExpiredNotice: boolean;
  dismissActionNotice: () => void;
  dismissSessionExpiredNotice: () => void;
  setActionNotice: (notice: OrderDetailNotice | null) => void;
  refresh: () => Promise<void>;
  cancelOrder: () => Promise<void>;
};

export function useOrderDetail(rawOrderId: string): UseOrderDetailResult {
  const queryClient = useQueryClient();
  const normalizedOrderId = rawOrderId.trim();
  const isInvalidOrderId = normalizedOrderId.length === 0;

  const isAuthenticated = useCustomerHomeStore((state) => state.isAuthenticated);
  const isOffline = useCustomerHomeStore((state) => state.isOffline);

  const [isAppActive, setIsAppActive] = useState(
    () => AppState.currentState === 'active',
  );
  const [sessionExpiredNotice, setSessionExpiredNotice] = useState(false);
  const [actionNotice, setActionNotice] = useState<OrderDetailNotice | null>(
    null,
  );
  const pendingCancelKeyRef = useRef<string | null>(null);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextState) => {
      setIsAppActive(nextState === 'active');
    });
    return () => subscription.remove();
  }, []);

  const isBackendConfigured = isOrdersBackendConfigured();
  const hasAuthToken = hasOrdersAccessToken();
  const effectiveAuthenticated = isAuthenticated && hasAuthToken;
  const canQueryLive =
    !isInvalidOrderId &&
    isBackendConfigured &&
    effectiveAuthenticated &&
    !isOffline;

  const query = useQuery<CustomerOrderDetail>({
    queryKey: ordersQueryKeys.detail(normalizedOrderId || '__invalid__'),
    enabled: canQueryLive,
    staleTime: 10_000,
    retry: (failureCount, error) => {
      if (
        error instanceof LahmApiError &&
        (error.status === 401 || error.status === 403 || error.status === 404)
      ) {
        return false;
      }
      return failureCount < 1;
    },
    refetchInterval: (currentQuery) => {
      if (!isAppActive || isOffline) {
        return false;
      }
      const data = currentQuery.state.data;
      if (!data) {
        return false;
      }
      return isOngoingOrderStatus(data.status, data.cancelledBy)
        ? ACTIVE_ORDER_POLL_INTERVAL_MS
        : false;
    },
    queryFn: async () => {
      try {
        return await fetchCustomerOrderDetail(normalizedOrderId);
      } catch (error) {
        if (error instanceof LahmApiError && error.status === 401) {
          setSessionExpiredNotice(true);
          void clearAuthTokens().finally(() => {
            queryClient.removeQueries({ queryKey: ordersQueryKeys.all });
          });
        }
        throw error;
      }
    },
  });

  const cancelMutation = useMutation({
    mutationFn: async () => {
      const idempotencyKey =
        pendingCancelKeyRef.current ?? createOrderIdempotencyKey();
      pendingCancelKeyRef.current = idempotencyKey;

      return cancelCustomerOrder({
        orderId: normalizedOrderId,
        idempotencyKey,
      });
    },
    onSuccess: (updatedOrder) => {
      pendingCancelKeyRef.current = null;
      queryClient.setQueryData(
        ordersQueryKeys.detail(normalizedOrderId),
        updatedOrder,
      );
      void queryClient.invalidateQueries({ queryKey: ordersQueryKeys.list() });
      void queryClient.invalidateQueries({
        queryKey: ordersQueryKeys.detail(normalizedOrderId),
      });
      setActionNotice({
        tone: 'info',
        title: 'Order cancelled',
        message: 'Your order was cancelled before merchant acceptance.',
      });
    },
    onError: (error) => {
      if (error instanceof LahmApiError && error.status === 401) {
        pendingCancelKeyRef.current = null;
        setSessionExpiredNotice(true);
        void clearAuthTokens().finally(() => {
          queryClient.removeQueries({ queryKey: ordersQueryKeys.all });
        });
        return;
      }

      if (error instanceof LahmApiError && error.status === 409) {
        pendingCancelKeyRef.current = null;
        void queryClient.invalidateQueries({
          queryKey: ordersQueryKeys.detail(normalizedOrderId),
        });
        void queryClient.invalidateQueries({ queryKey: ordersQueryKeys.list() });
        setActionNotice({
          tone: 'warning',
          title: 'Order status updated',
          message:
            error.message ||
            'This order could no longer be cancelled because the outlet already responded.',
        });
        return;
      }

      if (error instanceof LahmApiError && error.status && error.status < 500) {
        pendingCancelKeyRef.current = null;
      }

      setActionNotice({
        tone: 'error',
        title: 'Could not cancel order',
        message: extractDetailErrorMessage(
          error,
          'Unable to cancel this order right now. Check your connection and try again.',
        ),
      });
    },
  });

  const order = query.data ?? null;

  const isInitialLoading = canQueryLive && query.isLoading && !order;
  const isRefreshing = query.isRefetching;

  const loadError = (() => {
    if (isInvalidOrderId) {
      return 'Invalid order link. Return to My Orders and select an order again.';
    }
    if (!effectiveAuthenticated) {
      return null;
    }
    if (!isBackendConfigured && !order) {
      return 'Order details service is not configured for this environment yet.';
    }
    if (isOffline && !order) {
      return 'You appear to be offline. Reconnect to load this order.';
    }
    if (!order && query.isError) {
      return extractDetailErrorMessage(
        query.error,
        'We could not retrieve details for this order right now. Please try again.',
      );
    }
    return null;
  })();

  const refreshError =
    order && query.isError
      ? extractDetailErrorMessage(
          query.error,
          'Could not refresh latest order updates. Showing last loaded snapshot.',
        )
      : null;

  const refresh = useCallback(async () => {
    if (!canQueryLive) {
      return;
    }
    await query.refetch();
  }, [canQueryLive, query]);

  const cancelOrder = useCallback(async () => {
    if (isOffline) {
      setActionNotice({
        tone: 'error',
        title: 'You are offline',
        message: 'Reconnect to cancel this order.',
      });
      return;
    }
    if (!effectiveAuthenticated || !isBackendConfigured || isInvalidOrderId) {
      return;
    }
    if (cancelMutation.isPending) {
      return;
    }
    setActionNotice(null);
    cancelMutation.mutate();
  }, [
    cancelMutation,
    effectiveAuthenticated,
    isBackendConfigured,
    isInvalidOrderId,
    isOffline,
    setActionNotice,
  ]);

  const dismissActionNotice = useCallback(() => {
    setActionNotice(null);
  }, [setActionNotice]);

  const dismissSessionExpiredNotice = useCallback(() => {
    setSessionExpiredNotice(false);
  }, [setSessionExpiredNotice]);

  return {
    order,
    isBackendConfigured,
    isAuthenticated: effectiveAuthenticated,
    isOffline,
    isInvalidOrderId,
    isInitialLoading,
    isRefreshing,
    isCancelling: cancelMutation.isPending,
    loadError,
    refreshError,
    actionNotice,
    sessionExpiredNotice: sessionExpiredNotice && !effectiveAuthenticated,
    dismissActionNotice,
    dismissSessionExpiredNotice,
    setActionNotice,
    refresh,
    cancelOrder,
  };
}
