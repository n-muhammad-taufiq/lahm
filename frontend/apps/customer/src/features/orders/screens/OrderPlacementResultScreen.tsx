import { Ionicons } from '@expo/vector-icons';
import { spacing } from '@lahm/tokens';
import {
  LahmBanner,
  LahmButton,
  LahmEmptyState,
  useLahmTheme,
} from '@lahm/ui';
import { useEffect } from 'react';
import {
  BackHandler,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { OrderOutcomeHero } from '../components/OrderOutcomeHero';
import { OrderResultHeader } from '../components/OrderResultHeader';
import { OrderSummaryCard } from '../components/OrderSummaryCard';
import { useOrderPlacementResult } from '../hooks/useOrderPlacementResult';

export default function OrderPlacementResultScreen() {
  const { colors } = useLahmTheme();
  const insets = useSafeAreaInsets();

  const {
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
  } = useOrderPlacementResult();

  useEffect(() => {
    const subscription = BackHandler.addEventListener(
      'hardwareBackPress',
      () => {
        if (outcome === 'placed') {
          continueShopping();
          return true;
        }
        if (outcome === 'failed' || outcome === 'uncertain') {
          returnToCart();
          return true;
        }
        return false;
      },
    );
    return () => subscription.remove();
  }, [continueShopping, outcome, returnToCart]);

  if (!outcome || !snapshot) {
    return (
      <SafeAreaView
        edges={['top']}
        style={[styles.safe, { backgroundColor: colors.surface }]}
      >
        <OrderResultHeader />
        <View style={styles.emptyWrap}>
          <LahmEmptyState
            title="No active order result"
            description="Place an order from Cart & Checkout or check your recent orders."
            icon={
              <Ionicons
                name="receipt-outline"
                size={28}
                color={colors.onSurfaceVariant}
              />
            }
            actionLabel="Continue Shopping"
            onActionPress={continueShopping}
          />
        </View>
      </SafeAreaView>
    );
  }

  const displayOutletName =
    placedOrder?.outletName?.trim() || snapshot.outletName;
  const displayTotal =
    placedOrder?.grandTotal ?? snapshot.payableTotal;
  const displayPaymentMethod =
    placedOrder?.paymentMethod ?? snapshot.paymentMethod;

  const isBusy = isRetrying || isCheckingStatus;

  return (
    <SafeAreaView
      edges={['top']}
      style={[styles.safe, { backgroundColor: colors.surface }]}
    >
      <OrderResultHeader />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingBottom: Math.max(insets.bottom, spacing.gutterLg) + spacing.gutterMd,
          },
        ]}
      >
        <View style={styles.column}>
          <OrderOutcomeHero
            outcome={outcome}
            outletName={displayOutletName}
          />

          {isOffline ? (
            <LahmBanner
              tone="warning"
              title="You are offline"
              message="Reconnect to retry placing your order or verify its status with the server."
              icon={
                <Ionicons
                  name="cloud-offline-outline"
                  size={18}
                  color={colors.warning}
                />
              }
            />
          ) : null}

          {outcome === 'failed' && errorInfo?.message ? (
            <LahmBanner
              tone={errorInfo.requiresRequote ? 'warning' : 'error'}
              message={errorInfo.message}
              icon={
                <Ionicons
                  name={
                    errorInfo.requiresRequote
                      ? 'warning-outline'
                      : 'alert-circle-outline'
                  }
                  size={18}
                  color={errorInfo.requiresRequote ? colors.warning : colors.error}
                />
              }
            />
          ) : null}

          {notice ? (
            <LahmBanner
              tone={notice.tone}
              message={notice.message}
              icon={
                <Ionicons
                  name={
                    notice.tone === 'error'
                      ? 'alert-circle-outline'
                      : notice.tone === 'warning'
                        ? 'warning-outline'
                        : 'information-circle-outline'
                  }
                  size={18}
                  color={
                    notice.tone === 'error'
                      ? colors.error
                      : notice.tone === 'warning'
                        ? colors.warning
                        : colors.info
                  }
                />
              }
              action={
                notice.actionKind === 'orders_tab' ? (
                  <LahmButton
                    variant="tertiary"
                    label="Open Orders Tab"
                    onPress={openOrdersTab}
                  />
                ) : notice.actionKind === 'sign_in' ? (
                  <LahmButton
                    variant="tertiary"
                    label="Sign In"
                    onPress={openSignIn}
                  />
                ) : notice.actionKind === 'retry_status' ? (
                  <LahmButton
                    variant="tertiary"
                    label="Retry"
                    loading={isCheckingStatus}
                    onPress={() => void checkOrderStatus()}
                  />
                ) : (
                  <LahmButton
                    variant="tertiary"
                    label="Dismiss"
                    onPress={dismissNotice}
                  />
                )
              }
            />
          ) : null}

          <OrderSummaryCard
            outcome={outcome}
            orderNumber={placedOrder?.orderNumber}
            orderId={placedOrder?.orderId}
            outletName={displayOutletName}
            payableTotal={displayTotal}
            paymentMethod={displayPaymentMethod}
            status={placedOrder?.status}
          />

          {outcome === 'placed' ? (
            <View style={styles.actions}>
              <LahmButton
                variant="primary"
                label="View Order"
                fullWidth
                onPress={viewOrder}
                style={styles.primaryCta}
              />
              <LahmButton
                variant="secondary"
                label="Continue Shopping"
                fullWidth
                onPress={continueShopping}
                style={styles.secondaryCta}
              />
            </View>
          ) : outcome === 'failed' ? (
            <View style={styles.actions}>
              <LahmButton
                variant="primary"
                label={isRetrying ? 'Retrying order...' : 'Retry Order'}
                loading={isRetrying}
                disabled={isBusy}
                fullWidth
                onPress={() => void retryOrder()}
                style={styles.primaryCta}
              />
              <LahmButton
                variant="secondary"
                label="Return to Cart & Checkout"
                disabled={isBusy}
                fullWidth
                onPress={returnToCart}
                style={styles.secondaryCta}
              />
            </View>
          ) : (
            <View style={styles.actions}>
              <LahmButton
                variant="primary"
                label={
                  isCheckingStatus
                    ? 'Checking order status...'
                    : 'Check Order Status'
                }
                loading={isCheckingStatus}
                disabled={isBusy}
                fullWidth
                onPress={() => void checkOrderStatus()}
                style={styles.primaryCta}
              />
              <LahmButton
                variant="secondary"
                label="Return to Cart & Checkout"
                disabled={isBusy}
                fullWidth
                onPress={returnToCart}
                style={styles.secondaryCta}
              />
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  emptyWrap: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: spacing.pageMargin,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: spacing.pageMargin,
    paddingTop: spacing.gutterMd,
  },
  column: {
    width: '100%',
    maxWidth: 400,
    alignSelf: 'center',
    gap: 20,
  },
  actions: {
    gap: 10,
  },
  primaryCta: {
    minHeight: 48,
  },
  secondaryCta: {
    minHeight: 48,
  },
});
