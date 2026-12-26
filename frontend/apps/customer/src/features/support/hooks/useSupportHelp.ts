import { LahmApiError } from '@lahm/api';
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useMemo, useRef, useState } from 'react';
import { clearAuthTokens } from '../../auth/services/tokenStorage.service';
import { createOrderIdempotencyKey } from '../../cart/services/cartCheckout.service';
import { useCustomerHomeStore } from '../../home/stores/useCustomerHomeStore';
import {
  fetchCustomerOrderDetail,
  fetchCustomerOrdersPage,
  hasOrdersAccessToken,
  isOrdersBackendConfigured,
} from '../../orders/services/orders.service';
import {
  createSupportTicket,
  fetchSupportTicketsPage,
  hasSupportAccessToken,
  isSupportBackendConfigured,
} from '../services/support.service';
import type {
  CreateSupportTicketPayload,
  SupportContextualOrder,
  SupportTicketPage,
  SupportTicketSummary,
} from '../types/support.types';

export const supportQueryKeys = {
  all: ['customer', 'support'] as const,
  tickets: () => [...supportQueryKeys.all, 'tickets'] as const,
  detail: (ticketId: string) =>
    [...supportQueryKeys.all, 'detail', ticketId] as const,
  messages: (ticketId: string) =>
    [...supportQueryKeys.all, 'messages', ticketId] as const,
  contextOrder: (orderId: string | null) =>
    [...supportQueryKeys.all, 'contextOrder', orderId ?? 'latest'] as const,
  refundDestinations: () =>
    [...supportQueryKeys.all, 'refundDestinations'] as const,
  deliveredOrders: () => [...supportQueryKeys.all, 'deliveredOrders'] as const,
};

const SUPPORT_TICKETS_PAGE_LIMIT = 20;

export type SupportActionNotice = {
  tone: 'info' | 'warning' | 'error' | 'success';
  title?: string;
  message: string;
};

function extractSupportErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof LahmApiError && error.message.trim().length > 0) {
    return error.message;
  }
  if (error instanceof Error && error.message.trim().length > 0) {
    return error.message;
  }
  return fallback;
}

export type UseSupportHelpResult = {
  isBackendConfigured: boolean;
  isAuthenticated: boolean;
  isOffline: boolean;
  contextOrder: SupportContextualOrder | null;
  tickets: SupportTicketSummary[];
  isInitialLoading: boolean;
  isRefreshing: boolean;
  isFetchingNextPage: boolean;
  hasNextPage: boolean;
  loadError: string | null;
  cachedRefreshError: string | null;
  paginationError: string | null;
  isCreatingTicket: boolean;
  createTicketError: string | null;
  actionNotice: SupportActionNotice | null;
  sessionExpiredNotice: boolean;
  refresh: () => Promise<void>;
  loadMore: () => Promise<void>;
  submitNewTicket: (payload: CreateSupportTicketPayload) => Promise<boolean>;
  clearCreateTicketError: () => void;
  showGuardedNotice: (title: string, message: string) => void;
  dismissActionNotice: () => void;
  dismissSessionExpiredNotice: () => void;
};

export function useSupportHelp(
  routeOrderId?: string | null,
): UseSupportHelpResult {
  const queryClient = useQueryClient();
  const normalizedRouteOrderId = routeOrderId?.trim() || null;

  const isAuthenticated = useCustomerHomeStore((state) => state.isAuthenticated);
  const isOffline = useCustomerHomeStore((state) => state.isOffline);

  const [sessionExpiredNotice, setSessionExpiredNotice] = useState(false);
  const [actionNotice, setActionNotice] = useState<SupportActionNotice | null>(
    null,
  );
  const [createTicketError, setCreateTicketError] = useState<string | null>(
    null,
  );
  const pendingCreateKeyRef = useRef<{ signature: string; key: string } | null>(
    null,
  );

  const handleUnauthorized = useCallback(() => {
    pendingCreateKeyRef.current = null;
    setSessionExpiredNotice(true);
    void clearAuthTokens().finally(() => {
      queryClient.removeQueries({ queryKey: supportQueryKeys.all });
    });
  }, [queryClient, setSessionExpiredNotice]);

  const isBackendConfigured = isSupportBackendConfigured();
  const hasAuthToken = hasSupportAccessToken();
  const effectiveAuthenticated = isAuthenticated && hasAuthToken;
  const canQueryLive =
    isBackendConfigured && effectiveAuthenticated && !isOffline;

  const ticketsQuery = useInfiniteQuery<
    SupportTicketPage,
    unknown,
    { pages: SupportTicketPage[]; pageParams: (string | null)[] },
    ReturnType<typeof supportQueryKeys.tickets>,
    string | null
  >({
    queryKey: supportQueryKeys.tickets(),
    initialPageParam: null,
    enabled: canQueryLive,
    staleTime: 20_000,
    retry: (failureCount, error) => {
      if (error instanceof LahmApiError && error.status === 401) {
        return false;
      }
      return failureCount < 1;
    },
    queryFn: async ({ pageParam }) => {
      try {
        return await fetchSupportTicketsPage({
          cursor: pageParam,
          limit: SUPPORT_TICKETS_PAGE_LIMIT,
        });
      } catch (error) {
        if (error instanceof LahmApiError && error.status === 401) {
          handleUnauthorized();
        }
        throw error;
      }
    },
    getNextPageParam: (lastPage) =>
      lastPage.hasMore && lastPage.nextCursor ? lastPage.nextCursor : undefined,
  });

  const contextOrderQuery = useQuery<SupportContextualOrder | null>({
    queryKey: supportQueryKeys.contextOrder(normalizedRouteOrderId),
    enabled:
      canQueryLive && isOrdersBackendConfigured() && hasOrdersAccessToken(),
    staleTime: 30_000,
    retry: false,
    queryFn: async () => {
      try {
        if (normalizedRouteOrderId) {
          const detail = await fetchCustomerOrderDetail(normalizedRouteOrderId);
          return {
            id: detail.id,
            orderNumber: detail.orderNumber,
            outletName: detail.outlet.name,
            category: detail.outlet.category,
            itemCount: detail.items.reduce((sum, item) => sum + item.quantity, 0) || 1,
            grandTotal: detail.grandTotal,
            status: detail.status,
            cancelledBy: detail.cancelledBy,
            timestampIso: detail.deliveredAt ?? detail.placedAt,
          };
        }

        const page = await fetchCustomerOrdersPage({ limit: 1 });
        const latest = page.items[0];
        if (!latest) {
          return null;
        }
        return {
          id: latest.id,
          orderNumber: latest.orderNumber,
          outletName: latest.outletName,
          category: latest.category,
          itemCount: latest.itemCount ?? 1,
          grandTotal: latest.grandTotal,
          status: latest.status,
          cancelledBy: latest.cancelledBy,
          timestampIso: latest.createdAt,
        };
      } catch (error) {
        if (error instanceof LahmApiError && error.status === 401) {
          handleUnauthorized();
        }
        throw error;
      }
    },
  });

  const createTicketMutation = useMutation({
    mutationFn: async (payload: CreateSupportTicketPayload) => {
      const signature = JSON.stringify([
        payload.category,
        payload.subject,
        payload.message,
        payload.orderId ?? null,
      ]);
      const idempotencyKey =
        pendingCreateKeyRef.current?.signature === signature
          ? pendingCreateKeyRef.current.key
          : createOrderIdempotencyKey();
      pendingCreateKeyRef.current = { signature, key: idempotencyKey };
      return createSupportTicket(payload, idempotencyKey);
    },
    onSuccess: (createdTicket) => {
      pendingCreateKeyRef.current = null;
      setCreateTicketError(null);
      void queryClient.invalidateQueries({ queryKey: supportQueryKeys.tickets() });
      const ref = createdTicket.ticketNumber.startsWith('#')
        ? createdTicket.ticketNumber
        : `#${createdTicket.ticketNumber}`;
      setActionNotice({
        tone: 'success',
        title: `Request ${ref} created`,
        message: 'Your support request has been submitted and added below.',
      });
    },
    onError: (error) => {
      if (error instanceof LahmApiError && error.status === 401) {
        handleUnauthorized();
        return;
      }
      if (error instanceof LahmApiError && error.status && error.status < 500) {
        pendingCreateKeyRef.current = null;
      }
      setCreateTicketError(
        extractSupportErrorMessage(
          error,
          'Could not submit your support request. Please check your connection and try again.',
        ),
      );
    },
  });

  const tickets = useMemo(() => {
    const pages = ticketsQuery.data?.pages ?? [];
    const seenIds = new Set<string>();
    const list: SupportTicketSummary[] = [];

    for (const page of pages) {
      for (const ticket of page.items) {
        if (seenIds.has(ticket.id)) {
          continue;
        }
        seenIds.add(ticket.id);
        list.push(ticket);
      }
    }

    return list;
  }, [ticketsQuery.data?.pages]);

  const isInitialLoading =
    canQueryLive && ticketsQuery.isLoading && tickets.length === 0;
  const isRefreshing =
    ticketsQuery.isRefetching && !ticketsQuery.isFetchingNextPage;

  const loadError = (() => {
    if (!effectiveAuthenticated) {
      return null;
    }
    if (!isBackendConfigured && tickets.length === 0) {
      return 'Support service is not configured for this environment yet.';
    }
    if (isOffline && tickets.length === 0) {
      return 'Check your internet connection and try again.';
    }
    if (tickets.length === 0 && ticketsQuery.isError) {
      return extractSupportErrorMessage(
        ticketsQuery.error,
        'Check your internet connection and try again.',
      );
    }
    return null;
  })();

  const cachedRefreshError =
    tickets.length > 0 &&
    ticketsQuery.isError &&
    !ticketsQuery.isFetchNextPageError
      ? extractSupportErrorMessage(
          ticketsQuery.error,
          'Could not refresh latest support requests right now.',
        )
      : null;

  const paginationError =
    tickets.length > 0 && ticketsQuery.isFetchNextPageError
      ? extractSupportErrorMessage(
          ticketsQuery.error,
          'Could not load more support requests. Please try again.',
        )
      : null;

  const refresh = useCallback(async () => {
    if (!canQueryLive) {
      return;
    }
    await Promise.all([
      ticketsQuery.refetch(),
      contextOrderQuery.refetch(),
    ]);
  }, [canQueryLive, contextOrderQuery, ticketsQuery]);

  const loadMore = useCallback(async () => {
    if (
      !canQueryLive ||
      !ticketsQuery.hasNextPage ||
      ticketsQuery.isFetchingNextPage
    ) {
      return;
    }
    await ticketsQuery.fetchNextPage();
  }, [canQueryLive, ticketsQuery]);

  const submitNewTicket = useCallback(
    async (payload: CreateSupportTicketPayload): Promise<boolean> => {
      if (isOffline) {
        setCreateTicketError(
          'You are offline. Reconnect before submitting a support request.',
        );
        return false;
      }
      if (!effectiveAuthenticated || !isBackendConfigured) {
        setCreateTicketError(
          'Support service is currently unavailable. Please try again later.',
        );
        return false;
      }
      if (createTicketMutation.isPending) {
        return false;
      }
      setCreateTicketError(null);
      try {
        await createTicketMutation.mutateAsync(payload);
        return true;
      } catch {
        return false;
      }
    },
    [
      createTicketMutation,
      effectiveAuthenticated,
      isBackendConfigured,
      isOffline,
      setCreateTicketError,
    ],
  );

  const clearCreateTicketError = useCallback(() => {
    pendingCreateKeyRef.current = null;
    setCreateTicketError(null);
  }, [setCreateTicketError]);

  const showGuardedNotice = useCallback(
    (title: string, message: string) => {
      setActionNotice({
        tone: 'info',
        title,
        message,
      });
    },
    [setActionNotice],
  );

  const dismissActionNotice = useCallback(() => {
    setActionNotice(null);
  }, [setActionNotice]);

  const dismissSessionExpiredNotice = useCallback(() => {
    setSessionExpiredNotice(false);
  }, [setSessionExpiredNotice]);

  return {
    isBackendConfigured,
    isAuthenticated: effectiveAuthenticated,
    isOffline,
    contextOrder: contextOrderQuery.data ?? null,
    tickets,
    isInitialLoading,
    isRefreshing,
    isFetchingNextPage: ticketsQuery.isFetchingNextPage,
    hasNextPage: Boolean(ticketsQuery.hasNextPage),
    loadError,
    cachedRefreshError,
    paginationError,
    isCreatingTicket: createTicketMutation.isPending,
    createTicketError,
    actionNotice,
    sessionExpiredNotice: sessionExpiredNotice && !effectiveAuthenticated,
    refresh,
    loadMore,
    submitNewTicket,
    clearCreateTicketError,
    showGuardedNotice,
    dismissActionNotice,
    dismissSessionExpiredNotice,
  };
}
