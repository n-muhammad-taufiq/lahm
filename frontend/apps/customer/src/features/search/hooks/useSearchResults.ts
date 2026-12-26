import { useQuery } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { homeQueryKeys } from '../../home/hooks/useHomeDiscovery';
import { checkDeliveryServiceability } from '../../home/services/homeDiscovery.service';
import { useCustomerHomeStore } from '../../home/stores/useCustomerHomeStore';
import {
  PENDING_PRODUCTS_SEARCH_RESULT,
  fetchSearchOutlets,
  isSearchBackendConfigured,
} from '../services/search.service';
import type {
  SearchAvailabilityFilter,
  SearchCategoryFilter,
  SearchOutletRecord,
  SearchResultTab,
  SearchSortOption,
} from '../types';

const SEARCH_DEBOUNCE_MS = 300;
const SEARCH_OUTLETS_STALE_MS = 2 * 60_000;

export const searchQueryKeys = {
  outlets: (locationKey: string, category: SearchCategoryFilter) =>
    ['search', 'outlets', locationKey, category] as const,
};

export type UseSearchResultsOptions = {
  query: string;
  activeTab: SearchResultTab;
  category: SearchCategoryFilter;
  availability: SearchAvailabilityFilter;
  sortBy: SearchSortOption;
};

export function useSearchResults({
  query,
  activeTab,
  category,
  availability,
  sortBy,
}: UseSearchResultsOptions) {
  const selectedLocation = useCustomerHomeStore((state) => state.selectedLocation);
  const isOffline = useCustomerHomeStore((state) => state.isOffline);

  const [debouncedQuery, setDebouncedQuery] = useState(query);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length === 0) {
      const immediateTimer = setTimeout(() => {
        setDebouncedQuery('');
      }, 0);
      return () => clearTimeout(immediateTimer);
    }

    const timer = setTimeout(() => {
      setDebouncedQuery(trimmed);
    }, SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [query]);

  const isBackendConfigured = isSearchBackendConfigured();
  const apiCategory = category === 'All' ? undefined : category;

  const locationKey = selectedLocation
    ? `${selectedLocation.id ?? ''}:${selectedLocation.latitude ?? ''}:${selectedLocation.longitude ?? ''}:${selectedLocation.postalCode ?? ''}`
    : 'none';

  const serviceabilityQuery = useQuery({
    queryKey: homeQueryKeys.serviceability(locationKey),
    queryFn: () => {
      if (!selectedLocation) {
        return Promise.reject(new Error('No location selected'));
      }
      return checkDeliveryServiceability(selectedLocation);
    },
    enabled: isBackendConfigured && selectedLocation !== null && !isOffline,
  });

  const outletsQuery = useQuery({
    queryKey: searchQueryKeys.outlets(locationKey, category),
    queryFn: () => fetchSearchOutlets(selectedLocation, apiCategory),
    enabled: isBackendConfigured && !isOffline && activeTab === 'outlets',
    staleTime: SEARCH_OUTLETS_STALE_MS,
  });

  const outlets = useMemo<SearchOutletRecord[]>(() => {
    const items = outletsQuery.data ?? [];
    const normalizedQuery =
      query.trim().length === 0 ? '' : debouncedQuery.trim().toLowerCase();

    return items.filter((outlet) => {
      if (category !== 'All' && outlet.category !== category) {
        return false;
      }
      if (
        availability === 'available' &&
        !(outlet.isOpen && outlet.orderingEnabled)
      ) {
        return false;
      }
      if (normalizedQuery.length === 0) {
        return true;
      }
      const haystack = [
        outlet.name,
        outlet.locality,
        outlet.category,
        outlet.description ?? '',
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(normalizedQuery);
    });
  }, [availability, category, debouncedQuery, outletsQuery.data, query]);

  const effectiveSortBy: SearchSortOption =
    activeTab === 'products' ? sortBy : 'relevance';

  const serviceable =
    selectedLocation === null ? null : (serviceabilityQuery.data?.serviceable ?? null);

  const serviceabilityError =
    isBackendConfigured && selectedLocation !== null && !isOffline && serviceabilityQuery.isError
      ? serviceabilityQuery.error
      : null;

  const outletsError =
    isBackendConfigured && !isOffline && activeTab === 'outlets' && outletsQuery.isError
      ? outletsQuery.error
      : null;

  const isOutletsLoading =
    isBackendConfigured && !isOffline && activeTab === 'outlets' && outletsQuery.isLoading;

  const isRefreshing =
    serviceabilityQuery.isRefetching ||
    (activeTab === 'outlets' && outletsQuery.isRefetching);

  const resultCount =
    activeTab === 'products'
      ? PENDING_PRODUCTS_SEARCH_RESULT.items.length
      : outlets.length;

  const refetchAll = useCallback(async () => {
    if (!isBackendConfigured || isOffline) {
      return;
    }
    const tasks: Promise<unknown>[] = [];
    if (activeTab === 'outlets') {
      tasks.push(outletsQuery.refetch());
    }
    if (selectedLocation !== null) {
      tasks.push(serviceabilityQuery.refetch());
    }
    if (tasks.length > 0) {
      await Promise.allSettled(tasks);
    }
  }, [
    activeTab,
    isBackendConfigured,
    isOffline,
    outletsQuery,
    selectedLocation,
    serviceabilityQuery,
  ]);

  return {
    isBackendConfigured,
    isOffline,
    selectedLocation,
    serviceable,
    serviceabilityError,
    productsResult: PENDING_PRODUCTS_SEARCH_RESULT,
    outlets,
    outletsError,
    effectiveSortBy,
    resultCount,
    isOutletsLoading,
    isRefreshing,
    refetchAll,
  };
}
