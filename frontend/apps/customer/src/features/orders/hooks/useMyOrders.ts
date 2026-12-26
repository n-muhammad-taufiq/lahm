import { LahmApiError } from '@lahm/api';
import { useInfiniteQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useMemo, useState } from 'react';
import { clearAuthTokens } from '../../auth/services/tokenStorage.service';
import { useCustomerHomeStore } from '../../home/stores/useCustomerHomeStore';
import {
  fetchCustomerOrdersPage,
  hasOrdersAccessToken,
  isOrdersBackendConfigured,
} from '../services/orders.service';
import {
  mapOrderStatusDisplay,
  type CustomerOrderListItem,
  type CustomerOrderListPage,
} from '../types/myOrders.types';

export const ordersQueryKeys = {
  all: ['customer', 'orders'] as const,
  list: () => [...ordersQueryKeys.all, 'list'] as const,
  detail: (orderId: string) => [...ordersQueryKeys.all, 'detail', orderId] as const,
  tracking: (orderId: string) => [...ordersQueryKeys.all, 'tracking', orderId] as const,
};

const ORDERS_PAGE_LIMIT = 20;

function extractErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof LahmApiError && error.message.trim().length > 0) {
    return error.message;
  }
  if (error instanceof Error && error.message.trim().length > 0) {
    return error.message;
  }
  return fallback;
}

export type UseMyOrdersResult = {
  isBackendConfigured: boolean;
  isAuthenticated: boolean;
  isOffline: boolean;
  ongoingOrders: CustomerOrderListItem[];
  pastOrders: CustomerOrderListItem[];
  isInitialLoading: boolean;
  isRefreshing: boolean;
  isFetchingNextPage: boolean;
  hasNextPage: boolean;
  loadError: string | null;
  cachedRefreshError: string | null;
  paginationError: string | null;
  sessionExpiredNotice: boolean;
  dismissSessionExpiredNotice: () => void;
  refresh: () => Promise<void>;
  loadMore: () => Promise<void>;
};

export function useMyOrders(): UseMyOrdersResult {
  const queryClient = useQueryClient();
  const isAuthenticated = useCustomerHomeStore((state) => state.isAuthenticated);
  const isOffline = useCustomerHomeStore((state) => state.isOffline);
  const [sessionExpiredNotice, setSessionExpiredNotice] = useState(false);

  const isBackendConfigured = isOrdersBackendConfigured();
  const hasAuthToken = hasOrdersAccessToken();
  const canQueryLive =
    isBackendConfigured && isAuthenticated && hasAuthToken && !isOffline;

  const query = useInfiniteQuery<
    CustomerOrderListPage,
    unknown,
    { pages: CustomerOrderListPage[]; pageParams: (string | null)[] },
    ReturnType<typeof ordersQueryKeys.list>,
    string | null
  >({
    queryKey: ordersQueryKeys.list(),
    initialPageParam: null,
    enabled: canQueryLive,
    staleTime: 30_000,
    retry: (failureCount, error) => {
      if (error instanceof LahmApiError && error.status === 401) {
        return false;
      }
      return failureCount < 1;
    },
    queryFn: async ({ pageParam }) => {
      try {
        return await fetchCustomerOrdersPage({
          cursor: pageParam,
          limit: ORDERS_PAGE_LIMIT,
        });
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
    getNextPageParam: (lastPage) =>
      lastPage.hasMore && lastPage.nextCursor ? lastPage.nextCursor : undefined,
  });

  const { ongoingOrders, pastOrders } = useMemo(() => {
    const pages = query.data?.pages ?? [];
    const seenIds = new Set<string>();
    const ongoing: CustomerOrderListItem[] = [];
    const past: CustomerOrderListItem[] = [];

    for (const page of pages) {
      for (const order of page.items) {
        if (seenIds.has(order.id)) {
          continue;
        }
        seenIds.add(order.id);
        const statusDisplay = mapOrderStatusDisplay(order.status, order.cancelledBy);
        if (statusDisplay.section === 'ongoing') {
          ongoing.push(order);
        } else {
          past.push(order);
        }
      }
    }

    return {
      ongoingOrders: ongoing,
      pastOrders: past,
    };
  }, [query.data?.pages]);

  const totalLoadedCount = ongoingOrders.length + pastOrders.length;

  const isInitialLoading =
    canQueryLive && query.isLoading && totalLoadedCount === 0;

  const isRefreshing =
    query.isRefetching && !query.isFetchingNextPage;

  const loadError = (() => {
    if (!isAuthenticated || !hasAuthToken) {
      return null;
    }
    if (!isBackendConfigured && totalLoadedCount === 0) {
      return 'Order history service is not configured for this environment yet.';
    }
    if (isOffline && totalLoadedCount === 0) {
      return 'You appear to be offline. Reconnect to load your orders.';
    }
    if (totalLoadedCount === 0 && query.isError) {
      return extractErrorMessage(
        query.error,
        'We could not retrieve your order history right now. Please try again.',
      );
    }
    return null;
  })();

  const cachedRefreshError =
    totalLoadedCount > 0 && query.isError && !query.isFetchNextPageError
      ? extractErrorMessage(
          query.error,
          'Could not refresh latest order statuses. Showing saved orders.',
        )
      : null;

  const paginationError =
    totalLoadedCount > 0 && query.isFetchNextPageError
      ? extractErrorMessage(
          query.error,
          'Could not load older orders right now. Please try again.',
        )
      : null;

  const refresh = useCallback(async () => {
    if (!isAuthenticated || !hasOrdersAccessToken() || !isBackendConfigured || isOffline) {
      return;
    }
    await query.refetch();
  }, [isAuthenticated, isBackendConfigured, isOffline, query]);

  const loadMore = useCallback(async () => {
    if (
      !isAuthenticated ||
      !hasOrdersAccessToken() ||
      !isBackendConfigured ||
      isOffline ||
      !query.hasNextPage ||
      query.isFetchingNextPage
    ) {
      return;
    }
    await query.fetchNextPage();
  }, [isAuthenticated, isBackendConfigured, isOffline, query]);

  const dismissSessionExpiredNotice = useCallback(() => {
    setSessionExpiredNotice(false);
  }, []);

  return {
    isBackendConfigured,
    isAuthenticated: isAuthenticated && hasAuthToken,
    isOffline,
    ongoingOrders,
    pastOrders,
    isInitialLoading,
    isRefreshing,
    isFetchingNextPage: query.isFetchingNextPage,
    hasNextPage: Boolean(query.hasNextPage),
    loadError,
    cachedRefreshError,
    paginationError,
    sessionExpiredNotice: sessionExpiredNotice && !(isAuthenticated && hasAuthToken),
    dismissSessionExpiredNotice,
    refresh,
    loadMore,
  };
}
