import {
  LahmApiError,
  createLahmApiClient,
  isApiConfigured,
  requestApiData,
} from '@lahm/api';
import {
  fetchOutletDetail,
  fetchServerCart,
  removeServerCartItem,
  setStorefrontAccessTokenProvider,
  updateServerCartItem,
} from '../../storefront/services/storefront.service';
import {
  parseNullableNumeric,
  parseNumeric,
  type ServerCart,
} from '../../storefront/types/storefront.types';
import type {
  CartLineValidation,
  CartValidationResult,
  CheckoutQuote,
  OrderPlacementResult,
  PaymentMethod,
} from '../types/cart.types';

const apiBaseUrl = process.env.EXPO_PUBLIC_API_URL;
let accessTokenProvider: (() => string | null) | null = null;

export function setCartAccessTokenProvider(
  provider: (() => string | null) | null,
): void {
  accessTokenProvider = provider;
  setStorefrontAccessTokenProvider(provider);
}

export function hasCartAccessToken(): boolean {
  const token = accessTokenProvider?.();
  return typeof token === 'string' && token.trim().length > 0;
}

export function getCartAccessToken(): string | null {
  return accessTokenProvider?.() ?? null;
}

export function isCartBackendConfigured(): boolean {
  return isApiConfigured(apiBaseUrl);
}

const cartApiClient = createLahmApiClient({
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

function readOptionalBoolean(
  record: Record<string, unknown>,
  key: string,
): boolean | undefined {
  const value = record[key];
  return typeof value === 'boolean' ? value : undefined;
}

function assertAuthToken(): void {
  if (!hasCartAccessToken()) {
    throw new LahmApiError({
      code: 'UNAUTHORIZED',
      message: 'Sign in required to verify cart and place an order.',
      status: 401,
    });
  }
}

function parseLineValidation(raw: unknown): CartLineValidation | null {
  if (!isRecord(raw)) {
    return null;
  }
  const cartItemId = readString(raw, 'cartItemId') ?? readString(raw, 'itemId') ?? readString(raw, 'id');
  const outletProductId = readString(raw, 'outletProductId') ?? '';
  if (!cartItemId) {
    return null;
  }

  return {
    cartItemId,
    outletProductId,
    isAvailable: readBoolean(raw, 'isAvailable', true),
    availableStock: parseNullableNumeric(readStringOrNumber(raw, 'availableStock')),
    maxOrderQty: parseNullableNumeric(readStringOrNumber(raw, 'maxOrderQty')),
    minOrderQty: parseNullableNumeric(readStringOrNumber(raw, 'minOrderQty')),
    orderQtyStep: parseNullableNumeric(readStringOrNumber(raw, 'orderQtyStep')),
    stockShortage: readBoolean(raw, 'stockShortage', false),
    previousPrice: readStringOrNumber(raw, 'previousPrice'),
    currentPrice: readStringOrNumber(raw, 'currentPrice'),
    priceVersion: readStringOrNumber(raw, 'priceVersion'),
    requiresPriceAck: readBoolean(raw, 'requiresPriceAck', false),
    shortageMessage: readNullableString(raw, 'shortageMessage'),
  };
}

function parseValidationResult(raw: unknown): CartValidationResult {
  if (!isRecord(raw)) {
    throw new LahmApiError({
      code: 'INVALID_RESPONSE',
      message: 'Unexpected cart validation response from the server.',
    });
  }

  const rawItems = Array.isArray(raw.items) ? raw.items : [];
  const items = rawItems
    .map(parseLineValidation)
    .filter((item): item is CartLineValidation => item !== null);

  return {
    valid: readBoolean(raw, 'valid', items.every((item) => !item.stockShortage && !item.requiresPriceAck)),
    outletIsOpen: readOptionalBoolean(raw, 'outletIsOpen'),
    outletOrderingEnabled: readOptionalBoolean(raw, 'outletOrderingEnabled'),
    outletStatusMessage: readNullableString(raw, 'outletStatusMessage'),
    items,
  };
}

function parseCheckoutQuote(raw: unknown, fallbackPayment: PaymentMethod): CheckoutQuote {
  if (!isRecord(raw)) {
    throw new LahmApiError({
      code: 'INVALID_RESPONSE',
      message: 'Unexpected checkout quote response from the server.',
    });
  }

  const quoteId = readString(raw, 'quoteId') ?? readString(raw, 'id');
  const deliveryAddressId = readString(raw, 'deliveryAddressId') ?? '';
  const itemSubtotal = readStringOrNumber(raw, 'itemSubtotal');
  const grandTotal = readStringOrNumber(raw, 'grandTotal');

  if (!quoteId || itemSubtotal === null || grandTotal === null) {
    throw new LahmApiError({
      code: 'INVALID_RESPONSE',
      message: 'Incomplete checkout quote returned by the server.',
    });
  }

  const rawPayment = readString(raw, 'paymentMethod');
  const paymentMethod: PaymentMethod =
    rawPayment === 'UPI' || rawPayment === 'COD' ? rawPayment : fallbackPayment;

  return {
    quoteId,
    cartVersion: Math.max(0, Math.floor(parseNumeric(readStringOrNumber(raw, 'cartVersion'), 0))),
    deliveryAddressId,
    paymentMethod,
    availableItemCount: Math.max(
      0,
      Math.floor(parseNumeric(readStringOrNumber(raw, 'availableItemCount'), 0)),
    ),
    unavailableItemCount: Math.max(
      0,
      Math.floor(parseNumeric(readStringOrNumber(raw, 'unavailableItemCount'), 0)),
    ),
    itemSubtotal,
    deliveryFee: readStringOrNumber(raw, 'deliveryFee'),
    taxTotal: readStringOrNumber(raw, 'taxTotal'),
    grandTotal,
    expiresAt: readNullableString(raw, 'expiresAt'),
  };
}

function parseOrderResult(raw: unknown): OrderPlacementResult {
  if (!isRecord(raw)) {
    throw new LahmApiError({
      code: 'INVALID_RESPONSE',
      message: 'Unexpected order confirmation response from the server.',
    });
  }

  const orderId = readString(raw, 'orderId') ?? readString(raw, 'id');
  if (!orderId) {
    throw new LahmApiError({
      code: 'INVALID_RESPONSE',
      message: 'Missing order ID in server confirmation.',
    });
  }

  return {
    orderId,
    orderNumber: readNullableString(raw, 'orderNumber'),
    status: readString(raw, 'status') ?? 'PENDING_MERCHANT_CONFIRMATION',
  };
}

export function createOrderIdempotencyKey(): string {
  const timestamp = Date.now().toString(36);
  const randomPart = Math.random().toString(36).slice(2, 12);
  return `lahm-order-${timestamp}-${randomPart}`;
}

/** Re-exported shared cart & outlet services to avoid duplicating API clients. */
export {
  fetchOutletDetail,
  fetchServerCart,
  removeServerCartItem,
  updateServerCartItem,
};

/**
 * Documented endpoint: POST /api/v1/customer/cart/validate
 */
export async function validateServerCart(payload?: {
  deliveryAddressId?: string;
}): Promise<CartValidationResult> {
  assertAuthToken();
  const envelope = await requestApiData<unknown>(cartApiClient, {
    method: 'POST',
    url: '/api/v1/customer/cart/validate',
    data: payload,
  });
  return parseValidationResult(envelope.data);
}

/**
 * Documented endpoint: POST /api/v1/customer/cart/items/{itemId}/price-acknowledgement
 */
export async function acknowledgeServerPriceChange(payload: {
  itemId: string;
  priceVersion: string | number;
  displayedPrice: string | number;
}): Promise<void> {
  assertAuthToken();
  await requestApiData<unknown>(cartApiClient, {
    method: 'POST',
    url: `/api/v1/customer/cart/items/${encodeURIComponent(payload.itemId)}/price-acknowledgement`,
    data: {
      priceVersion: payload.priceVersion,
      displayedPrice: payload.displayedPrice,
    },
  });
}

/**
 * Documented endpoint: POST /api/v1/customer/checkout/quote
 */
export async function createCheckoutQuote(payload: {
  cartId?: string;
  cartVersion: number;
  deliveryAddressId: string;
  paymentMethod: PaymentMethod;
}): Promise<CheckoutQuote> {
  assertAuthToken();
  const envelope = await requestApiData<unknown>(cartApiClient, {
    method: 'POST',
    url: '/api/v1/customer/checkout/quote',
    data: payload,
  });
  return parseCheckoutQuote(envelope.data, payload.paymentMethod);
}

/**
 * Documented endpoint: POST /api/v1/customer/orders
 * Sends client-generated Idempotency-Key so retries never create duplicate orders.
 */
export async function placeCustomerOrder(payload: {
  quoteId: string;
  paymentMethod: PaymentMethod;
  idempotencyKey: string;
}): Promise<OrderPlacementResult> {
  assertAuthToken();
  const envelope = await requestApiData<unknown>(cartApiClient, {
    method: 'POST',
    url: '/api/v1/customer/orders',
    headers: {
      'Idempotency-Key': payload.idempotencyKey,
    },
    data: {
      quoteId: payload.quoteId,
      paymentMethod: payload.paymentMethod,
    },
  });
  return parseOrderResult(envelope.data);
}

/**
 * Clears an authenticated cart sequentially using documented
 * DELETE /api/v1/customer/cart/items/{itemId} with expectedVersion concurrency.
 */
export async function clearServerCart(payload: {
  items: readonly { id: string }[];
  expectedVersion: number;
}): Promise<ServerCart | null> {
  assertAuthToken();
  let currentVersion = payload.expectedVersion;
  let latestCart: ServerCart | null = null;

  for (const item of payload.items) {
    latestCart = await removeServerCartItem({
      itemId: item.id,
      expectedVersion: currentVersion,
    });
    currentVersion = latestCart.version;
  }

  return latestCart;
}
