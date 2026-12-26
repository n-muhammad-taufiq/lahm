export type AddressCategory = 'Home' | 'Office' | 'Other';

export type LocationCoordinates = {
  latitude: number;
  longitude: number;
};

export type SavedDeliveryAddress = {
  id: string;
  label: AddressCategory;
  recipientName: string;
  addressLine1: string;
  addressLine2?: string | null;
  landmark?: string | null;
  locality: string;
  city: string;
  state: string;
  postalCode: string;
  latitude?: number | null;
  longitude?: number | null;
  isDefault?: boolean;
};

export type DraftDeliveryLocation = {
  id?: string;
  title: string;
  addressLine: string;
  postalCode?: string;
  latitude?: number;
  longitude?: number;
  source: 'gps' | 'saved' | 'search' | 'existing';
};

export type LocationSearchSuggestion = {
  id: string;
  title: string;
  addressLine: string;
  postalCode?: string;
  latitude?: number;
  longitude?: number;
};

export type LocationSearchResult =
  | { status: 'provider_unconfigured'; results: readonly LocationSearchSuggestion[] }
  | { status: 'error'; results: readonly LocationSearchSuggestion[] }
  | { status: 'ok'; results: readonly LocationSearchSuggestion[] };

export type ServiceabilityResponse = {
  serviceable: boolean;
  serviceAreaId?: string;
  serviceAreaName?: string;
  message?: string;
};

export type ConfirmLocationOutcome =
  | { kind: 'idle' }
  | { kind: 'confirmed'; message: string }
  | { kind: 'unserviceable'; message: string }
  | { kind: 'unverified_saved'; message: string }
  | { kind: 'error'; message: string };

/** Formats numeric coordinates consistently to 5 decimals for display (non-authoritative). */
export function formatCoordinates(coords: LocationCoordinates): string {
  return `${coords.latitude.toFixed(5)}, ${coords.longitude.toFixed(5)}`;
}

/** Builds a clean single-line display string from a saved address record. */
export function formatSavedAddressLine(address: SavedDeliveryAddress): string {
  const parts = [
    address.addressLine1,
    address.addressLine2 ?? undefined,
    address.locality,
    `${address.city} ${address.postalCode}`.trim(),
  ].filter((part): part is string => typeof part === 'string' && part.trim().length > 0);
  return parts.join(', ');
}
