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
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { GuestOrdersPrompt } from '../components/GuestOrdersPrompt';
import { TrackingHeader } from '../components/TrackingHeader';
import { TrackingMapSlot } from '../components/TrackingMapSlot';
import { TrackingOrderFooterCard } from '../components/TrackingOrderFooterCard';
import { TrackingPartnerCard } from '../components/TrackingPartnerCard';
import { TrackingProgressCard } from '../components/TrackingProgressCard';
import { useDeliveryTracking } from '../hooks/useDeliveryTracking';

export type LiveDeliveryTrackingScreenProps = {
  orderId: string;
};

function FallbackTrackingHeader({ onBackPress }: { onBackPress: () => void }) {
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
        accessibilityLabel="Back to Order Details"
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
        Live Tracking
      </LahmText>
    </View>
  );
}

export default function LiveDeliveryTrackingScreen({
  orderId,
}: LiveDeliveryTrackingScreenProps) {
  const { colors } = useLahmTheme();
  const insets = useSafeAreaInsets();

  const {
    snapshot,
    visualState,
    isBackendConfigured,
    isAuthenticated,
    isOffline,
    isInvalidOrderId,
    isInitialLoading,
    isRefreshing,
    loadError,
    refreshError,
    actionNotice,
    sessionExpiredNotice,
    refresh,
    callPartner,
    dismissActionNotice,
    dismissSessionExpiredNotice,
  } = useDeliveryTracking(orderId);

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

  const handleOrderDetailsPress = useCallback(() => {
    if (!snapshot) {
      return;
    }
    router.push({
      pathname: '/orders/[orderId]',
      params: { orderId: snapshot.orderId },
    });
  }, [snapshot]);

  const handleGetHelpPress = useCallback(() => {
    if (!snapshot) {
      return;
    }
    router.push({
      pathname: '/support',
      params: { orderId: snapshot.orderId },
    });
  }, [snapshot]);

  if (!isAuthenticated) {
    return (
      <SafeAreaView
        edges={['top']}
        style={[styles.safe, { backgroundColor: colors.surface }]}
      >
        <FallbackTrackingHeader onBackPress={handleBackPress} />
        <View style={styles.body}>
          {sessionExpiredNotice ? (
            <View style={styles.sessionBannerWrap}>
              <LahmBanner
                tone="warning"
                title="Session expired"
                message="Please sign in again to track your delivery."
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
        <FallbackTrackingHeader onBackPress={handleBackPress} />
        <View
          accessibilityLiveRegion="polite"
          style={styles.centeredStateWrap}
        >
          <ActivityIndicator size="small" color={colors.primary} />
          <LahmText variant="bodyMd" color="onSurfaceVariant">
            Loading live tracking...
          </LahmText>
        </View>
      </SafeAreaView>
    );
  }

  if (loadError || !snapshot || !visualState) {
    const canRetry = !isInvalidOrderId && !isOffline && isBackendConfigured;
    return (
      <SafeAreaView
        edges={['top']}
        style={[styles.safe, { backgroundColor: colors.surface }]}
      >
        <FallbackTrackingHeader onBackPress={handleBackPress} />
        <View style={styles.centeredStateWrap}>
          <LahmErrorState
            title="Unable to load live tracking"
            description={
              loadError ??
              'We could not retrieve delivery tracking right now. Please try again.'
            }
            icon={
              <Ionicons
                name={isOffline ? 'cloud-offline-outline' : 'alert-circle-outline'}
                size={28}
                color={colors.error}
              />
            }
            retryLabel={canRetry ? 'Retry' : 'Back'}
            onRetry={
              canRetry
                ? () => {
                    void refresh();
                  }
                : handleBackPress
            }
          />
          {canRetry ? (
            <LahmButton
              variant="secondary"
              label="Back"
              onPress={handleBackPress}
            />
          ) : null}
        </View>
      </SafeAreaView>
    );
  }

  const alertBanner = visualState.alertBanner;

  return (
    <SafeAreaView
      edges={['top']}
      style={[styles.safe, { backgroundColor: colors.surface }]}
    >
      <TrackingHeader
        orderNumber={snapshot.orderNumber}
        outletName={snapshot.outletName}
        visualState={visualState}
        isRefreshing={isRefreshing}
        onBackPress={handleBackPress}
        onRefreshPress={() => {
          void refresh();
        }}
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={() => {
              void refresh();
            }}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom, 24) + 4 },
        ]}
      >
        {alertBanner || refreshError || actionNotice ? (
          <View style={styles.bannersStack} accessibilityLiveRegion="polite">
            {alertBanner ? (
              <LahmBanner
                tone={alertBanner.tone}
                title={alertBanner.title}
                message={alertBanner.message}
                icon={
                  <Ionicons
                    name={
                      alertBanner.actionKind === 'refresh'
                        ? 'cloud-offline-outline'
                        : 'information-circle-outline'
                    }
                    size={18}
                    color={
                      alertBanner.tone === 'error'
                        ? colors.error
                        : colors.warning
                    }
                  />
                }
                action={
                  alertBanner.actionKind === 'refresh' ? (
                    <LahmButton
                      variant="tertiary"
                      label="Refresh"
                      onPress={() => {
                        void refresh();
                      }}
                    />
                  ) : (
                    <LahmButton
                      variant="tertiary"
                      label="Get help"
                      onPress={handleGetHelpPress}
                    />
                  )
                }
              />
            ) : null}

            {refreshError ? (
              <LahmBanner
                tone="error"
                title="Refresh failed"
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
                    onPress={() => {
                      void refresh();
                    }}
                  />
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

        <TrackingMapSlot snapshot={snapshot} visualState={visualState} />

        <TrackingProgressCard visualState={visualState} />

        {snapshot.partner ? (
          <TrackingPartnerCard
            partner={snapshot.partner}
            allowContact={visualState.allowContact}
            onCallPress={() => {
              void callPartner();
            }}
          />
        ) : null}

        <TrackingOrderFooterCard
          snapshot={snapshot}
          onOrderDetailsPress={handleOrderDetailsPress}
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
    paddingTop: 12,
    gap: 16,
  },
  bannersStack: {
    gap: 10,
  },
});
