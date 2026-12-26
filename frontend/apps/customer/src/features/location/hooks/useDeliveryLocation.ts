import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useCustomerHomeStore } from '../../home/stores/useCustomerHomeStore';
import {
  checkLocationServiceability,
  fetchSavedAddresses,
  hasLocationAccessToken,
  isLocationBackendConfigured,
  searchLocations,
} from '../services/location.service';
import {
  formatCoordinates,
  formatSavedAddressLine,
  type ConfirmLocationOutcome,
  type DraftDeliveryLocation,
  type LocationSearchResult,
  type SavedDeliveryAddress,
} from '../types/location.types';

export const locationQueryKeys = {
  savedAddresses: ['customer', 'addresses'] as const,
};

const SEARCH_DEBOUNCE_MS = 300;

export function useDeliveryLocation(onConfirmedReturn: () => void) {
  const queryClient = useQueryClient();
  const selectedLocation = useCustomerHomeStore((state) => state.selectedLocation);
  const setSelectedLocation = useCustomerHomeStore((state) => state.setSelectedLocation);
  const isAuthenticated = useCustomerHomeStore((state) => state.isAuthenticated);
  const isOffline = useCustomerHomeStore((state) => state.isOffline);

  const isBackendConfigured = isLocationBackendConfigured();
  const canFetchSavedAddresses =
    isBackendConfigured && isAuthenticated && hasLocationAccessToken() && !isOffline;

  const [draftLocation, setDraftLocation] = useState<DraftDeliveryLocation | null>(() => {
    if (!selectedLocation) {
      return null;
    }
    const fallbackAddressLine =
      selectedLocation.latitude !== undefined && selectedLocation.longitude !== undefined
        ? `Coordinates: ${formatCoordinates({
            latitude: selectedLocation.latitude,
            longitude: selectedLocation.longitude,
          })}`
        : 'Saved selection from your current session';

    return {
      id: selectedLocation.id,
      title: selectedLocation.label,
      addressLine: selectedLocation.addressLine ?? fallbackAddressLine,
      postalCode: selectedLocation.postalCode,
      latitude: selectedLocation.latitude,
      longitude: selectedLocation.longitude,
      source: 'existing',
    };
  });

  const [searchQuery, setSearchQuery] = useState('');
  const [searchResult, setSearchResult] = useState<LocationSearchResult | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [isConfirming, setIsConfirming] = useState(false);
  const [confirmOutcome, setConfirmOutcome] = useState<ConfirmLocationOutcome>({
    kind: 'idle',
  });
  const confirmInFlightRef = useRef(false);
  const searchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const searchSeqRef = useRef(0);
  const isMountedRef = useRef(true);

  const savedAddressesQuery = useQuery({
    queryKey: locationQueryKeys.savedAddresses,
    queryFn: fetchSavedAddresses,
    enabled: canFetchSavedAddresses,
  });

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      searchSeqRef.current += 1;
      if (searchTimerRef.current) {
        clearTimeout(searchTimerRef.current);
      }
    };
  }, []);

  const handleSearchQueryChange = useCallback((nextQuery: string) => {
    setSearchQuery(nextQuery);
    searchSeqRef.current += 1;
    const requestId = searchSeqRef.current;

    if (searchTimerRef.current) {
      clearTimeout(searchTimerRef.current);
    }

    const trimmed = nextQuery.trim();
    if (!trimmed) {
      setSearchResult(null);
      setIsSearching(false);
      return;
    }

    setIsSearching(true);
    searchTimerRef.current = setTimeout(() => {
      void searchLocations(trimmed)
        .then((result) => {
          if (isMountedRef.current && searchSeqRef.current === requestId) {
            setSearchResult(result);
          }
        })
        .catch(() => {
          if (isMountedRef.current && searchSeqRef.current === requestId) {
            setSearchResult({ status: 'error', results: [] });
          }
        })
        .finally(() => {
          if (isMountedRef.current && searchSeqRef.current === requestId) {
            setIsSearching(false);
          }
        });
    }, SEARCH_DEBOUNCE_MS);
  }, []);

  const clearSearch = useCallback(() => {
    searchSeqRef.current += 1;
    if (searchTimerRef.current) {
      clearTimeout(searchTimerRef.current);
    }
    setSearchQuery('');
    setSearchResult(null);
    setIsSearching(false);
  }, []);

  const selectDraft = useCallback((next: DraftDeliveryLocation) => {
    setDraftLocation(next);
    setConfirmOutcome({ kind: 'idle' });
  }, []);

  const selectSavedAddress = useCallback((address: SavedDeliveryAddress) => {
    setDraftLocation({
      id: address.id,
      title: `${address.label} · ${address.locality}`,
      addressLine: formatSavedAddressLine(address),
      postalCode: address.postalCode,
      latitude: address.latitude ?? undefined,
      longitude: address.longitude ?? undefined,
      source: 'saved',
    });
    setConfirmOutcome({ kind: 'idle' });
  }, []);

  const commitLocationToHome = useCallback(
    async (draft: DraftDeliveryLocation) => {
      setSelectedLocation({
        id: draft.id,
        label: draft.title,
        addressLine: draft.addressLine,
        postalCode: draft.postalCode,
        latitude: draft.latitude,
        longitude: draft.longitude,
      });

      await Promise.allSettled([
        queryClient.invalidateQueries({ queryKey: ['home', 'serviceability'] }),
        queryClient.invalidateQueries({ queryKey: ['home', 'nearby-outlets'] }),
      ]);
    },
    [queryClient, setSelectedLocation],
  );

  const confirmDraftLocation = useCallback(async () => {
    if (!draftLocation || confirmInFlightRef.current) {
      return;
    }

    if (isOffline) {
      setConfirmOutcome({
        kind: 'error',
        message: 'You are offline. Reconnect to check delivery availability for this address.',
      });
      return;
    }

    confirmInFlightRef.current = true;
    setIsConfirming(true);
    setConfirmOutcome({ kind: 'idle' });

    try {
      if (!isBackendConfigured) {
        await commitLocationToHome(draftLocation);
        setConfirmOutcome({
          kind: 'unverified_saved',
          message:
            'Location saved on this device. Availability could not be verified yet because the live backend is not configured.',
        });
        return;
      }

      const result = await checkLocationServiceability(draftLocation);
      if (result.serviceable) {
        await commitLocationToHome(draftLocation);
        setConfirmOutcome({
          kind: 'confirmed',
          message: 'Delivery location confirmed. Showing eligible outlets for this area.',
        });
        onConfirmedReturn();
        return;
      }

      setConfirmOutcome({
        kind: 'unserviceable',
        message:
          result.message ??
          'Lahm currently delivers in selected Chennai neighbourhoods. You can still browse merchants, or choose another area.',
      });
    } catch (error) {
      setConfirmOutcome({
        kind: 'error',
        message:
          error instanceof Error
            ? error.message
            : 'Unable to check delivery availability right now. Please try again.',
      });
    } finally {
      confirmInFlightRef.current = false;
      setIsConfirming(false);
    }
  }, [commitLocationToHome, draftLocation, isBackendConfigured, isOffline, onConfirmedReturn]);

  const continueBrowsingWithDraft = useCallback(async () => {
    if (!draftLocation || confirmOutcome.kind === 'unverified_saved') {
      onConfirmedReturn();
      return;
    }
    await commitLocationToHome(draftLocation);
    onConfirmedReturn();
  }, [commitLocationToHome, confirmOutcome.kind, draftLocation, onConfirmedReturn]);

  return {
    isAuthenticated,
    isOffline,
    isBackendConfigured,
    canFetchSavedAddresses,
    draftLocation,
    selectedLocationId: selectedLocation?.id ?? null,
    searchQuery,
    searchResult,
    isSearching,
    isConfirming,
    confirmOutcome,
    savedAddresses: savedAddressesQuery.data ?? [],
    isLoadingSavedAddresses: canFetchSavedAddresses && savedAddressesQuery.isLoading,
    savedAddressesError:
      canFetchSavedAddresses && savedAddressesQuery.isError ? savedAddressesQuery.error : null,
    refetchSavedAddresses: () => {
      void savedAddressesQuery.refetch();
    },
    handleSearchQueryChange,
    clearSearch,
    selectDraft,
    selectSavedAddress,
    confirmDraftLocation,
    continueBrowsingWithDraft,
  };
}
