import { Ionicons } from '@expo/vector-icons';
import { layout, radii, spacing } from '@lahm/tokens';
import {
  LahmBanner,
  LahmButton,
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
import { CreateSupportTicketSheet } from '../components/CreateSupportTicketSheet';
import { RecentOrderHelpCard } from '../components/RecentOrderHelpCard';
import { SupportHeader } from '../components/SupportHeader';
import { SupportTicketCard } from '../components/SupportTicketCard';
import { SupportTopicList } from '../components/SupportTopicList';
import { useSupportHelp } from '../hooks/useSupportHelp';
import type {
  SupportContextualOrder,
  SupportTicketCategory,
  SupportTicketSummary,
} from '../types/support.types';

export type SupportOrderHelpScreenProps = {
  routeOrderId?: string | null;
};

type SheetLaunchConfig = {
  visible: boolean;
  sessionKey: number;
  category: SupportTicketCategory;
  attachOrder: SupportContextualOrder | null;
};

export default function SupportOrderHelpScreen({
  routeOrderId,
}: SupportOrderHelpScreenProps) {
  const { colors } = useLahmTheme();
  const insets = useSafeAreaInsets();

  const {
    isAuthenticated,
    isOffline,
    contextOrder,
    tickets,
    isInitialLoading,
    isRefreshing,
    isFetchingNextPage,
    hasNextPage,
    loadError,
    cachedRefreshError,
    paginationError,
    isCreatingTicket,
    createTicketError,
    actionNotice,
    sessionExpiredNotice,
    refresh,
    loadMore,
    submitNewTicket,
    clearCreateTicketError,
    dismissActionNotice,
    dismissSessionExpiredNotice,
  } = useSupportHelp(routeOrderId);

  const [sheetState, setSheetState] = useState<SheetLaunchConfig>({
    visible: false,
    sessionKey: 0,
    category: 'order',
    attachOrder: null,
  });
  const [loadMorePressed, setLoadMorePressed] = useState(false);
  const [retryPressed, setRetryPressed] = useState(false);

  const handleBackPress = useCallback(() => {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace('/(tabs)/account');
  }, []);

  const handleSignInPress = useCallback(() => {
    router.push({
      pathname: '/auth/phone',
      params: { context: 'account' },
    });
  }, []);

  const openTicketSheet = useCallback(
    (category: SupportTicketCategory, orderForContext: SupportContextualOrder | null) => {
      clearCreateTicketError();
      setSheetState((prev) => ({
        visible: true,
        sessionKey: prev.sessionKey + 1,
        category,
        attachOrder: orderForContext,
      }));
    },
    [clearCreateTicketError],
  );

  const closeTicketSheet = useCallback(() => {
    clearCreateTicketError();
    setSheetState((prev) => ({
      ...prev,
      visible: false,
    }));
  }, [clearCreateTicketError]);

  const handleViewOrder = useCallback((orderId: string) => {
    router.push({
      pathname: '/orders/[orderId]',
      params: { orderId },
    });
  }, []);

  const handleReportOrderIssue = useCallback(
    (order: SupportContextualOrder) => {
      const flow =
        order.category.trim().toUpperCase() === 'CLOTHING'
          ? 'clothing'
          : 'food';
      router.push({
        pathname: '/support/report',
        params: { orderId: order.id, flow },
      });
    },
    [],
  );

  const handleOpenTicket = useCallback((ticket: SupportTicketSummary) => {
    router.push({
      pathname: '/support/[ticketId]',
      params: { ticketId: ticket.id },
    });
  }, []);

  const requestsCountLabel = isInitialLoading
    ? 'Loading...'
    : loadError
      ? 'Unavailable'
      : tickets.length === 1
        ? '1 request'
        : `${tickets.length} requests`;

  return (
    <SafeAreaView
      edges={['top']}
      style={[styles.safe, { backgroundColor: colors.surface }]}
    >
      <SupportHeader
        onBackPress={handleBackPress}
        onNewIssuePress={() => openTicketSheet('order', contextOrder)}
      />

      {!isAuthenticated ? (
        <View style={styles.guestWrap}>
          {sessionExpiredNotice ? (
            <LahmBanner
              tone="warning"
              title="Session expired"
              message="Please sign in again to access Support & Order Help."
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
          ) : null}

          <View
            style={[
              styles.guestCard,
              { backgroundColor: colors.surfaceContainerLow },
            ]}
          >
            <View
              style={[
                styles.guestIconCircle,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.outlineVariant,
                  borderWidth: layout.hairlineWidth,
                },
              ]}
            >
              <Ionicons
                name="headset-outline"
                size={26}
                color={colors.onSurfaceVariant}
              />
            </View>
            <View style={styles.guestCopy}>
              <LahmText
                variant="headlineSm"
                color="onSurface"
                style={styles.centeredText}
              >
                Sign in to access Support
              </LahmText>
              <LahmText
                variant="bodyMd"
                color="onSurfaceVariant"
                style={styles.centeredText}
              >
                Verify your mobile number to view your support requests and get help with orders.
              </LahmText>
            </View>
            <LahmButton
              variant="primary"
              label="Sign in to continue"
              onPress={handleSignInPress}
              fullWidth
            />
          </View>
        </View>
      ) : (
        <ScrollView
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
          {isOffline || cachedRefreshError || actionNotice ? (
            <View style={styles.bannersStack}>
              {isOffline ? (
                <LahmBanner
                  tone="warning"
                  title="You are offline"
                  message="Showing saved support requests. Reconnect to load updates or submit a new ticket."
                  icon={
                    <Ionicons
                      name="cloud-offline-outline"
                      size={18}
                      color={colors.warning}
                    />
                  }
                />
              ) : null}

              {cachedRefreshError ? (
                <LahmBanner
                  tone="error"
                  title="Could not refresh support requests"
                  message={cachedRefreshError}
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
                            : actionNotice.tone === 'success'
                              ? 'checkmark-circle-outline'
                              : 'information-circle-outline'
                      }
                      size={18}
                      color={
                        actionNotice.tone === 'error'
                          ? colors.error
                          : actionNotice.tone === 'warning'
                            ? colors.warning
                            : actionNotice.tone === 'success'
                              ? colors.success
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

          {contextOrder ? (
            <RecentOrderHelpCard
              order={contextOrder}
              onViewOrderPress={handleViewOrder}
              onReportOrderIssuePress={handleReportOrderIssue}
              onGeneralSupportPress={(order) => openTicketSheet('order', order)}
            />
          ) : null}

          <SupportTopicList
            onSelectTopic={(category) =>
              openTicketSheet(
                category,
                category === 'order' ||
                  category === 'delivery' ||
                  category === 'payment'
                  ? contextOrder
                  : null,
              )
            }
          />

          <View style={styles.ticketsSection}>
            <View style={styles.ticketsHeaderRow}>
              <LahmText
                variant="titleMd"
                color="onSurface"
                accessibilityRole="header"
              >
                Your support requests
              </LahmText>
              <LahmText
                variant="bodySm"
                color="onSurfaceVariant"
                tabularNums
              >
                {requestsCountLabel}
              </LahmText>
            </View>

            {isInitialLoading ? (
              <View
                accessibilityLiveRegion="polite"
                style={[
                  styles.stateCard,
                  { backgroundColor: colors.surfaceContainerLow },
                ]}
              >
                <ActivityIndicator size="small" color={colors.primary} />
                <LahmText variant="bodyMd" color="onSurfaceVariant">
                  Loading support requests...
                </LahmText>
              </View>
            ) : loadError ? (
              <View
                style={[
                  styles.errorCard,
                  {
                    backgroundColor: colors.surfaceContainerLow,
                    borderColor: colors.outlineVariant,
                    borderWidth: layout.hairlineWidth,
                  },
                ]}
              >
                <Ionicons
                  name="cloud-offline-outline"
                  size={28}
                  color={colors.error}
                />
                <View style={styles.stateCopy}>
                  <LahmText
                    variant="titleMd"
                    color="onSurface"
                    style={styles.centeredText}
                  >
                    Could not load support requests
                  </LahmText>
                  <LahmText
                    variant="bodySm"
                    color="onSurfaceVariant"
                    style={styles.centeredText}
                  >
                    {loadError}
                  </LahmText>
                </View>

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Retry loading support requests"
                  hitSlop={4}
                  onPress={() => {
                    void refresh();
                  }}
                  onPressIn={() => setRetryPressed(true)}
                  onPressOut={() => setRetryPressed(false)}
                  style={[
                    styles.retryButton,
                    {
                      backgroundColor: retryPressed
                        ? colors.surfaceContainer
                        : colors.surface,
                      borderColor: colors.outlineVariant,
                      borderWidth: layout.hairlineWidth,
                    },
                  ]}
                >
                  <Ionicons
                    name="refresh"
                    size={18}
                    color={colors.primaryHover}
                  />
                  <LahmText variant="labelSm" color="primaryHover">
                    Retry
                  </LahmText>
                </Pressable>
              </View>
            ) : tickets.length === 0 ? (
              <View
                accessibilityLiveRegion="polite"
                style={[
                  styles.stateCard,
                  { backgroundColor: colors.surfaceContainerLow },
                ]}
              >
                <View
                  style={[
                    styles.emptyIconCircle,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.outlineVariant,
                      borderWidth: layout.hairlineWidth,
                    },
                  ]}
                >
                  <Ionicons
                    name="headset-outline"
                    size={24}
                    color={colors.onSurfaceVariant}
                  />
                </View>
                <View style={styles.stateCopy}>
                  <LahmText
                    variant="titleMd"
                    color="onSurface"
                    style={styles.centeredText}
                  >
                    No support requests yet
                  </LahmText>
                  <LahmText
                    variant="bodySm"
                    color="onSurfaceVariant"
                    style={styles.centeredText}
                  >
                    If you have an issue with an order, delivery, or payment, you can raise a request anytime.
                  </LahmText>
                </View>
                <LahmButton
                  variant="primary"
                  label="Report an issue"
                  onPress={() => openTicketSheet('order', contextOrder)}
                />
              </View>
            ) : (
              <View style={styles.ticketsList}>
                {tickets.map((ticket) => (
                  <SupportTicketCard
                    key={ticket.id}
                    ticket={ticket}
                    onPress={handleOpenTicket}
                  />
                ))}

                {paginationError ? (
                  <LahmBanner
                    tone="error"
                    message={paginationError}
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
                          void loadMore();
                        }}
                      />
                    }
                  />
                ) : null}

                {hasNextPage ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={
                      isFetchingNextPage
                        ? 'Loading more support requests'
                        : 'Load more requests'
                    }
                    accessibilityState={{
                      disabled: isFetchingNextPage || isOffline,
                      busy: isFetchingNextPage,
                    }}
                    disabled={isFetchingNextPage || isOffline}
                    onPress={() => {
                      void loadMore();
                    }}
                    onPressIn={() => setLoadMorePressed(true)}
                    onPressOut={() => setLoadMorePressed(false)}
                    style={[
                      styles.loadMoreButton,
                      {
                        backgroundColor:
                          loadMorePressed && !isFetchingNextPage && !isOffline
                            ? colors.surfaceContainerLow
                            : colors.surface,
                        borderColor: colors.outlineVariant,
                        borderWidth: layout.hairlineWidth,
                        opacity:
                          isOffline && !isFetchingNextPage ? 0.6 : 1,
                      },
                    ]}
                  >
                    {isFetchingNextPage ? (
                      <View style={styles.loadMoreInner}>
                        <ActivityIndicator size="small" color={colors.primary} />
                        <LahmText variant="labelSm" color="onSurface">
                          Loading...
                        </LahmText>
                      </View>
                    ) : (
                      <LahmText variant="labelSm" color="onSurface">
                        Load more requests
                      </LahmText>
                    )}
                  </Pressable>
                ) : null}
              </View>
            )}
          </View>
        </ScrollView>
      )}

      <CreateSupportTicketSheet
        visible={sheetState.visible}
        sessionKey={sheetState.sessionKey}
        initialCategory={sheetState.category}
        initialOrder={sheetState.attachOrder}
        isOffline={isOffline}
        isSubmitting={isCreatingTicket}
        submitError={createTicketError}
        onClearSubmitError={clearCreateTicketError}
        onSubmit={submitNewTicket}
        onClose={closeTicketSheet}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  guestWrap: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: spacing.pageMargin,
    gap: spacing.gutterMd,
  },
  guestCard: {
    borderRadius: radii.md,
    padding: spacing.gutterLg,
    alignItems: 'center',
    gap: spacing.gutterCard,
  },
  guestIconCircle: {
    width: 56,
    height: 56,
    borderRadius: radii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  guestCopy: {
    maxWidth: 300,
    alignItems: 'center',
    gap: spacing.gutterXs,
  },
  scrollContent: {
    paddingHorizontal: spacing.pageMargin,
    paddingTop: 16,
    gap: 20,
  },
  bannersStack: {
    gap: 10,
  },
  ticketsSection: {
    gap: 12,
  },
  ticketsHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.gutterSm,
  },
  ticketsList: {
    gap: 12,
  },
  stateCard: {
    borderRadius: radii.md,
    padding: spacing.gutterLg,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  errorCard: {
    borderRadius: radii.md,
    padding: 20,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  emptyIconCircle: {
    width: 48,
    height: 48,
    borderRadius: radii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stateCopy: {
    maxWidth: 280,
    alignItems: 'center',
    gap: spacing.gutterXs,
  },
  centeredText: {
    textAlign: 'center',
  },
  retryButton: {
    minHeight: 40,
    paddingHorizontal: 16,
    borderRadius: radii.default,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  loadMoreButton: {
    width: '100%',
    minHeight: layout.minTouchTarget,
    borderRadius: radii.default,
    paddingHorizontal: 16,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadMoreInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.gutterSm,
  },
});
