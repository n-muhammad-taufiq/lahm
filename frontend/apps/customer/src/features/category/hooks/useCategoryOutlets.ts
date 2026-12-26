import { useQuery } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { homeQueryKeys } from '../../home/hooks/useHomeDiscovery';
import {
  checkDeliveryServiceability,
  fetchAuthenticatedCartCount,
  fetchNearbyOutlets,
  hasHomeAccessToken,
  isHomeBackendConfigured,
} from '../../home/services/homeDiscovery.service';
import { useCustomerHomeStore } from '../../home/stores/useCustomerHomeStore';
import { isLaunchCategoryName } from '../../home/types/home.types';
import type { CategoryOutletItem, LaunchCategoryName } from '../types/category.types';

const CATEGORY_OUTLETS_STALE_MS = 2 * 60_000;
const SEARCH_DEBOUNCE_MS = 180;

export const categoryQueryKeys = {
  outlets: (category: LaunchCategoryName, locationKey: string) =>
    ['category', 'outlets', category, locationKey] as const,
};

export type UseCategoryOutletsOptions = {
  activeCategory: LaunchCategoryName;
  query: string;
  openOnly: boolean;
};

export function useCategoryOutlets({
  activeCategory,
  query,
  openOnly,
}: UseCategoryOutletsOptions) {
  const selectedLocation = useCustomerHomeStore((state) => state.selectedLocation);
  const guestDistinctCartCount = useCustomerHomeStore((state) => state.guestDistinctCartCount);
  const isAuthenticated = useCustomerHomeStore((state) => state.isAuthenticated);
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

  const isBackendConfigured = isHomeBackendConfigured();
  const canFetchAuthenticatedCart =
    isBackendConfigured && isAuthenticated && hasHomeAccessToken() && !isOffline;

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
    queryKey: categoryQueryKeys.outlets(activeCategory, locationKey),
    queryFn: () => fetchNearbyOutlets(selectedLocation, activeCategory),
    enabled: isBackendConfigured && !isOffline,
    staleTime: CATEGORY_OUTLETS_STALE_MS,
  });

  const cartCountQuery = useQuery({
    queryKey: homeQueryKeys.cartCount,
    queryFn: fetchAuthenticatedCartCount,
    enabled: canFetchAuthenticatedCart,
  });

  const rawOutlets = useMemo<CategoryOutletItem[]>(() => {
    const items = outletsQuery.data ?? [];
    return items.filter(
      (item): item is CategoryOutletItem =>
        typeof item?.id === 'string' &&
        item.id.trim().length > 0 &&
        typeof item?.category === 'string' &&
        isLaunchCategoryName(item.category) &&
        item.category === activeCategory,
    );
  }, [activeCategory, outletsQuery.data]);

  const outlets = useMemo<CategoryOutletItem[]>(() => {
    const normalizedQuery =
      query.trim().length === 0 ? '' : debouncedQuery.trim().toLowerCase();
    return rawOutlets.filter((outlet) => {
      if (openOnly && !(outlet.isOpen && outlet.orderingEnabled)) {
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
  }, [debouncedQuery, openOnly, query, rawOutlets]);

  const isLoading = isBackendConfigured && !isOffline && outletsQuery.isLoading;

  const isRefreshing =
    outletsQuery.isRefetching ||
    serviceabilityQuery.isRefetching ||
    cartCountQuery.isRefetching;

  const error =
    isBackendConfigured && !isOffline && outletsQuery.isError ? outletsQuery.error : null;

  const serviceabilityError =
    isBackendConfigured && !isOffline && serviceabilityQuery.isError
      ? serviceabilityQuery.error
      : null;

  const cartCountError =
    canFetchAuthenticatedCart && cartCountQuery.isError ? cartCountQuery.error : null;

  const serviceable =
    selectedLocation === null ? null : (serviceabilityQuery.data?.serviceable ?? null);

  const cartDistinctCount = isAuthenticated
    ? (cartCountQuery.data?.distinctItemCount ?? 0)
    : guestDistinctCartCount;

  const refetchAll = useCallback(async () => {
    if (!isBackendConfigured || isOffline) {
      return;
    }
    const tasks: Promise<unknown>[] = [outletsQuery.refetch()];
    if (selectedLocation !== null) {
      tasks.push(serviceabilityQuery.refetch());
    }
    if (canFetchAuthenticatedCart) {
      tasks.push(cartCountQuery.refetch());
    }
    await Promise.allSettled(tasks);
  }, [
    canFetchAuthenticatedCart,
    cartCountQuery,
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
    outlets,
    totalFilteredCount: outlets.length,
    totalLoadedCount: rawOutlets.length,
    cartDistinctCount,
    isLoading,
    isRefreshing,
    error,
    serviceabilityError,
    cartCountError,
    refetchAll,
  };
}
