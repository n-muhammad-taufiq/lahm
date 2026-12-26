import { Ionicons } from '@expo/vector-icons';
import { LahmApiError } from '@lahm/api';
import { spacing } from '@lahm/tokens';
import {
  LahmBanner,
  LahmButton,
  LahmEmptyState,
  LahmErrorState,
  LahmSearchBar,
  LahmText,
  useLahmTheme,
} from '@lahm/ui';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  View,
  type ListRenderItemInfo,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { OutletHeroSection } from '../components/OutletHeroSection';
import { StorefrontCartBar } from '../components/StorefrontCartBar';
import { StorefrontHeader } from '../components/StorefrontHeader';
import { StorefrontLoadingSkeleton } from '../components/StorefrontLoadingSkeleton';
import { StorefrontProductRow } from '../components/StorefrontProductRow';
import { StorefrontSectionPills } from '../components/StorefrontSectionPills';
import {
  ALL_ITEMS_SECTION,
  useOutletStorefront,
} from '../hooks/useOutletStorefront';
import type {
  StorefrontListEntry,
  StorefrontProduct,
} from '../types/storefront.types';

function normalizeOutletId(raw: string | string[] | undefined): string {
  const value = Array.isArray(raw) ? raw[0] : raw;
  return typeof value === 'string' ? value.trim() : '';
}

function resolveErrorMessage(error: unknown, fallback: string): string {
  return error instanceof LahmApiError ? error.message : fallback;
}

type SearchClearButtonProps = {
  onPress: () => void;
};

function SearchClearButton({ onPress }: SearchClearButtonProps) {
  const { colors } = useLahmTheme();
  const [pressed, setPressed] = useState(false);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Clear search"
      hitSlop={12}
      onPress={onPress}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      style={[styles.clearButton, pressed ? styles.pressed : undefined]}
    >
      <Ionicons
        name="close-circle"
        size={18}
        color={colors.onSurfaceVariant}
      />
    </Pressable>
  );
}

export default function OutletStorefrontScreen() {
  const { colors } = useLahmTheme();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ outletId?: string | string[] }>();
  const outletId = normalizeOutletId(params.outletId);

  const [searchQuery, setSearchQuery] = useState('');
  const [activeSection, setActiveSection] = useState(ALL_ITEMS_SECTION);
  const [routeNotice, setRouteNotice] = useState<string | null>(null);

  const {
    isBackendConfigured,
    isOffline,
    isAuthenticated,
    hasOutletId,
    isNotFound,
    selectedLocation,
    serviceable,
    outlet,
    allProducts,
    listEntries,
    sectionPills,
    effectiveSection,
    isOrderingAllowed,
    headerCartDistinctCount,
    isCurrentOutletCart,
    currentOutletDistinctCount,
    currentOutletSubtotal,
    pendingItemIds,
    actionNotice,
    isLoading,
    isRefreshing,
    loadError,
    serviceabilityError,
    cartError,
    getItemQuantity,
    adjustItemQuantity,
    dismissActionNotice,
    refetchAll,
  } = useOutletStorefront({
    outletId,
    searchQuery,
    activeSection,
  });

  const pendingSet = useMemo(() => new Set(pendingItemIds), [pendingItemIds]);

  const handleBackPress = useCallback(() => {
    setRouteNotice(null);
    dismissActionNotice();
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace('/');
  }, [dismissActionNotice]);

  const handleGoHome = useCallback(() => {
    router.replace('/');
  }, []);

  const handleLocationPress = useCallback(() => {
    setRouteNotice(null);
    dismissActionNotice();
    router.push('/location');
  }, [dismissActionNotice]);

  const handleOpenCart = useCallback(() => {
    setRouteNotice(null);
    dismissActionNotice();
    router.push('/cart');
  }, [dismissActionNotice]);

  const handleSelectCustomizable = useCallback(
    (product: StorefrontProduct) => {
      dismissActionNotice();
      setRouteNotice(
        isOrderingAllowed
          ? `Options for ${product.name} will open once Product Details is connected.`
          : `Options for ${product.name} will open once Product Details is connected. Ordering is currently paused for this outlet.`,
      );
    },
    [dismissActionNotice, isOrderingAllowed],
  );

  const handleDismissNotices = useCallback(() => {
    setRouteNotice(null);
    dismissActionNotice();
  }, [dismissActionNotice]);

  const handleClearSearch = useCallback(() => {
    setSearchQuery('');
  }, []);

  const handleResetFilters = useCallback(() => {
    setSearchQuery('');
    setActiveSection(ALL_ITEMS_SECTION);
  }, []);

  const handleRefresh = useCallback(() => {
    void refetchAll();
  }, [refetchAll]);

  const renderEntry = useCallback(
    ({ item }: ListRenderItemInfo<StorefrontListEntry>) => {
      if (item.type === 'section') {
        return (
          <View style={styles.sectionHeader}>
            <LahmText
              variant="headlineSm"
              color="onSurface"
              accessibilityRole="header"
            >
              {item.title}
            </LahmText>
          </View>
        );
      }

      const product = item.product;
      return (
        <StorefrontProductRow
          product={product}
          quantity={getItemQuantity(product)}
          isOrderingAllowed={isOrderingAllowed}
          isPending={pendingSet.has(product.id)}
          isOffline={isOffline}
          showTopBorder
          showBottomBorder={item.isLastInSection}
          onSelectCustomizable={handleSelectCustomizable}
          onAdjustQuantity={adjustItemQuantity}
        />
      );
    },
    [
      adjustItemQuantity,
      getItemQuantity,
      handleSelectCustomizable,
      isOffline,
      isOrderingAllowed,
      pendingSet,
    ],
  );

  const activeBanner = actionNotice
    ? {
        tone: actionNotice.tone,
        message: actionNotice.message,
      }
    : routeNotice
      ? {
          tone: 'info' as const,
          message: routeNotice,
        }
      : null;

  const listHeader = outlet ? (
    <View style={styles.listHeader}>
      <OutletHeroSection
        outlet={outlet}
        isOrderingAllowed={isOrderingAllowed}
        serviceable={serviceable}
      />

      {serviceabilityError ? (
        <LahmBanner
          tone="warning"
          title="Could not verify delivery area"
          message="You can continue browsing while we try again."
          icon={
            <Ionicons name="warning-outline" size={18} color={colors.warning} />
          }
          action={
            <LahmButton
              variant="tertiary"
              label="Retry"
              loading={isRefreshing}
              onPress={handleRefresh}
            />
          }
        />
      ) : null}

      {cartError ? (
        <LahmBanner
          tone="warning"
          title="Could not load your cart"
          message="Cart badge and existing items could not be verified. Retry before updating your cart."
          icon={
            <Ionicons name="bag-outline" size={18} color={colors.warning} />
          }
          action={
            <LahmButton
              variant="tertiary"
              label="Retry"
              loading={isRefreshing}
              onPress={handleRefresh}
            />
          }
        />
      ) : null}

      <LahmSearchBar
        value={searchQuery}
        onChangeText={setSearchQuery}
        placeholder={`Search in ${outlet.name}`}
        accessibilityLabel={`Search in ${outlet.name}`}
        leading={
          <Ionicons name="search" size={18} color={colors.onSurfaceVariant} />
        }
        trailing={
          searchQuery.length > 0 ? (
            <SearchClearButton onPress={handleClearSearch} />
          ) : null
        }
      />

      <StorefrontSectionPills
        sections={sectionPills}
        activeSection={effectiveSection}
        onSelectSection={setActiveSection}
      />
    </View>
  ) : null;

  const renderFallbackBody = () => {
    if (!hasOutletId || isNotFound) {
      return (
        <View style={styles.stateWrap}>
          <LahmEmptyState
            title="Outlet not found"
            description="We couldn't find this outlet. It may have been removed or the link is incorrect."
            icon={
              <Ionicons
                name="storefront-outline"
                size={28}
                color={colors.onSurfaceVariant}
              />
            }
            actionLabel="Back to Home"
            onActionPress={handleGoHome}
          />
        </View>
      );
    }

    if (!isBackendConfigured) {
      return (
        <View style={styles.stateWrap}>
          <LahmEmptyState
            title="Live outlet unavailable"
            description="Outlet details and menus are not connected yet. Connect the backend API to browse this storefront."
            icon={
              <Ionicons
                name="storefront-outline"
                size={28}
                color={colors.onSurfaceVariant}
              />
            }
            actionLabel="Back to Home"
            onActionPress={handleGoHome}
          />
        </View>
      );
    }

    if (isLoading) {
      return (
        <ScrollView showsVerticalScrollIndicator={false}>
          <StorefrontLoadingSkeleton />
        </ScrollView>
      );
    }

    if (isOffline && !outlet) {
      return (
        <View style={styles.stateWrap}>
          <LahmEmptyState
            title="You are offline"
            description="Reconnect to load this outlet's menu and live availability."
            icon={
              <Ionicons
                name="cloud-offline-outline"
                size={28}
                color={colors.warning}
              />
            }
          />
        </View>
      );
    }

    if (loadError && !outlet) {
      return (
        <View style={styles.stateWrap}>
          <LahmErrorState
            title="Could not load outlet"
            description={resolveErrorMessage(
              loadError,
              "We couldn't reach Lahm right now. Check your connection and try again.",
            )}
            icon={
              <Ionicons
                name="alert-circle-outline"
                size={28}
                color={colors.error}
              />
            }
            retrying={isRefreshing}
            onRetry={handleRefresh}
          />
        </View>
      );
    }

    return null;
  };

  const fallbackBody = renderFallbackBody();

  return (
    <SafeAreaView
      edges={['top']}
      style={[styles.safe, { backgroundColor: colors.surface }]}
    >
      <StorefrontHeader
        selectedLocation={selectedLocation}
        cartDistinctCount={headerCartDistinctCount}
        onBackPress={handleBackPress}
        onLocationPress={handleLocationPress}
        onBagPress={handleOpenCart}
      />

      {isOffline && outlet ? (
        <View style={styles.stickyBanner}>
          <LahmBanner
            tone="warning"
            title="You are offline"
            message="Showing loaded details only. Reconnect to refresh availability or update your cart."
            icon={
              <Ionicons
                name="cloud-offline-outline"
                size={18}
                color={colors.warning}
              />
            }
          />
        </View>
      ) : null}

      {activeBanner ? (
        <View style={styles.stickyBanner}>
          <LahmBanner
            tone={activeBanner.tone}
            message={activeBanner.message}
            icon={
              <Ionicons
                name={
                  activeBanner.tone === 'error'
                    ? 'alert-circle-outline'
                    : activeBanner.tone === 'warning'
                      ? 'warning-outline'
                      : 'information-circle-outline'
                }
                size={18}
                color={
                  activeBanner.tone === 'error'
                    ? colors.error
                    : activeBanner.tone === 'warning'
                      ? colors.warning
                      : colors.info
                }
              />
            }
            action={
              <LahmButton
                variant="tertiary"
                label="Dismiss"
                onPress={handleDismissNotices}
              />
            }
          />
        </View>
      ) : null}

      {fallbackBody ? (
        fallbackBody
      ) : (
        <>
          <FlatList
            data={listEntries}
            keyExtractor={(item) => item.key}
            renderItem={renderEntry}
            ListHeaderComponent={listHeader ?? undefined}
            ListEmptyComponent={
              loadError && allProducts.length === 0 ? (
                <LahmErrorState
                  title="Could not load menu"
                  description={resolveErrorMessage(
                    loadError,
                    "We couldn't reach Lahm right now. Check your connection and try again.",
                  )}
                  icon={
                    <Ionicons
                      name="alert-circle-outline"
                      size={28}
                      color={colors.error}
                    />
                  }
                  retrying={isRefreshing}
                  onRetry={handleRefresh}
                />
              ) : allProducts.length === 0 ? (
                <LahmEmptyState
                  title="No items listed yet"
                  description={`${outlet?.name ?? 'This outlet'} has not published any items right now.`}
                  icon={
                    <Ionicons
                      name="receipt-outline"
                      size={28}
                      color={colors.onSurfaceVariant}
                    />
                  }
                />
              ) : (
                <LahmEmptyState
                  title="No matching items"
                  description={`No items in ${outlet?.name ?? 'this outlet'} match your search.`}
                  icon={
                    <Ionicons
                      name="search-outline"
                      size={28}
                      color={colors.onSurfaceVariant}
                    />
                  }
                  actionLabel="Clear search"
                  onActionPress={handleResetFilters}
                />
              )
            }
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={[
              styles.listContent,
              {
                paddingBottom: isCurrentOutletCart
                  ? spacing.gutterLg
                  : Math.max(insets.bottom, spacing.gutterLg) + spacing.gutterMd,
              },
            ]}
            refreshControl={
              <RefreshControl
                refreshing={isRefreshing}
                onRefresh={handleRefresh}
                tintColor={colors.primary}
                colors={[colors.primary]}
              />
            }
          />

          {isCurrentOutletCart && outlet ? (
            <StorefrontCartBar
              outletName={outlet.name}
              distinctCount={currentOutletDistinctCount}
              subtotal={currentOutletSubtotal}
              isGuest={!isAuthenticated}
              onViewCart={handleOpenCart}
            />
          ) : null}
        </>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  stickyBanner: {
    paddingHorizontal: spacing.pageMargin,
    paddingTop: spacing.gutterSm,
  },
  stateWrap: {
    flex: 1,
    paddingHorizontal: spacing.pageMargin,
    paddingTop: spacing.gutterLg,
  },
  listContent: {
    paddingHorizontal: spacing.pageMargin,
    paddingTop: spacing.gutterMd,
    flexGrow: 1,
  },
  listHeader: {
    gap: spacing.gutterMd,
    marginBottom: spacing.gutterCard,
  },
  sectionHeader: {
    paddingTop: spacing.gutterMd,
    paddingBottom: spacing.gutterSm,
  },
  clearButton: {
    padding: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.72,
  },
});
