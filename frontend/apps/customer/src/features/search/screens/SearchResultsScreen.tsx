import { Ionicons } from '@expo/vector-icons';
import { LahmApiError } from '@lahm/api';
import { spacing } from '@lahm/tokens';
import {
  LahmBanner,
  LahmButton,
  LahmEmptyState,
  LahmErrorState,
  useLahmTheme,
} from '@lahm/ui';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  FlatList,
  RefreshControl,
  StyleSheet,
  View,
  type ListRenderItemInfo,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { FilterSortSheet } from '../components/FilterSortSheet';
import { SearchFilterBar } from '../components/SearchFilterBar';
import { SearchHeader } from '../components/SearchHeader';
import { SearchLoadingSkeleton } from '../components/SearchLoadingSkeleton';
import {
  SearchOutletRow,
  SearchProductRow,
} from '../components/SearchResultRow';
import { SearchTabs } from '../components/SearchTabs';
import { useSearchResults } from '../hooks/useSearchResults';
import {
  normalizeSearchQueryParam,
  type AppliedSearchFilters,
  type SearchAvailabilityFilter,
  type SearchCategoryFilter,
  type SearchOutletRecord,
  type SearchProductRecord,
  type SearchResultTab,
  type SearchSortOption,
} from '../types';

function resolveErrorMessage(error: unknown, fallback: string): string {
  return error instanceof LahmApiError ? error.message : fallback;
}

type CombinedSearchRow =
  | { kind: 'product'; data: SearchProductRecord }
  | { kind: 'outlet'; data: SearchOutletRecord };

export default function SearchResultsScreen() {
  const { colors } = useLahmTheme();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ q?: string | string[] }>();

  const [query, setQuery] = useState<string>(() =>
    normalizeSearchQueryParam(params.q),
  );
  const [activeTab, setActiveTab] = useState<SearchResultTab>('products');
  const [category, setCategory] = useState<SearchCategoryFilter>('All');
  const [availability, setAvailability] =
    useState<SearchAvailabilityFilter>('all');
  const [sortBy, setSortBy] = useState<SearchSortOption>('relevance');
  const [sheetVisible, setSheetVisible] = useState(false);

  const {
    isBackendConfigured,
    isOffline,
    selectedLocation,
    serviceable,
    serviceabilityError,
    productsResult,
    outlets,
    outletsError,
    effectiveSortBy,
    resultCount,
    isOutletsLoading,
    isRefreshing,
    refetchAll,
  } = useSearchResults({
    query,
    activeTab,
    category,
    availability,
    sortBy,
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

  const handleClearQuery = useCallback(() => {
    setQuery('');
  }, []);

  const handleSelectTab = useCallback((nextTab: SearchResultTab) => {
    setActiveTab(nextTab);
    if (nextTab === 'outlets') {
      setSortBy('relevance');
    }
  }, []);

  const handleOpenSheet = useCallback(() => {
    setSheetVisible(true);
  }, []);

  const handleDismissSheet = useCallback(() => {
    setSheetVisible(false);
  }, []);

  const handleApplyFilters = useCallback(
    (next: AppliedSearchFilters) => {
      setCategory(next.category);
      setAvailability(next.availability);
      setSortBy(activeTab === 'products' ? next.sortBy : 'relevance');
      setSheetVisible(false);
    },
    [activeTab],
  );

  const handleClearCategory = useCallback(() => {
    setCategory('All');
  }, []);

  const handleClearAvailability = useCallback(() => {
    setAvailability('all');
  }, []);

  const handleResetAll = useCallback(() => {
    setQuery('');
    setCategory('All');
    setAvailability('all');
    setSortBy('relevance');
  }, []);

  const handleOpenOutlet = useCallback((outletId: string) => {
    router.push({ pathname: '/outlet/[outletId]', params: { outletId } });
  }, []);

  const handleSwitchToOutlets = useCallback(() => {
    setActiveTab('outlets');
    setSortBy('relevance');
  }, []);

  const handleRefresh = useCallback(() => {
    void refetchAll();
  }, [refetchAll]);

  const showOutletsData =
    activeTab === 'outlets' &&
    isBackendConfigured &&
    !isOffline &&
    !isOutletsLoading &&
    !outletsError;

  const listData: CombinedSearchRow[] =
    activeTab === 'products'
      ? productsResult.items.map((item) => ({ kind: 'product', data: item }))
      : showOutletsData
        ? outlets.map((item) => ({ kind: 'outlet', data: item }))
        : [];

  const renderItem = useCallback(
    ({ item, index }: ListRenderItemInfo<CombinedSearchRow>) => {
      const isLast = index === listData.length - 1;
      if (item.kind === 'product') {
        return (
          <SearchProductRow
            item={item.data}
            showBottomBorder={isLast}
            onPress={handleOpenOutlet}
          />
        );
      }
      return (
        <SearchOutletRow
          item={item.data}
          showBottomBorder={isLast}
          onPress={handleOpenOutlet}
        />
      );
    },
    [handleOpenOutlet, listData.length],
  );

  const isProductsPending =
    activeTab === 'products' &&
    productsResult.contractStatus === 'pending_contract';

  const listHeader = (
    <View style={styles.listHeader}>
      {isOffline ? (
        <LahmBanner
          tone="warning"
          title="You are offline"
          message="Reconnect to search live outlets and check delivery availability."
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
          message="You can continue searching while we try again."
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

      {!isProductsPending ? (
        <SearchFilterBar
          activeTab={activeTab}
          category={category}
          availability={availability}
          effectiveSortBy={effectiveSortBy}
          onOpenSheet={handleOpenSheet}
          onClearCategory={handleClearCategory}
          onClearAvailability={handleClearAvailability}
        />
      ) : null}
    </View>
  );

  const renderEmptyState = () => {
    if (activeTab === 'products') {
      return (
        <LahmEmptyState
          title="Global product search coming soon"
          description="Cross-outlet product search is awaiting its backend API contract. Switch to Outlets to browse nearby shops by Food, Meat, or Clothing."
          icon={
            <Ionicons
              name="search-outline"
              size={28}
              color={colors.onSurfaceVariant}
            />
          }
          actionLabel="Browse outlets"
          onActionPress={handleSwitchToOutlets}
        />
      );
    }

    if (isOutletsLoading) {
      return <SearchLoadingSkeleton />;
    }

    if (outletsError) {
      return (
        <LahmErrorState
          title="Unable to load search results"
          description={resolveErrorMessage(
            outletsError,
            'We could not reach the search service right now. Please try again.',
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
      );
    }

    if (!isBackendConfigured) {
      return (
        <LahmEmptyState
          title="Live outlets unavailable"
          description="Outlet listings are not connected yet. Connect the backend API to search live Food, Meat, and Clothing outlets."
          icon={
            <Ionicons
              name="storefront-outline"
              size={28}
              color={colors.onSurfaceVariant}
            />
          }
        />
      );
    }

    if (isOffline) {
      return (
        <LahmEmptyState
          title="No connection"
          description="Reconnect to the internet to search live outlets near your location."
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
      <LahmEmptyState
        title="No matching results"
        description="Try a different search term or reset your active filters."
        icon={
          <Ionicons
            name="search-outline"
            size={28}
            color={colors.onSurfaceVariant}
          />
        }
        actionLabel="Reset filters"
        onActionPress={handleResetAll}
      />
    );
  };

  return (
    <SafeAreaView
      edges={['top']}
      style={[styles.safe, { backgroundColor: colors.surface }]}
    >
      <SearchHeader
        query={query}
        activeTab={activeTab}
        resultCount={
          activeTab === 'products'
            ? 0
            : showOutletsData
              ? resultCount
              : 0
        }
        showResultCount={activeTab === 'outlets' && showOutletsData}
        selectedLocation={selectedLocation}
        onChangeQuery={setQuery}
        onClearQuery={handleClearQuery}
        onBackPress={handleBackPress}
        onLocationPress={handleLocationPress}
      />

      <SearchTabs activeTab={activeTab} onSelectTab={handleSelectTab} />

      <FlatList
        data={listData}
        keyExtractor={(item) => `${item.kind}:${item.data.id}`}
        renderItem={renderItem}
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

      <FilterSortSheet
        visible={sheetVisible}
        activeTab={activeTab}
        category={category}
        availability={availability}
        sortBy={effectiveSortBy}
        onDismiss={handleDismissSheet}
        onApply={handleApplyFilters}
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
    paddingTop: 14,
    flexGrow: 1,
  },
  listHeader: {
    gap: spacing.gutterCard,
    marginBottom: spacing.gutterMd,
  },
});
