import { LahmApiError } from '@lahm/api';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, Linking } from 'react-native';
import { clearAuthTokens } from '../../auth/services/tokenStorage.service';
import { useCustomerHomeStore } from '../../home/stores/useCustomerHomeStore';
import {
  fetchDeliveryTracking,
  hasOrdersAccessToken,
  isOrdersBackendConfigured,
} from '../services/orders.service';
import {
  isCancelledOrderStatus,
  isDeliveredOrderStatus,
} from '../types/orderDetail.types';
import {
  deriveTrackingVisualState,
  sanitizeDialablePhone,
  type DeliveryTrackingSnapshot,
  type DerivedTrackingVisualState,
} from '../types/tracking.types';
import { ordersQueryKeys } from './useMyOrders';

const TRACKING_POLL_INTERVAL_MS = 8_000;
const RELATIVE_TIME_TICK_MS = 10_000;

export type TrackingActionNotice = {
  tone: 'info' | 'warning' | 'error';
  title?: string;
  message: string;
};

function extractTrackingErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof LahmApiError && error.message.trim().length > 0) {
    return error.message;
  }
  if (error instanceof Error && error.message.trim().length > 0) {
    return error.message;
  }
  return fallback;
}

export type UseDeliveryTrackingResult = {
  snapshot: DeliveryTrackingSnapshot | null;
  visualState: DerivedTrackingVisualState | null;
  isBackendConfigured: boolean;
  isAuthenticated: boolean;
  isOffline: boolean;
  isInvalidOrderId: boolean;
  isInitialLoading: boolean;
  isRefreshing: boolean;
  loadError: string | null;
  refreshError: string | null;
  actionNotice: TrackingActionNotice | null;
  sessionExpiredNotice: boolean;
  refresh: () => Promise<void>;
  callPartner: () => Promise<void>;
  showHelpGuardNotice: () => void;
  dismissActionNotice: () => void;
  dismissSessionExpiredNotice: () => void;
};

export function useDeliveryTracking(
  rawOrderId: string,
): UseDeliveryTrackingResult {
  const queryClient = useQueryClient();
  const normalizedOrderId = rawOrderId.trim();
  const isInvalidOrderId = normalizedOrderId.length === 0;

  const isAuthenticated = useCustomerHomeStore((state) => state.isAuthenticated);
  const isOffline = useCustomerHomeStore((state) => state.isOffline);

  const [isAppActive, setIsAppActive] = useState(
    () => AppState.currentState === 'active',
  );
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [actionNotice, setActionNotice] = useState<TrackingActionNotice | null>(
    null,
  );
  const [sessionExpiredNotice, setSessionExpiredNotice] = useState(false);

  const isBackendConfigured = isOrdersBackendConfigured();
  const hasAuthToken = hasOrdersAccessToken();
  const effectiveAuthenticated = isAuthenticated && hasAuthToken;
  const canQueryLive =
    !isInvalidOrderId &&
    isBackendConfigured &&
    effectiveAuthenticated &&
    !isOffline;

  const query = useQuery<DeliveryTrackingSnapshot>({
    queryKey: ordersQueryKeys.tracking(normalizedOrderId || '__invalid__'),
    enabled: canQueryLive,
    staleTime: 4_000,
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
      if (
        isDeliveredOrderStatus(data.orderStatus) ||
        isDeliveredOrderStatus(data.deliveryStatus) ||
        isCancelledOrderStatus(data.orderStatus, data.cancelledBy)
      ) {
        return false;
      }
      return TRACKING_POLL_INTERVAL_MS;
    },
    queryFn: async () => {
      try {
        const nextSnapshot = await fetchDeliveryTracking(normalizedOrderId);
        setNowMs(Date.now());
        return nextSnapshot;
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

  const { refetch } = query;
  const snapshot = query.data ?? null;
  const shouldPollOnResume =
    canQueryLive &&
    snapshot !== null &&
    !isDeliveredOrderStatus(snapshot.orderStatus) &&
    !isDeliveredOrderStatus(snapshot.deliveryStatus) &&
    !isCancelledOrderStatus(snapshot.orderStatus, snapshot.cancelledBy);

  const shouldPollOnResumeRef = useRef(shouldPollOnResume);
  useEffect(() => {
    shouldPollOnResumeRef.current = shouldPollOnResume;
  }, [shouldPollOnResume]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextState) => {
      const active = nextState === 'active';
      setIsAppActive(active);
      if (active) {
        setNowMs(Date.now());
        if (shouldPollOnResumeRef.current) {
          void refetch();
        }
      }
    });
    return () => subscription.remove();
  }, [refetch]);

  const visualState = useMemo(() => {
    if (!snapshot) {
      return null;
    }
    return deriveTrackingVisualState({
      snapshot,
      isOffline,
      isFetching: query.isFetching,
      nowMs,
    });
  }, [isOffline, nowMs, query.isFetching, snapshot]);

  const isTerminalState = visualState?.isTerminal ?? false;

  useEffect(() => {
    if (!snapshot || isTerminalState || !isAppActive || isOffline) {
      return;
    }
    const timer = setInterval(() => {
      setNowMs(Date.now());
    }, RELATIVE_TIME_TICK_MS);
    return () => clearInterval(timer);
  }, [isAppActive, isOffline, isTerminalState, snapshot]);

  const isInitialLoading = canQueryLive && query.isLoading && !snapshot;
  const isRefreshing = query.isRefetching;

  const loadError = (() => {
    if (isInvalidOrderId) {
      return 'Invalid tracking link. Open an active order from My Orders to track.';
    }
    if (!effectiveAuthenticated) {
      return null;
    }
    if (!isBackendConfigured && !snapshot) {
      return 'Live delivery tracking is not configured for this environment yet.';
    }
    if (isOffline && !snapshot) {
      return 'You appear to be offline. Reconnect to view live delivery tracking.';
    }
    if (!snapshot && query.isError) {
      return extractTrackingErrorMessage(
        query.error,
        'We could not retrieve live tracking updates right now. Please try again.',
      );
    }
    return null;
  })();

  const refreshError =
    snapshot && query.isError
      ? extractTrackingErrorMessage(
          query.error,
          'Could not refresh live tracking right now. Showing last known status.',
        )
      : null;

  const refresh = useCallback(async () => {
    setNowMs(Date.now());
    if (isOffline) {
      setActionNotice({
        tone: 'warning',
        title: 'You are offline',
        message: 'Reconnect to refresh live delivery updates.',
      });
      return;
    }
    if (!canQueryLive) {
      return;
    }
    await refetch();
  }, [canQueryLive, isOffline, refetch, setActionNotice, setNowMs]);

  const callPartner = useCallback(async () => {
    const rawPhone = snapshot?.partner?.contactPhone?.trim();
    if (!rawPhone || !visualState?.allowContact) {
      setActionNotice({
        tone: 'info',
        title: 'Partner contact unavailable',
        message:
          'Direct contact for the delivery partner is not active for this stage.',
      });
      return;
    }

    const sanitizedPhone = sanitizeDialablePhone(rawPhone);
    if (!sanitizedPhone) {
      setActionNotice({
        tone: 'info',
        title: 'Partner contact unavailable',
        message:
          'Direct contact for the delivery partner is unavailable right now.',
      });
      return;
    }

    const telUrl = `tel:${sanitizedPhone}`;
    try {
      const canOpen = await Linking.canOpenURL(telUrl);
      if (!canOpen) {
        setActionNotice({
          tone: 'error',
          title: 'Phone dialer unavailable',
          message: 'This device cannot open a phone call from the app.',
        });
        return;
      }
      await Linking.openURL(telUrl);
    } catch {
      setActionNotice({
        tone: 'error',
        title: 'Unable to place call',
        message: 'Could not open your phone dialer. Please try again.',
      });
    }
  }, [setActionNotice, snapshot?.partner?.contactPhone, visualState?.allowContact]);

  const showHelpGuardNotice = useCallback(() => {
    setActionNotice({
      tone: 'info',
      title: 'Order support (CUS-SUPPORT-001)',
      message:
        'Support & Order Help will open here once the Customer Support screen is implemented.',
    });
  }, [setActionNotice]);

  const dismissActionNotice = useCallback(() => {
    setActionNotice(null);
  }, [setActionNotice]);

  const dismissSessionExpiredNotice = useCallback(() => {
    setSessionExpiredNotice(false);
  }, [setSessionExpiredNotice]);

  return {
    snapshot,
    visualState,
    isBackendConfigured,
    isAuthenticated: effectiveAuthenticated,
    isOffline,
    isInvalidOrderId,
    isInitialLoading,
    isRefreshing,
    loadError,
    refreshError,
    actionNotice,
    sessionExpiredNotice: sessionExpiredNotice && !effectiveAuthenticated,
    refresh,
    callPartner,
    showHelpGuardNotice,
    dismissActionNotice,
    dismissSessionExpiredNotice,
  };
}
