import { Ionicons } from '@expo/vector-icons';
import { layout, radii, spacing } from '@lahm/tokens';
import {
  LahmBanner,
  LahmButton,
  LahmErrorState,
  LahmText,
  useLahmTheme,
} from '@lahm/ui';
import { router } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { DeliveryInfoSection } from '../components/DeliveryInfoSection';
import { GuestOrdersPrompt } from '../components/GuestOrdersPrompt';
import { OrderActionsSection } from '../components/OrderActionsSection';
import { OrderDetailHeader } from '../components/OrderDetailHeader';
import { OrderItemsSection } from '../components/OrderItemsSection';
import { OrderOutletCard } from '../components/OrderOutletCard';
import { OrderPaymentSummaryCard } from '../components/OrderPaymentSummaryCard';
import { OrderStatusSection } from '../components/OrderStatusSection';
import { useOrderDetail } from '../hooks/useOrderDetail';

export type OrderDetailScreenProps = {
  orderId: string;
};

function FallbackDetailHeader({ onBackPress }: { onBackPress: () => void }) {
  const { colors } = useLahmTheme();
  const [pressed, setPressed] = useState(false);

  return (
    <View
      style={[
        styles.fallbackHeader,
        {
          backgroundColor: colors.surface,
          borderBottomColor: colors.outlineVariant,
          borderBottomWidth: layout.hairlineWidth,
        },
      ]}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Back to My Orders"
        hitSlop={4}
        onPress={onBackPress}
        onPressIn={() => setPressed(true)}
        onPressOut={() => setPressed(false)}
        style={[
          styles.fallbackBackBtn,
          {
            backgroundColor: pressed
              ? colors.surfaceContainer
              : colors.surfaceContainerLow,
          },
        ]}
      >
        <Ionicons name="arrow-back" size={22} color={colors.onSurface} />
      </Pressable>
      <LahmText variant="headlineSm" color="onSurface" accessibilityRole="header">
        Order Details
      </LahmText>
    </View>
  );
}

type ScrollableRefTarget = {
  scrollTo: (options: { y?: number; animated?: boolean }) => void;
};

export default function OrderDetailScreen({ orderId }: OrderDetailScreenProps) {
  const { colors } = useLahmTheme();
  const insets = useSafeAreaInsets();
  const scrollViewRef = useRef<ScrollableRefTarget | null>(null);

  const {
    order,
    isBackendConfigured,
    isAuthenticated,
    isOffline,
    isInvalidOrderId,
    isInitialLoading,
    isRefreshing,
    isCancelling,
    loadError,
    refreshError,
    actionNotice,
    sessionExpiredNotice,
    dismissActionNotice,
    dismissSessionExpiredNotice,
    setActionNotice,
    refresh,
    cancelOrder,
  } = useOrderDetail(orderId);

  const handleBackPress = useCallback(() => {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace('/(tabs)/orders');
  }, []);

  const handleSignInPress = useCallback(() => {
    router.push({
      pathname: '/auth/phone',
      params: { context: 'account' },
    });
  }, []);

  const handleViewOutlet = useCallback((outletId: string) => {
    router.push({
      pathname: '/outlet/[outletId]',
      params: { outletId },
    });
  }, []);

  const showTopNotice = useCallback(
    (title: string, message: string) => {
      setActionNotice({
        tone: 'info',
        title,
        message,
      });
      scrollViewRef.current?.scrollTo({ y: 0, animated: true });
    },
    [setActionNotice],
  );

  const handleTrackPress = useCallback(() => {
    if (!order) {
      return;
    }
    router.push({
      pathname: '/track/[orderId]',
      params: { orderId: order.id },
    });
  }, [order]);

  const handleReviewProposalGuard = useCallback(() => {
    showTopNotice(
      'Fulfilment proposal (CUS-ORDER-003)',
      'Reviewing and responding to outlet item availability proposals will open here once CUS-ORDER-003 is implemented.',
    );
  }, [showTopNotice]);

  const handleReportOrReturnPress = useCallback(() => {
    if (!order) {
      return;
    }
    const flow =
      order.outlet.category.trim().toUpperCase() === 'CLOTHING'
        ? 'clothing'
        : 'food';
    router.push({
      pathname: '/support/report',
      params: { orderId: order.id, flow },
    });
  }, [order]);

  const handleHelpPress = useCallback(() => {
    if (!order) {
      return;
    }
    router.push({
      pathname: '/support',
      params: { orderId: order.id },
    });
  }, [order]);

  const handleConfirmCancel = useCallback(() => {
    void cancelOrder();
    scrollViewRef.current?.scrollTo({ y: 0, animated: true });
  }, [cancelOrder]);

  if (!isAuthenticated) {
    return (
      <SafeAreaView
        edges={['top']}
        style={[styles.safe, { backgroundColor: colors.surface }]}
      >
        <FallbackDetailHeader onBackPress={handleBackPress} />
        <View style={styles.body}>
          {sessionExpiredNotice ? (
            <View style={styles.sessionBannerWrap}>
              <LahmBanner
                tone="warning"
                title="Session expired"
                message="Please sign in again to view your order details."
                icon={
                  <Ionicons
                    name="warning-outline"
                    size={18}
                    color={colors.warning}
                  />
                }
                action={
                  <LahmButton
                    variant="tertiary"
                    label="Dismiss"
                    onPress={dismissSessionExpiredNotice}
                  />
                }
              />
            </View>
          ) : null}
          <GuestOrdersPrompt onSignInPress={handleSignInPress} />
        </View>
      </SafeAreaView>
    );
  }

  if (isInitialLoading) {
    return (
      <SafeAreaView
        edges={['top']}
        style={[styles.safe, { backgroundColor: colors.surface }]}
      >
        <FallbackDetailHeader onBackPress={handleBackPress} />
        <View
          accessibilityLiveRegion="polite"
          style={styles.centeredStateWrap}
        >
          <ActivityIndicator size="small" color={colors.primary} />
          <LahmText variant="bodyMd" color="onSurfaceVariant">
            Loading order details...
          </LahmText>
        </View>
      </SafeAreaView>
    );
  }

  if (loadError || !order) {
    return (
      <SafeAreaView
        edges={['top']}
        style={[styles.safe, { backgroundColor: colors.surface }]}
      >
        <FallbackDetailHeader onBackPress={handleBackPress} />
        <View style={styles.centeredStateWrap}>
          <LahmErrorState
            title="Unable to load order details"
            description={
              loadError ??
              'We could not retrieve this order right now. Please try again.'
            }
            icon={
              <Ionicons
                name={isOffline ? 'cloud-offline-outline' : 'alert-circle-outline'}
                size={28}
                color={colors.error}
              />
            }
            retryLabel={
              !isInvalidOrderId && !isOffline && isBackendConfigured
                ? 'Retry'
                : 'Back to My Orders'
            }
            onRetry={
              !isInvalidOrderId && !isOffline && isBackendConfigured
                ? () => {
                    void refresh();
                  }
                : handleBackPress
            }
          />
          {!isInvalidOrderId && !isOffline && isBackendConfigured ? (
            <LahmButton
              variant="secondary"
              label="Back to My Orders"
              onPress={handleBackPress}
            />
          ) : null}
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      edges={['top']}
      style={[styles.safe, { backgroundColor: colors.surface }]}
    >
      <OrderDetailHeader
        orderNumber={order.orderNumber}
        placedAt={order.placedAt}
        status={order.status}
        cancelledBy={order.cancelledBy}
        onBackPress={handleBackPress}
      />

      <ScrollView
        ref={(instance) => {
          scrollViewRef.current = instance;
        }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={() => {
              if (!isOffline) {
                void refresh();
              }
            }}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom, 24) + 8 },
        ]}
      >
        {isOffline || refreshError || order.pendingProposal || actionNotice ? (
          <View style={styles.bannersStack}>
            {isOffline ? (
              <LahmBanner
                tone="warning"
                title="You are offline"
                message="Showing last loaded order details. Reconnect for live status updates."
                icon={
                  <Ionicons
                    name="cloud-offline-outline"
                    size={18}
                    color={colors.warning}
                  />
                }
              />
            ) : null}

            {refreshError ? (
              <LahmBanner
                tone="error"
                title="Could not refresh order"
                message={refreshError}
                icon={
                  <Ionicons
                    name="alert-circle-outline"
                    size={18}
                    color={colors.error}
                  />
                }
                action={
                  <LahmButton
                    variant="tertiary"
                    label="Retry"
                    onPress={() => void refresh()}
                  />
                }
              />
            ) : null}

            {order.pendingProposal ? (
              <LahmBanner
                tone="warning"
                title="Fulfilment proposal awaiting response"
                message={
                  order.pendingProposal.message ??
                  'Some items have updated availability and need your response.'
                }
                icon={
                  <Ionicons
                    name="alert-outline"
                    size={18}
                    color={colors.warning}
                  />
                }
                action={
                  order.eligibleActions.canRespondToProposal ? (
                    <LahmButton
                      variant="tertiary"
                      label="Review proposal"
                      onPress={handleReviewProposalGuard}
                    />
                  ) : undefined
                }
              />
            ) : null}

            {actionNotice ? (
              <LahmBanner
                tone={actionNotice.tone}
                title={actionNotice.title}
                message={actionNotice.message}
                icon={
                  <Ionicons
                    name={
                      actionNotice.tone === 'error'
                        ? 'alert-circle-outline'
                        : actionNotice.tone === 'warning'
                          ? 'warning-outline'
                          : 'information-circle-outline'
                    }
                    size={18}
                    color={
                      actionNotice.tone === 'error'
                        ? colors.error
                        : actionNotice.tone === 'warning'
                          ? colors.warning
                          : colors.info
                    }
                  />
                }
                action={
                  <LahmButton
                    variant="tertiary"
                    label="Dismiss"
                    onPress={dismissActionNotice}
                  />
                }
              />
            ) : null}
          </View>
        ) : null}

        <OrderStatusSection order={order} />

        <DeliveryInfoSection order={order} onTrackPress={handleTrackPress} />

        <OrderOutletCard
          outlet={order.outlet}
          onViewOutletPress={handleViewOutlet}
        />

        <OrderItemsSection items={order.items} />

        <OrderPaymentSummaryCard order={order} />

        <OrderActionsSection
          order={order}
          isOffline={isOffline}
          isCancelling={isCancelling}
          onConfirmCancel={handleConfirmCancel}
          onReportOrReturnPress={handleReportOrReturnPress}
          onGetHelpPress={handleHelpPress}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  body: {
    flex: 1,
  },
  fallbackHeader: {
    paddingHorizontal: spacing.pageMargin,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.gutterSm,
  },
  fallbackBackBtn: {
    width: layout.minTouchTarget,
    height: layout.minTouchTarget,
    borderRadius: radii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sessionBannerWrap: {
    paddingHorizontal: spacing.pageMargin,
    paddingTop: spacing.gutterMd,
  },
  centeredStateWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.pageMargin,
    gap: spacing.gutterCard,
  },
  scrollContent: {
    paddingHorizontal: spacing.pageMargin,
    paddingTop: 16,
    gap: 20,
  },
  bannersStack: {
    gap: 10,
  },
});
