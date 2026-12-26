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
import { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  SectionList,
  StyleSheet,
  View,
  type SectionListRenderItemInfo,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { GuestOrdersPrompt } from '../components/GuestOrdersPrompt';
import { MyOrdersHeader } from '../components/MyOrdersHeader';
import { OngoingOrderCard } from '../components/OngoingOrderCard';
import { PastOrderRow } from '../components/PastOrderRow';
import { useMyOrders } from '../hooks/useMyOrders';
import {
  type CustomerOrderListItem,
  type OrderSectionKind,
} from '../types/myOrders.types';

type OrderSection = {
  key: OrderSectionKind;
  title: string;
  data: CustomerOrderListItem[];
};

type LoadMoreOrdersButtonProps = {
  isLoading: boolean;
  disabled: boolean;
  onPress: () => void;
};

function LoadMoreOrdersButton({
  isLoading,
  disabled,
  onPress,
}: LoadMoreOrdersButtonProps) {
  const { colors } = useLahmTheme();
  const [pressed, setPressed] = useState(false);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={
        isLoading ? 'Loading more orders' : 'Load more orders'
      }
      accessibilityState={{ disabled, busy: isLoading }}
      disabled={disabled}
      onPress={onPress}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      style={[
        styles.loadMoreButton,
        {
          backgroundColor:
            pressed && !disabled
              ? colors.surfaceContainerLow
              : colors.surface,
          borderColor: colors.outlineVariant,
          borderWidth: layout.hairlineWidth,
          opacity: disabled && !isLoading ? 0.6 : 1,
        },
      ]}
    >
      {isLoading ? (
        <View style={styles.loadMoreInner}>
          <ActivityIndicator size="small" color={colors.primary} />
          <LahmText variant="labelSm" color="onSurface">
            Loading...
          </LahmText>
        </View>
      ) : (
        <LahmText variant="labelSm" color="onSurface">
          Load more orders
        </LahmText>
      )}
    </Pressable>
  );
}

export default function MyOrdersScreen() {
  const { colors } = useLahmTheme();
  const {
    isAuthenticated,
    isOffline,
    ongoingOrders,
    pastOrders,
    isInitialLoading,
    isRefreshing,
    isFetchingNextPage,
    hasNextPage,
    loadError,
    cachedRefreshError,
    paginationError,
    sessionExpiredNotice,
    dismissSessionExpiredNotice,
    refresh,
    loadMore,
  } = useMyOrders();

  const handleBackPress = useCallback(() => {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace('/');
  }, []);

  const handleSignInPress = useCallback(() => {
    router.push({
      pathname: '/auth/phone',
      params: { context: 'account' },
    });
  }, []);

  const handleContinueShopping = useCallback(() => {
    router.replace('/');
  }, []);

  const handleOpenOrder = useCallback((order: CustomerOrderListItem) => {
    router.push({
      pathname: '/orders/[orderId]',
      params: { orderId: order.id },
    });
  }, []);

  const sections = useMemo<OrderSection[]>(() => {
    const nextSections: OrderSection[] = [];
    if (ongoingOrders.length > 0) {
      nextSections.push({
        key: 'ongoing',
        title: 'Ongoing orders',
        data: ongoingOrders,
      });
    }
    if (pastOrders.length > 0) {
      nextSections.push({
        key: 'past',
        title: 'Past orders',
        data: pastOrders,
      });
    }
    return nextSections;
  }, [ongoingOrders, pastOrders]);

  const renderSectionHeader = useCallback(
    ({ section }: { section: OrderSection }) => {
      const isFirstSection = sections[0]?.key === section.key;
      return (
        <View
          style={
            isFirstSection ? styles.firstSectionHeader : styles.nextSectionHeader
          }
        >
          <LahmText
            variant="titleMd"
            color="onSurface"
            accessibilityRole="header"
          >
            {section.title}
          </LahmText>
        </View>
      );
    },
    [sections],
  );

  const renderItem = useCallback(
    ({
      item,
      index,
      section,
    }: SectionListRenderItemInfo<CustomerOrderListItem, OrderSection>) => {
      if (section.key === 'ongoing') {
        const isLastOngoing = index === section.data.length - 1;
        return (
          <View style={!isLastOngoing ? styles.ongoingCardGap : undefined}>
            <OngoingOrderCard order={item} onPress={handleOpenOrder} />
          </View>
        );
      }

      return (
        <PastOrderRow
          order={item}
          isFirst={index === 0}
          onPress={handleOpenOrder}
        />
      );
    },
    [handleOpenOrder],
  );

  const renderListHeader = () => {
    const hasBanners = Boolean(isOffline || cachedRefreshError);
    if (!hasBanners) {
      return null;
    }

    return (
      <View style={styles.bannersStack}>
        {isOffline ? (
          <LahmBanner
            tone="warning"
            title="You are offline"
            message="Showing saved orders. Reconnect to refresh statuses or load older orders."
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
            title="Could not refresh orders"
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
                onPress={() => void refresh()}
              />
            }
          />
        ) : null}
      </View>
    );
  };

  const renderListFooter = () => {
    if (!paginationError && !hasNextPage) {
      return null;
    }

    return (
      <View style={styles.footerStack}>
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
                onPress={() => void loadMore()}
              />
            }
          />
        ) : null}

        {hasNextPage ? (
          <LoadMoreOrdersButton
            isLoading={isFetchingNextPage}
            disabled={isFetchingNextPage || isOffline}
            onPress={() => void loadMore()}
          />
        ) : null}
      </View>
    );
  };

  const renderBody = () => {
    if (!isAuthenticated) {
      return (
        <View style={styles.guestWrap}>
          {sessionExpiredNotice ? (
            <View style={styles.sessionBannerWrap}>
              <LahmBanner
                tone="warning"
                title="Session expired"
                message="Please sign in again to view your order history."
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
      );
    }

    if (isInitialLoading) {
      return (
        <View
          accessibilityLiveRegion="polite"
          style={styles.centeredStateWrap}
        >
          <ActivityIndicator size="small" color={colors.primary} />
          <LahmText variant="bodyMd" color="onSurfaceVariant">
            Loading your orders...
          </LahmText>
        </View>
      );
    }

    if (loadError) {
      return (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.centeredStateScroll}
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
        >
          <LahmErrorState
            title="Unable to load orders"
            description={loadError}
            icon={
              <Ionicons
                name={isOffline ? 'cloud-offline-outline' : 'alert-circle-outline'}
                size={28}
                color={colors.error}
              />
            }
            retryLabel="Retry"
            onRetry={() => void refresh()}
          />
        </ScrollView>
      );
    }

    if (ongoingOrders.length === 0 && pastOrders.length === 0) {
      return (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.emptyScrollWrap}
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
        >
          <View style={styles.emptyWrap} accessibilityLiveRegion="polite">
            <View
              style={[
                styles.emptyIconCircle,
                { backgroundColor: colors.surfaceContainerLow },
              ]}
            >
              <Ionicons
                name="receipt-outline"
                size={28}
                color={colors.onSurfaceVariant}
              />
            </View>
            <View style={styles.emptyCopy}>
              <LahmText
                variant="headlineSm"
                color="onSurface"
                style={styles.centeredText}
              >
                No orders yet
              </LahmText>
              <LahmText
                variant="bodyMd"
                color="onSurfaceVariant"
                style={styles.centeredText}
              >
                When you place an order from a Food, Meat, or Clothing outlet, it will appear here.
              </LahmText>
            </View>
            <LahmButton
              variant="primary"
              label="Continue Shopping"
              onPress={handleContinueShopping}
              style={styles.emptyCta}
            />
          </View>
        </ScrollView>
      );
    }

    return (
      <SectionList<CustomerOrderListItem, OrderSection>
        sections={sections}
        keyExtractor={(item) => item.id}
        renderSectionHeader={renderSectionHeader}
        renderItem={renderItem}
        ListHeaderComponent={renderListHeader() ?? undefined}
        ListFooterComponent={renderListFooter() ?? undefined}
        stickySectionHeadersEnabled={false}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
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
      />
    );
  };

  return (
    <SafeAreaView
      edges={['top']}
      style={[styles.safe, { backgroundColor: colors.surface }]}
    >
      <MyOrdersHeader onBackPress={handleBackPress} />
      <View style={styles.body}>{renderBody()}</View>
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
  guestWrap: {
    flex: 1,
  },
  sessionBannerWrap: {
    paddingHorizontal: spacing.pageMargin,
    paddingTop: spacing.gutterMd,
  },
  centeredStateScroll: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.pageMargin,
    paddingVertical: spacing.gutterLg,
    gap: spacing.gutterSm,
  },
  centeredStateWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.pageMargin,
    gap: spacing.gutterSm,
  },
  emptyScrollWrap: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  emptyWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.pageMargin,
    paddingVertical: spacing.gutterXl,
    gap: spacing.gutterCard,
  },
  emptyIconCircle: {
    width: 56,
    height: 56,
    borderRadius: radii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyCopy: {
    maxWidth: 280,
    alignItems: 'center',
    gap: spacing.gutterXs,
  },
  centeredText: {
    textAlign: 'center',
  },
  emptyCta: {
    marginTop: spacing.gutterSm,
  },
  listContent: {
    paddingHorizontal: spacing.pageMargin,
    paddingTop: 16,
    paddingBottom: 24,
  },
  bannersStack: {
    gap: 12,
    marginBottom: 16,
  },
  firstSectionHeader: {
    marginBottom: 10,
  },
  nextSectionHeader: {
    marginTop: 20,
    marginBottom: 10,
  },
  ongoingCardGap: {
    marginBottom: 12,
  },
  footerStack: {
    gap: 10,
    marginTop: 10,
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
