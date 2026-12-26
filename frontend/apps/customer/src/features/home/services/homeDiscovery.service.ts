import {
  LahmApiError,
  createLahmApiClient,
  isApiConfigured,
  requestApiData,
} from '@lahm/api';
import {
  isLaunchCategoryName,
  type HomeCartCountResponse,
  type HomeCategoryItem,
  type HomeOutletSummary,
  type HomeProductSummary,
  type HomeSelectedLocation,
  type LaunchCategoryName,
  type PendingContractSection,
  type ServiceabilityCheckResult,
} from '../types/home.types';

const apiBaseUrl = process.env.EXPO_PUBLIC_API_URL;
let accessTokenProvider: (() => string | null) | null = null;

export function setHomeAccessTokenProvider(provider: (() => string | null) | null): void {
  accessTokenProvider = provider;
}

export function hasHomeAccessToken(): boolean {
  const token = accessTokenProvider?.();
  return typeof token === 'string' && token.trim().length > 0;
}

const homeApiClient = createLahmApiClient({
  baseUrl: apiBaseUrl,
  getAccessToken: () => accessTokenProvider?.() ?? null,
});

function assertArrayData<T>(data: unknown, resourceLabel: string): T[] {
  if (!Array.isArray(data)) {
    throw new LahmApiError({
      code: 'INVALID_RESPONSE',
      message: `Unexpected ${resourceLabel} response from the server.`,
    });
  }
  return data as T[];
}

function assertObjectData<T extends object>(data: unknown, resourceLabel: string): T {
  if (typeof data !== 'object' || data === null || Array.isArray(data)) {
    throw new LahmApiError({
      code: 'INVALID_RESPONSE',
      message: `Unexpected ${resourceLabel} response from the server.`,
    });
  }
  return data as T;
}

export const LAUNCH_CATEGORY_ENTRIES: readonly HomeCategoryItem[] = [
  { id: 'food', name: 'Food', imageUrl: null },
  { id: 'meat', name: 'Meat', imageUrl: null },
  { id: 'clothing', name: 'Clothing', imageUrl: null },
];

export function isHomeBackendConfigured(): boolean {
  return isApiConfigured(apiBaseUrl);
}

/**
 * Documented endpoint: GET /api/v1/service-areas/check
 */
export async function checkDeliveryServiceability(
  location: HomeSelectedLocation,
): Promise<ServiceabilityCheckResult> {
  const envelope = await requestApiData<unknown>(homeApiClient, {
    method: 'GET',
    url: '/api/v1/service-areas/check',
    params: {
      lat: location.latitude,
      lng: location.longitude,
      postalCode: location.postalCode,
    },
  });
  const payload = assertObjectData<ServiceabilityCheckResult>(envelope.data, 'serviceability');
  if (typeof payload.serviceable !== 'boolean') {
    throw new LahmApiError({
      code: 'INVALID_RESPONSE',
      message: 'Unexpected serviceability response from the server.',
    });
  }
  return payload;
}

/**
 * Documented endpoint: GET /api/v1/catalog/categories
 * Filters defensively to confirmed launch categories (Food, Meat, Clothing — no Grocery).
 */
export async function fetchLaunchCategories(): Promise<HomeCategoryItem[]> {
  const envelope = await requestApiData<unknown>(homeApiClient, {
    method: 'GET',
    url: '/api/v1/catalog/categories',
  });
  const items = assertArrayData<HomeCategoryItem>(envelope.data, 'categories');
  return items.filter(
    (item) => typeof item?.name === 'string' && isLaunchCategoryName(item.name),
  );
}

/**
 * Documented endpoint: GET /api/v1/outlets/nearby
 */
export async function fetchNearbyOutlets(
  location: HomeSelectedLocation | null,
  category?: LaunchCategoryName,
): Promise<HomeOutletSummary[]> {
  const params: Record<string, string | number> = {};
  if (location) {
    if (location.latitude !== undefined) {
      params.lat = location.latitude;
    }
    if (location.longitude !== undefined) {
      params.lng = location.longitude;
    }
    if (location.postalCode !== undefined) {
      params.postalCode = location.postalCode;
    }
  }
  if (category) {
    params.category = category;
  }

  const envelope = await requestApiData<unknown>(homeApiClient, {
    method: 'GET',
    url: '/api/v1/outlets/nearby',
    params: Object.keys(params).length > 0 ? params : undefined,
  });
  return assertArrayData<HomeOutletSummary>(envelope.data, 'nearby outlets');
}

/**
 * Documented endpoint: GET /api/v1/customer/cart
 */
export async function fetchAuthenticatedCartCount(): Promise<HomeCartCountResponse> {
  if (!hasHomeAccessToken()) {
    throw new LahmApiError({
      code: 'UNAUTHORIZED',
      message: 'Sign in required to load your cart count.',
      status: 401,
    });
  }
  const envelope = await requestApiData<unknown>(homeApiClient, {
    method: 'GET',
    url: '/api/v1/customer/cart',
  });
  const payload = assertObjectData<HomeCartCountResponse>(envelope.data, 'cart');
  if (typeof payload.distinctItemCount !== 'number' || !Number.isFinite(payload.distinctItemCount)) {
    throw new LahmApiError({
      code: 'INVALID_RESPONSE',
      message: 'Unexpected cart response from the server.',
    });
  }
  return {
    distinctItemCount: Math.max(0, Math.floor(payload.distinctItemCount)),
  };
}

/**
 * No backend contract is documented yet for Popular, Discover, or Featured merchants.
 * Do not invent endpoints or mock production data; expose typed pending-contract slots.
 */
export const PENDING_POPULAR_SECTION: PendingContractSection<HomeProductSummary> = {
  contractStatus: 'pending_contract',
  items: [],
};

export const PENDING_FEATURED_MERCHANTS_SECTION: PendingContractSection<HomeOutletSummary> = {
  contractStatus: 'pending_contract',
  items: [],
};

export const PENDING_DISCOVER_SECTION: PendingContractSection<HomeProductSummary> = {
  contractStatus: 'pending_contract',
  items: [],
};
