import { useQuery } from '@tanstack/react-query';
import { useCallback, useMemo } from 'react';
import {
  LAUNCH_CATEGORY_ENTRIES,
  PENDING_DISCOVER_SECTION,
  PENDING_FEATURED_MERCHANTS_SECTION,
  PENDING_POPULAR_SECTION,
  checkDeliveryServiceability,
  fetchAuthenticatedCartCount,
  fetchLaunchCategories,
  fetchNearbyOutlets,
  hasHomeAccessToken,
  isHomeBackendConfigured,
} from '../services/homeDiscovery.service';
import { useCustomerHomeStore } from '../stores/useCustomerHomeStore';

export const homeQueryKeys = {
  serviceability: (locationKey: string) => ['home', 'serviceability', locationKey] as const,
  categories: ['home', 'categories'] as const,
  nearbyOutlets: (locationKey: string) => ['home', 'nearby-outlets', locationKey] as const,
  cartCount: ['customer', 'cart', 'count'] as const,
};

export function useHomeDiscovery() {
  const selectedLocation = useCustomerHomeStore((state) => state.selectedLocation);
  const guestDistinctCartCount = useCustomerHomeStore((state) => state.guestDistinctCartCount);
  const isAuthenticated = useCustomerHomeStore((state) => state.isAuthenticated);
  const isOffline = useCustomerHomeStore((state) => state.isOffline);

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

  const categoriesQuery = useQuery({
    queryKey: homeQueryKeys.categories,
    queryFn: fetchLaunchCategories,
    enabled: isBackendConfigured && !isOffline,
  });

  const nearbyOutletsQuery = useQuery({
    queryKey: homeQueryKeys.nearbyOutlets(locationKey),
    queryFn: () => fetchNearbyOutlets(selectedLocation),
    enabled: isBackendConfigured && !isOffline,
  });

  const cartCountQuery = useQuery({
    queryKey: homeQueryKeys.cartCount,
    queryFn: fetchAuthenticatedCartCount,
    enabled: canFetchAuthenticatedCart,
  });

  const isCategoriesLoading = isBackendConfigured && !isOffline && categoriesQuery.isLoading;
  const isNearbyOutletsLoading =
    isBackendConfigured && !isOffline && nearbyOutletsQuery.isLoading;

  const isRefreshing =
    categoriesQuery.isRefetching ||
    nearbyOutletsQuery.isRefetching ||
    serviceabilityQuery.isRefetching ||
    cartCountQuery.isRefetching;

  const serviceabilityError =
    isBackendConfigured && !isOffline && serviceabilityQuery.isError
      ? serviceabilityQuery.error
      : null;

  const discoveryError =
    isBackendConfigured && !isOffline && nearbyOutletsQuery.isError
      ? nearbyOutletsQuery.error
      : null;

  const categoriesError =
    isBackendConfigured && !isOffline && categoriesQuery.isError
      ? categoriesQuery.error
      : null;

  const cartCountError =
    canFetchAuthenticatedCart && cartCountQuery.isError ? cartCountQuery.error : null;

  const categories = useMemo(() => {
    if (categoriesQuery.data && categoriesQuery.data.length > 0) {
      return categoriesQuery.data;
    }
    return LAUNCH_CATEGORY_ENTRIES;
  }, [categoriesQuery.data]);

  const nearbyOutlets = nearbyOutletsQuery.data ?? [];

  const cartDistinctCount = isAuthenticated
    ? (cartCountQuery.data?.distinctItemCount ?? 0)
    : guestDistinctCartCount;

  const serviceable =
    selectedLocation === null ? null : (serviceabilityQuery.data?.serviceable ?? null);

  const refetchAll = useCallback(async () => {
    if (!isBackendConfigured || isOffline) {
      return;
    }
    const tasks: Promise<unknown>[] = [
      categoriesQuery.refetch(),
      nearbyOutletsQuery.refetch(),
    ];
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
    categoriesQuery,
    isBackendConfigured,
    isOffline,
    nearbyOutletsQuery,
    selectedLocation,
    serviceabilityQuery,
  ]);

  return {
    isBackendConfigured,
    isOffline,
    selectedLocation,
    serviceable,
    categories,
    nearbyOutlets,
    popularSection: PENDING_POPULAR_SECTION,
    featuredMerchantsSection: PENDING_FEATURED_MERCHANTS_SECTION,
    discoverSection: PENDING_DISCOVER_SECTION,
    cartDistinctCount,
    isCategoriesLoading,
    isNearbyOutletsLoading,
    isRefreshing,
    categoriesError,
    serviceabilityError,
    discoveryError,
    cartCountError,
    refetchAll,
  };
}
