import type { PaymentMethod } from '../../cart/types/cart.types';
import { parseNullableNumeric } from '../../storefront/types/storefront.types';
import type {
  CustomerOrderSummary,
  OrderPlacementContextSnapshot,
} from '../types/orderResult.types';
import {
  extractOrderEnvelopeItems,
  isOrdersBackendConfigured,
  requestCustomerOrdersEnvelope,
} from './orders.service';

export { isOrdersBackendConfigured };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readString(
  record: Record<string, unknown>,
  key: string,
): string | undefined {
  const value = record[key];
  return typeof value === 'string' && value.trim().length > 0
    ? value
    : undefined;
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
  if (
    typeof value === 'string' ||
    (typeof value === 'number' && Number.isFinite(value))
  ) {
    return value;
  }
  return null;
}

function parsePaymentMethod(value: unknown): PaymentMethod | undefined {
  if (value === 'COD' || value === 'UPI') {
    return value;
  }
  return undefined;
}

function parseOrderSummary(raw: unknown): CustomerOrderSummary | null {
  if (!isRecord(raw)) {
    return null;
  }
  const orderId = readString(raw, 'orderId') ?? readString(raw, 'id');
  if (!orderId) {
    return null;
  }

  return {
    orderId,
    orderNumber: readNullableString(raw, 'orderNumber'),
    outletId: readNullableString(raw, 'outletId'),
    outletName: readNullableString(raw, 'outletName'),
    grandTotal: parseNullableNumeric(readStringOrNumber(raw, 'grandTotal')),
    paymentMethod: parsePaymentMethod(raw.paymentMethod),
    status: readString(raw, 'status') ?? 'PENDING_MERCHANT_CONFIRMATION',
    createdAt: readNullableString(raw, 'createdAt'),
    idempotencyKey: readNullableString(raw, 'idempotencyKey'),
    quoteId: readNullableString(raw, 'quoteId'),
  };
}

/**
 * Documented endpoint: GET /api/v1/customer/orders
 */
export async function fetchRecentCustomerOrders(params?: {
  limit?: number;
  idempotencyKey?: string;
}): Promise<CustomerOrderSummary[]> {
  const envelope = await requestCustomerOrdersEnvelope(
    {
      limit: params?.limit ?? 10,
      ...(params?.idempotencyKey
        ? { idempotencyKey: params.idempotencyKey }
        : {}),
    },
    'Sign in required to check your order status.',
  );

  return extractOrderEnvelopeItems(envelope.data)
    .map(parseOrderSummary)
    .filter((entry): entry is CustomerOrderSummary => entry !== null);
}

/**
 * Deterministic matcher for post-timeout order reconciliation:
 * 1) Exact idempotencyKey match,
 * 2) Exact quoteId match,
 * 3) Same outletId created at/after checkout submission with matching grandTotal.
 */
export function findMatchingRecentOrder(
  orders: readonly CustomerOrderSummary[],
  context: {
    snapshot: OrderPlacementContextSnapshot;
    idempotencyKey: string | null;
  },
): CustomerOrderSummary | null {
  if (context.idempotencyKey) {
    const byKey = orders.find(
      (order) => order.idempotencyKey === context.idempotencyKey,
    );
    if (byKey) {
      return byKey;
    }
  }

  if (context.snapshot.quoteId) {
    const byQuote = orders.find(
      (order) => order.quoteId === context.snapshot.quoteId,
    );
    if (byQuote) {
      return byQuote;
    }
  }

  const submittedAtMs = Date.parse(context.snapshot.submittedAtIso);
  if (!Number.isFinite(submittedAtMs)) {
    return null;
  }

  const byTimestampAndTotal = orders.find((order) => {
    if (order.outletId !== context.snapshot.outletId) {
      return false;
    }
    if (order.grandTotal === null || order.grandTotal === undefined) {
      return false;
    }
    if (Math.abs(order.grandTotal - context.snapshot.payableTotal) > 0.01) {
      return false;
    }
    if (!order.createdAt) {
      return false;
    }
    const createdAtMs = Date.parse(order.createdAt);
    return Number.isFinite(createdAtMs) && createdAtMs >= submittedAtMs - 15_000;
  });

  return byTimestampAndTotal ?? null;
}
