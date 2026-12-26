import {
  LahmApiError,
  createLahmApiClient,
  isApiConfigured,
  requestApiData,
} from '@lahm/api';
import {
  isLaunchCategoryName,
  type LaunchCategoryName,
} from '../../home/types/home.types';
import {
  parseNullableNumeric,
  parseNumeric,
  type OutletDetail,
  type ServerCart,
  type ServerCartItem,
  type StorefrontProduct,
} from '../types/storefront.types';

const apiBaseUrl = process.env.EXPO_PUBLIC_API_URL;
let accessTokenProvider: (() => string | null) | null = null;

export function setStorefrontAccessTokenProvider(
  provider: (() => string | null) | null,
): void {
  accessTokenProvider = provider;
}

export function hasStorefrontAccessToken(): boolean {
  const token = accessTokenProvider?.();
  return typeof token === 'string' && token.trim().length > 0;
}

export function isStorefrontBackendConfigured(): boolean {
  return isApiConfigured(apiBaseUrl);
}

const storefrontApiClient = createLahmApiClient({
  baseUrl: apiBaseUrl,
  getAccessToken: () => accessTokenProvider?.() ?? null,
});

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readString(
  record: Record<string, unknown>,
  key: string,
): string | undefined {
  const value = record[key];
  return typeof value === 'string' ? value : undefined;
}

function readNullableString(
  record: Record<string, unknown>,
  key: string,
): string | null {
  const value = record[key];
  return typeof value === 'string' ? value : null;
}

function readStringOrNumber(
  record: Record<string, unknown>,
  key: string,
): string | number | null {
  const value = record[key];
  if (typeof value === 'string' || (typeof value === 'number' && Number.isFinite(value))) {
    return value;
  }
  return null;
}

function readBoolean(
  record: Record<string, unknown>,
  key: string,
  fallback: boolean,
): boolean {
  const value = record[key];
  return typeof value === 'boolean' ? value : fallback;
}

function parseCategory(value: unknown): LaunchCategoryName {
  if (typeof value === 'string' && isLaunchCategoryName(value)) {
    return value;
  }
  return 'Food';
}

function parseOutletDetail(raw: unknown): OutletDetail {
  if (!isRecord(raw)) {
    throw new LahmApiError({
      code: 'INVALID_RESPONSE',
      message: 'Unexpected outlet detail response from the server.',
    });
  }

  const id = readString(raw, 'id');
  const name = readString(raw, 'name');
  if (!id || !name) {
    throw new LahmApiError({
      code: 'INVALID_RESPONSE',
      message: 'Incomplete outlet details returned by the server.',
    });
  }

  return {
    id,
    name,
    locality: readString(raw, 'locality') ?? '',
    category: parseCategory(raw.category),
    tagline: readNullableString(raw, 'tagline'),
    deliveryWindow: readNullableString(raw, 'deliveryWindow'),
    imageUrl: readNullableString(raw, 'imageUrl'),
    isOpen: readBoolean(raw, 'isOpen', false),
    orderingEnabled: readBoolean(raw, 'orderingEnabled', false),
    statusMessage: readNullableString(raw, 'statusMessage'),
  };
}

function parseProduct(raw: unknown): StorefrontProduct | null {
  if (!isRecord(raw)) {
    return null;
  }

  const id = readString(raw, 'id');
  const name = readString(raw, 'name');
  const rawPrice = readStringOrNumber(raw, 'price');
  if (!id || !name || rawPrice === null) {
    return null;
  }

  const productId = readString(raw, 'productId') ?? id;
  const defaultVariantId = readString(raw, 'defaultVariantId') ?? id;

  return {
    id,
    productId,
    defaultVariantId,
    name,
    description: readNullableString(raw, 'description'),
    section: readNullableString(raw, 'section'),
    price: rawPrice,
    imageUrl: readNullableString(raw, 'imageUrl'),
    isAvailable: readBoolean(raw, 'isAvailable', false),
    isCustomizable: readBoolean(raw, 'isCustomizable', false),
    availabilityLabel: readNullableString(raw, 'availabilityLabel'),
    minOrderQty: readStringOrNumber(raw, 'minOrderQty'),
    maxOrderQty: readStringOrNumber(raw, 'maxOrderQty'),
    orderQtyStep: readStringOrNumber(raw, 'orderQtyStep'),
    availableStock: readStringOrNumber(raw, 'availableStock'),
  };
}

function parseServerCartItem(raw: unknown): ServerCartItem | null {
  if (!isRecord(raw)) {
    return null;
  }

  const id = readString(raw, 'id');
  const outletProductId = readString(raw, 'outletProductId') ?? id;
  const productId = readString(raw, 'productId') ?? outletProductId;
  const variantId = readString(raw, 'variantId') ?? productId;
  const name = readString(raw, 'name') ?? 'Item';
  const unitPrice = readStringOrNumber(raw, 'unitPrice');
  const quantity = readStringOrNumber(raw, 'quantity');

  if (!id || !outletProductId || !productId || !variantId || unitPrice === null || quantity === null) {
    return null;
  }

  return {
    id,
    outletProductId,
    productId,
    variantId,
    name,
    variantLabel: readNullableString(raw, 'variantLabel'),
    imageUrl: readNullableString(raw, 'imageUrl'),
    unitPrice,
    quantity,
    isAvailable: readBoolean(raw, 'isAvailable', true),
  };
}

function parseServerCart(raw: unknown): ServerCart {
  if (!isRecord(raw)) {
    throw new LahmApiError({
      code: 'INVALID_RESPONSE',
      message: 'Unexpected cart response from the server.',
    });
  }

  const rawItems = Array.isArray(raw.items) ? raw.items : [];
  const items = rawItems
    .map(parseServerCartItem)
    .filter((item): item is ServerCartItem => item !== null);

  const rawDistinct = parseNullableNumeric(readStringOrNumber(raw, 'distinctItemCount'));
  const distinctItemCount =
    rawDistinct !== null && rawDistinct >= 0
      ? Math.floor(rawDistinct)
      : items.length;

  const rawVersion = parseNumeric(readStringOrNumber(raw, 'version'), 0);
  const rawSubtotal = readStringOrNumber(raw, 'subtotal') ?? 0;

  return {
    id: readString(raw, 'id'),
    version: Math.max(0, Math.floor(rawVersion)),
    outletId: readNullableString(raw, 'outletId'),
    outletName: readNullableString(raw, 'outletName'),
    distinctItemCount,
    subtotal: rawSubtotal,
    items,
  };
}

function assertAuthToken(): void {
  if (!hasStorefrontAccessToken()) {
    throw new LahmApiError({
      code: 'UNAUTHORIZED',
      message: 'Sign in required to update your cart.',
      status: 401,
    });
  }
}

/**
 * Documented endpoint: GET /api/v1/outlets/{outletId}
 */
export async function fetchOutletDetail(outletId: string): Promise<OutletDetail> {
  const envelope = await requestApiData<unknown>(storefrontApiClient, {
    method: 'GET',
    url: `/api/v1/outlets/${encodeURIComponent(outletId)}`,
  });
  return parseOutletDetail(envelope.data);
}

/**
 * Documented endpoint: GET /api/v1/outlets/{outletId}/products
 */
export async function fetchOutletProducts(
  outletId: string,
): Promise<StorefrontProduct[]> {
  const envelope = await requestApiData<unknown>(storefrontApiClient, {
    method: 'GET',
    url: `/api/v1/outlets/${encodeURIComponent(outletId)}/products`,
  });
  if (!Array.isArray(envelope.data)) {
    throw new LahmApiError({
      code: 'INVALID_RESPONSE',
      message: 'Unexpected outlet products response from the server.',
    });
  }
  return envelope.data
    .map(parseProduct)
    .filter((item): item is StorefrontProduct => item !== null);
}

/**
 * Documented endpoint: GET /api/v1/customer/cart
 */
export async function fetchServerCart(): Promise<ServerCart> {
  assertAuthToken();
  const envelope = await requestApiData<unknown>(storefrontApiClient, {
    method: 'GET',
    url: '/api/v1/customer/cart',
  });
  return parseServerCart(envelope.data);
}

/**
 * Documented endpoint: POST /api/v1/customer/cart/items
 */
export async function addServerCartItem(payload: {
  outletId: string;
  outletProductId: string;
  variantId: string;
  quantity: number;
  expectedVersion: number;
  clearExisting?: boolean;
}): Promise<ServerCart> {
  assertAuthToken();
  const envelope = await requestApiData<unknown>(storefrontApiClient, {
    method: 'POST',
    url: '/api/v1/customer/cart/items',
    data: payload,
  });
  return parseServerCart(envelope.data);
}

/**
 * Documented endpoint: PATCH /api/v1/customer/cart/items/{itemId}
 */
export async function updateServerCartItem(payload: {
  itemId: string;
  quantity: number;
  expectedVersion: number;
}): Promise<ServerCart> {
  assertAuthToken();
  const envelope = await requestApiData<unknown>(storefrontApiClient, {
    method: 'PATCH',
    url: `/api/v1/customer/cart/items/${encodeURIComponent(payload.itemId)}`,
    data: {
      quantity: payload.quantity,
      expectedVersion: payload.expectedVersion,
    },
  });
  return parseServerCart(envelope.data);
}

/**
 * Documented endpoint: DELETE /api/v1/customer/cart/items/{itemId}
 */
export async function removeServerCartItem(payload: {
  itemId: string;
  expectedVersion: number;
}): Promise<ServerCart> {
  assertAuthToken();
  const envelope = await requestApiData<unknown>(storefrontApiClient, {
    method: 'DELETE',
    url: `/api/v1/customer/cart/items/${encodeURIComponent(payload.itemId)}`,
    data: {
      expectedVersion: payload.expectedVersion,
    },
  });
  return parseServerCart(envelope.data);
}
