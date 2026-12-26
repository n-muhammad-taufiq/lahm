import {
  LahmApiError,
  createLahmApiClient,
  isApiConfigured,
  requestApiData,
} from '@lahm/api';
import type {
  AddressCategory,
  DraftDeliveryLocation,
  LocationSearchResult,
  SavedDeliveryAddress,
  ServiceabilityResponse,
} from '../types/location.types';

const apiBaseUrl = process.env.EXPO_PUBLIC_API_URL;
let accessTokenProvider: (() => string | null) | null = null;

export function setLocationAccessTokenProvider(
  provider: (() => string | null) | null,
): void {
  accessTokenProvider = provider;
}

export function hasLocationAccessToken(): boolean {
  const token = accessTokenProvider?.();
  return typeof token === 'string' && token.trim().length > 0;
}

export function isLocationBackendConfigured(): boolean {
  return isApiConfigured(apiBaseUrl);
}

const locationApiClient = createLahmApiClient({
  baseUrl: apiBaseUrl,
  getAccessToken: () => accessTokenProvider?.() ?? null,
});

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readOptionalString(record: Record<string, unknown>, key: string): string | undefined {
  const value = record[key];
  return typeof value === 'string' ? value : undefined;
}

function readOptionalNumber(record: Record<string, unknown>, key: string): number | undefined {
  const value = record[key];
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value;
  }
  if (typeof value === 'string' && value.trim().length > 0) {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) {
      return parsed;
    }
  }
  return undefined;
}

function parseAddressCategory(value: unknown): AddressCategory {
  if (value === 'Home' || value === 'Office' || value === 'Other') {
    return value;
  }
  return 'Other';
}

function parseServiceability(raw: unknown): ServiceabilityResponse {
  if (!isRecord(raw) || typeof raw.serviceable !== 'boolean') {
    throw new LahmApiError({
      code: 'INVALID_RESPONSE',
      message: 'Unexpected serviceability response from the server.',
    });
  }

  return {
    serviceable: raw.serviceable,
    serviceAreaId: readOptionalString(raw, 'serviceAreaId'),
    serviceAreaName: readOptionalString(raw, 'serviceAreaName'),
    message: readOptionalString(raw, 'message'),
  };
}

function parseSavedAddress(raw: unknown): SavedDeliveryAddress | null {
  if (!isRecord(raw)) {
    return null;
  }
  const id = readOptionalString(raw, 'id');
  const addressLine1 = readOptionalString(raw, 'addressLine1');
  const locality = readOptionalString(raw, 'locality');
  const city = readOptionalString(raw, 'city');
  const postalCode = readOptionalString(raw, 'postalCode');

  if (!id || !addressLine1 || !locality || !city || !postalCode) {
    return null;
  }

  return {
    id,
    label: parseAddressCategory(raw.label),
    recipientName: readOptionalString(raw, 'recipientName') ?? '',
    addressLine1,
    addressLine2: readOptionalString(raw, 'addressLine2') ?? null,
    landmark: readOptionalString(raw, 'landmark') ?? null,
    locality,
    city,
    state: readOptionalString(raw, 'state') ?? '',
    postalCode,
    latitude: readOptionalNumber(raw, 'latitude') ?? null,
    longitude: readOptionalNumber(raw, 'longitude') ?? null,
    isDefault: typeof raw.isDefault === 'boolean' ? raw.isDefault : false,
  };
}

/**
 * Documented public/guest endpoint: GET /api/v1/service-areas/check
 */
export async function checkLocationServiceability(
  location: DraftDeliveryLocation,
): Promise<ServiceabilityResponse> {
  const envelope = await requestApiData<unknown>(locationApiClient, {
    method: 'GET',
    url: '/api/v1/service-areas/check',
    params: {
      lat: location.latitude,
      lng: location.longitude,
      postalCode: location.postalCode,
    },
  });

  return parseServiceability(envelope.data);
}

/**
 * Documented authenticated endpoint: GET /api/v1/customer/addresses
 * Must never be called for guests.
 */
export async function fetchSavedAddresses(): Promise<SavedDeliveryAddress[]> {
  if (!hasLocationAccessToken()) {
    throw new LahmApiError({
      code: 'UNAUTHORIZED',
      message: 'Sign in required to load saved addresses.',
      status: 401,
    });
  }

  const envelope = await requestApiData<unknown>(locationApiClient, {
    method: 'GET',
    url: '/api/v1/customer/addresses',
  });

  if (!Array.isArray(envelope.data)) {
    throw new LahmApiError({
      code: 'INVALID_RESPONSE',
      message: 'Unexpected saved addresses response from the server.',
    });
  }

  const parsed: SavedDeliveryAddress[] = [];
  for (const item of envelope.data) {
    const address = parseSavedAddress(item);
    if (address) {
      parsed.push(address);
    }
  }
  return parsed;
}

/**
 * Provider-neutral geocoding/address search adapter.
 * Maps/geocoding vendor is TBD in API Design §8 — never invent an endpoint or fake suggestions.
 */
export async function searchLocations(_query: string): Promise<LocationSearchResult> {
  return {
    status: 'provider_unconfigured',
    results: [],
  };
}
