import { Ionicons } from '@expo/vector-icons';
import { radii, spacing } from '@lahm/tokens';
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
import { useCallback, useState } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  View,
  type ListRenderItemInfo,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { CategoryFilterBar } from '../components/CategoryFilterBar';
import { CategoryHeader } from '../components/CategoryHeader';
import { CategoryLoadingSkeleton } from '../components/CategoryLoadingSkeleton';
import { CategoryOutletCard } from '../components/CategoryOutletCard';
import { CategoryTabs } from '../components/CategoryTabs';
import { useCategoryOutlets } from '../hooks/useCategoryOutlets';
import {
  normalizeCategoryParam,
  type CategoryOutletItem,
  type LaunchCategoryName,
} from '../types/category.types';

function OutletListSeparator() {
  return <View style={styles.cardGap} />;
}

export default function CategoryResultsScreen() {
  const { colors } = useLahmTheme();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ category?: string | string[] }>();

  const activeCategory = normalizeCategoryParam(params.category);

  const [query, setQuery] = useState('');
  const [openOnly, setOpenOnly] = useState(false);
  const [clearPressed, setClearPressed] = useState(false);

  const {
    isBackendConfigured,
    isOffline,
    selectedLocation,
    serviceable,
    outlets,
    totalFilteredCount,
    cartDistinctCount,
    isLoading,
    isRefreshing,
    error,
    serviceabilityError,
    cartCountError,
    refetchAll,
  } = useCategoryOutlets({
    activeCategory,
    query,
    openOnly,
  });

  const handleBackPress = useCallback(() => {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace('/');
  }, []);

  const handleLocationPress = useCallback(() => {
    router.push('/location');
  }, []);

  const handleBagPress = useCallback(() => {
    router.push('/cart');
  }, []);

  const handleSelectCategory = useCallback((nextCategory: LaunchCategoryName) => {
    setQuery('');
    router.setParams({ category: nextCategory });
  }, []);

  const handleChangeOpenOnly = useCallback((nextOpenOnly: boolean) => {
    setOpenOnly(nextOpenOnly);
  }, []);

  const handleClearSearch = useCallback(() => {
    setQuery('');
  }, []);

  const handleResetFilters = useCallback(() => {
    setQuery('');
    setOpenOnly(false);
  }, []);

  const handleOpenOutlet = useCallback((outletId: string) => {
    router.push({ pathname: '/outlet/[outletId]', params: { outletId } });
  }, []);

  const handleRefresh = useCallback(() => {
    void refetchAll();
  }, [refetchAll]);

  const renderOutletItem = useCallback(
    ({ item }: ListRenderItemInfo<CategoryOutletItem>) => (
      <CategoryOutletCard outlet={item} onPress={handleOpenOutlet} />
    ),
    [handleOpenOutlet],
  );

  const showOutlets = isBackendConfigured && !isOffline && !isLoading && !error;
  const hasActiveFilters = query.trim().length > 0 || openOnly;

  const listHeader = (
    <View style={styles.listHeader}>
      {isOffline ? (
        <LahmBanner
          tone="warning"
          title="You are offline"
          message="Reconnect to refresh live outlets, opening status, and delivery availability."
          icon={
            <Ionicons
              name="cloud-offline-outline"
              size={18}
              color={colors.warning}
            />
          }
        />
      ) : null}

      {serviceable === false ? (
        <LahmBanner
          tone="warning"
          title="Delivery unavailable in this area"
          message="You can still browse Food, Meat, and Clothing, but checkout is disabled for this address. Use the location selector in the header to pick another area."
          icon={
            <Ionicons
              name="alert-circle-outline"
              size={18}
              color={colors.warning}
            />
          }
        />
      ) : null}

      {serviceabilityError ? (
        <LahmBanner
          tone="warning"
          title="Could not verify delivery area"
          message="You can continue browsing outlets while we try again."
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
              label="Retry"
              loading={isRefreshing}
              onPress={handleRefresh}
            />
          }
        />
      ) : null}

      {cartCountError ? (
        <LahmBanner
          tone="warning"
          message="Could not refresh your cart count right now."
          icon={<Ionicons name="bag-outline" size={18} color={colors.warning} />}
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
        value={query}
        onChangeText={setQuery}
        placeholder={`Search outlets or items in ${activeCategory}`}
        accessibilityLabel={`Search outlets or items in ${activeCategory}`}
        leading={
          <Ionicons name="search" size={18} color={colors.onSurfaceVariant} />
        }
        trailing={
          query.length > 0 ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Clear search"
              hitSlop={12}
              onPress={handleClearSearch}
              onPressIn={() => setClearPressed(true)}
              onPressOut={() => setClearPressed(false)}
              style={[
                styles.clearButton,
                clearPressed ? styles.pressed : undefined,
              ]}
            >
              <Ionicons
                name="close-circle"
                size={18}
                color={colors.onSurfaceVariant}
              />
            </Pressable>
          ) : null
        }
      />

      <CategoryFilterBar
        openOnly={openOnly}
        totalCount={showOutlets ? totalFilteredCount : 0}
        onChangeOpenOnly={handleChangeOpenOnly}
      />
    </View>
  );

  const renderEmptyState = () => {
    if (isLoading) {
      return <CategoryLoadingSkeleton />;
    }

    if (error) {
      return (
        <LahmErrorState
          title="Could not load outlets"
          description={
            error instanceof Error
              ? error.message
              : "We couldn't reach Lahm right now. Check your connection and try again."
          }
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
      );
    }

    if (!isBackendConfigured) {
      return (
        <LahmEmptyState
          title="Live outlets unavailable"
          description={`Outlet listings are not connected yet. Connect the backend API to browse live ${activeCategory} outlets in your area.`}
          icon={
            <Ionicons
              name="storefront-outline"
              size={28}
              color={colors.onSurfaceVariant}
            />
          }
          actionLabel="Change delivery location"
          onActionPress={handleLocationPress}
        />
      );
    }

    if (isOffline) {
      return (
        <LahmEmptyState
          title="No connection"
          description={`Reconnect to the internet to load live ${activeCategory} outlets for your area.`}
          icon={
            <Ionicons
              name="cloud-offline-outline"
              size={28}
              color={colors.warning}
            />
          }
        />
      );
    }

    return (
      <View
        accessibilityLiveRegion="polite"
        style={[
          styles.emptyCard,
          { backgroundColor: colors.surfaceContainerLow },
        ]}
      >
        <Ionicons
          name="storefront-outline"
          size={28}
          color={colors.onSurfaceVariant}
        />
        <View style={styles.emptyCopy}>
          <LahmText variant="titleMd" color="onSurface" style={styles.centered}>
            No outlets available here right now
          </LahmText>
          <LahmText
            variant="bodySm"
            color="onSurfaceVariant"
            style={styles.centered}
          >
            {hasActiveFilters
              ? 'Try resetting your search or filters, or pick a different delivery location.'
              : `No ${activeCategory} outlets are available for your selected location yet.`}
          </LahmText>
        </View>
        <View style={styles.emptyActions}>
          <LahmButton
            variant="primary"
            label="Change delivery location"
            fullWidth
            onPress={handleLocationPress}
          />
          {hasActiveFilters ? (
            <LahmButton
              variant="secondary"
              label="Reset filters"
              fullWidth
              onPress={handleResetFilters}
            />
          ) : null}
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView
      edges={['top']}
      style={[styles.safe, { backgroundColor: colors.surface }]}
    >
      <CategoryHeader
        activeCategory={activeCategory}
        selectedLocation={selectedLocation}
        cartDistinctCount={cartDistinctCount}
        onBackPress={handleBackPress}
        onLocationPress={handleLocationPress}
        onBagPress={handleBagPress}
      />

      <CategoryTabs
        activeCategory={activeCategory}
        onSelectCategory={handleSelectCategory}
      />

      <FlatList
        data={showOutlets ? outlets : []}
        keyExtractor={(item) => item.id}
        renderItem={renderOutletItem}
        ItemSeparatorComponent={OutletListSeparator}
        ListHeaderComponent={listHeader}
        ListEmptyComponent={renderEmptyState()}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.listContent,
          {
            paddingBottom: Math.max(insets.bottom, spacing.gutterLg) + spacing.gutterMd,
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
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  listContent: {
    paddingHorizontal: spacing.pageMargin,
    paddingTop: spacing.gutterMd,
    flexGrow: 1,
  },
  listHeader: {
    gap: spacing.gutterCard,
    marginBottom: 20,
  },
  cardGap: {
    height: 20,
  },
  clearButton: {
    padding: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.72,
  },
  emptyCard: {
    borderRadius: radii.md,
    paddingHorizontal: spacing.gutterMd,
    paddingVertical: spacing.gutterXl,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.gutterMd,
  },
  emptyCopy: {
    maxWidth: 280,
    gap: spacing.gutterXs,
    alignItems: 'center',
  },
  centered: {
    textAlign: 'center',
  },
  emptyActions: {
    alignSelf: 'stretch',
    maxWidth: 280,
    gap: spacing.gutterSm,
  },
});
