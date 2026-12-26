import {
  LahmApiError,
  createLahmApiClient,
  isApiConfigured,
  requestApiData,
  type ApiSuccessEnvelope,
} from '@lahm/api';
import type {
  CustomerOrderListItem,
  CustomerOrderListPage,
  FetchCustomerOrdersParams,
} from '../types/myOrders.types';
import {
  formatAddressSnapshotLines,
  isDeliveredOrderStatus,
  isOngoingOrderStatus,
  isPostPickupPreDeliveryStatus,
  isPreAcceptanceCancelStatus,
  type CustomerOrderDetail,
  type OrderDetailAddressSnapshot,
  type OrderDetailCustomizationSnapshot,
  type OrderDetailItemSnapshot,
  type OrderDetailOutletSnapshot,
  type OrderDetailPartnerSummary,
  type OrderPendingProposalSummary,
  type OrderTimelineStep,
} from '../types/orderDetail.types';
import {
  computeInitials,
  sanitizeDialablePhone,
  type DeliveryTrackingSnapshot,
  type TrackingCoordinates,
  type TrackingPartnerInfo,
  type TrackingPartnerLocation,
} from '../types/tracking.types';

const apiBaseUrl = process.env.EXPO_PUBLIC_API_URL;
let accessTokenProvider: (() => string | null) | null = null;

export function setOrdersAccessTokenProvider(
  provider: (() => string | null) | null,
): void {
  accessTokenProvider = provider;
}

export function hasOrdersAccessToken(): boolean {
  const token = accessTokenProvider?.();
  return typeof token === 'string' && token.trim().length > 0;
}

export function isOrdersBackendConfigured(): boolean {
  return isApiConfigured(apiBaseUrl);
}

const customerOrdersApiClient = createLahmApiClient({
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
  return typeof value === 'string' && value.trim().length > 0 ? value : null;
}

function readNumber(
  record: Record<string, unknown>,
  key: string,
): number | undefined {
  const value = record[key];
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value;
  }
  if (typeof value === 'string') {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) {
      return parsed;
    }
  }
  return undefined;
}

function readAmount(
  record: Record<string, unknown>,
  key: string,
): string | number | undefined {
  const value = record[key];
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value;
  }
  if (typeof value === 'string' && value.trim().length > 0) {
    return value;
  }
  return undefined;
}

function parseOrderListItem(raw: unknown): CustomerOrderListItem | null {
  if (!isRecord(raw)) {
    return null;
  }

  const nestedOutlet = isRecord(raw.outlet) ? raw.outlet : null;
  const id = readString(raw, 'id') ?? readString(raw, 'orderId');
  const orderNumber =
    readString(raw, 'orderNumber') ??
    readString(raw, 'orderReference') ??
    readString(raw, 'orderCode') ??
    id;

  if (!id || !orderNumber) {
    return null;
  }

  const outletName =
    readString(raw, 'outletName') ??
    readString(raw, 'outletNameSnapshot') ??
    (nestedOutlet ? readString(nestedOutlet, 'name') : undefined) ??
    'Outlet';

  const category =
    readString(raw, 'category') ??
    readString(raw, 'outletCategory') ??
    readString(raw, 'categoryName') ??
    (nestedOutlet ? readString(nestedOutlet, 'category') : undefined) ??
    'FOOD';

  const rawItemsArray = Array.isArray(raw.items) ? raw.items : null;
  const itemCount =
    readNumber(raw, 'itemCount') ??
    readNumber(raw, 'itemsCount') ??
    (rawItemsArray ? rawItemsArray.length : 1);

  const grandTotal =
    readAmount(raw, 'grandTotal') ??
    readAmount(raw, 'totalAmount') ??
    readAmount(raw, 'payableAmount') ??
    0;

  return {
    id,
    orderNumber,
    outletId:
      readNullableString(raw, 'outletId') ??
      (nestedOutlet ? readNullableString(nestedOutlet, 'id') : null),
    outletName,
    category,
    itemCount: Math.max(0, Math.floor(itemCount)),
    paymentMethod: readString(raw, 'paymentMethod') ?? 'COD',
    grandTotal,
    currencyCode: readString(raw, 'currencyCode') ?? 'INR',
    status:
      readString(raw, 'orderStatus') ??
      readString(raw, 'status') ??
      'PENDING_MERCHANT_CONFIRMATION',
    cancelledBy:
      readNullableString(raw, 'cancelledBy') ??
      readNullableString(raw, 'cancelledByRole'),
    createdAt:
      readString(raw, 'createdAt') ??
      readString(raw, 'placedAt') ??
      readString(raw, 'updatedAt') ??
      '',
  };
}

export async function requestCustomerOrdersEnvelope(
  queryParams: Record<string, string | number>,
  unauthorizedMessage = 'Sign in required to view your orders.',
): Promise<ApiSuccessEnvelope<unknown>> {
  if (!hasOrdersAccessToken()) {
    throw new LahmApiError({
      code: 'UNAUTHORIZED',
      message: unauthorizedMessage,
      status: 401,
    });
  }

  return requestApiData<unknown>(customerOrdersApiClient, {
    method: 'GET',
    url: '/api/v1/customer/orders',
    params: queryParams,
  });
}

export function extractOrderEnvelopeItems(data: unknown): unknown[] {
  if (Array.isArray(data)) {
    return data;
  }
  if (isRecord(data) && Array.isArray(data.orders)) {
    return data.orders;
  }
  if (isRecord(data) && Array.isArray(data.items)) {
    return data.items;
  }
  throw new LahmApiError({
    code: 'INVALID_RESPONSE',
    message: 'Unexpected order history response from the server.',
  });
}

/**
 * Documented endpoint: GET /api/v1/customer/orders?cursor&limit
 */
export async function fetchCustomerOrdersPage(
  params: FetchCustomerOrdersParams = {},
): Promise<CustomerOrderListPage> {
  const queryParams: Record<string, string | number> = {
    limit: params.limit ?? 20,
  };
  if (params.cursor) {
    queryParams.cursor = params.cursor;
  }

  const envelope = await requestCustomerOrdersEnvelope(
    queryParams,
    'Sign in required to view your orders.',
  );

  const items = extractOrderEnvelopeItems(envelope.data)
    .map(parseOrderListItem)
    .filter((item): item is CustomerOrderListItem => item !== null);

  const nextCursor = envelope.meta?.pagination?.nextCursor ?? null;
  const hasMore = Boolean(envelope.meta?.pagination?.hasMore && nextCursor);

  return {
    items,
    nextCursor,
    hasMore,
  };
}

function readOptionalBoolean(
  record: Record<string, unknown>,
  key: string,
): boolean | undefined {
  const value = record[key];
  return typeof value === 'boolean' ? value : undefined;
}

function readNullableNumber(
  record: Record<string, unknown>,
  key: string,
): number | null {
  const parsed = readNumber(record, key);
  return parsed !== undefined ? parsed : null;
}

function parseCustomizations(raw: unknown): OrderDetailCustomizationSnapshot[] {
  if (!Array.isArray(raw)) {
    return [];
  }
  const parsed: OrderDetailCustomizationSnapshot[] = [];
  for (const entry of raw) {
    if (!isRecord(entry)) {
      continue;
    }
    const groupName =
      readString(entry, 'groupName') ??
      readString(entry, 'groupLabel') ??
      readString(entry, 'group') ??
      readString(entry, 'name') ??
      '';
    const optionName =
      readString(entry, 'optionName') ??
      readString(entry, 'optionLabel') ??
      readString(entry, 'label') ??
      readString(entry, 'value') ??
      '';
    if (!optionName && !groupName) {
      continue;
    }
    parsed.push({
      groupName,
      optionName: optionName || groupName,
      priceDelta:
        readAmount(entry, 'priceDelta') ??
        readAmount(entry, 'additionalPrice') ??
        readAmount(entry, 'price') ??
        null,
    });
  }
  return parsed;
}

function parseOrderDetailItem(
  raw: unknown,
  index: number,
): OrderDetailItemSnapshot | null {
  if (!isRecord(raw)) {
    return null;
  }

  const id =
    readString(raw, 'id') ??
    readString(raw, 'orderItemId') ??
    `order-item-${index}`;
  const productName =
    readString(raw, 'productName') ??
    readString(raw, 'productNameSnapshot') ??
    readString(raw, 'name') ??
    'Ordered item';
  const quantity = Math.max(
    1,
    Math.floor(
      readNumber(raw, 'quantity') ??
        readNumber(raw, 'orderedQuantity') ??
        readNumber(raw, 'qty') ??
        1,
    ),
  );
  const unitPrice =
    readAmount(raw, 'unitPrice') ??
    readAmount(raw, 'unitPriceSnapshot') ??
    readAmount(raw, 'price') ??
    0;
  const numericUnit =
    typeof unitPrice === 'number' ? unitPrice : Number(unitPrice) || 0;
  const lineTotal =
    readAmount(raw, 'lineTotal') ??
    readAmount(raw, 'totalPrice') ??
    readAmount(raw, 'subtotal') ??
    numericUnit * quantity;

  const rawFulfillable = readNullableNumber(raw, 'fulfillableQuantity') ??
    readNullableNumber(raw, 'acceptedQuantity');
  const rawUnavailable = readNullableNumber(raw, 'unavailableQuantity');

  return {
    id,
    outletProductId: readNullableString(raw, 'outletProductId'),
    productId: readNullableString(raw, 'productId'),
    productName,
    variantName:
      readNullableString(raw, 'variantName') ??
      readNullableString(raw, 'variantLabel') ??
      readNullableString(raw, 'variantNameSnapshot'),
    imageUrl:
      readNullableString(raw, 'imageUrl') ??
      readNullableString(raw, 'imageUrlSnapshot'),
    quantity,
    fulfillableQuantity:
      rawFulfillable !== null ? Math.max(0, Math.floor(rawFulfillable)) : null,
    unavailableQuantity:
      rawUnavailable !== null ? Math.max(0, Math.floor(rawUnavailable)) : null,
    unitPrice,
    lineTotal,
    customizations: parseCustomizations(
      raw.customizations ?? raw.customizationSnapshots ?? raw.options,
    ),
  };
}

function parseOutletSnapshot(
  raw: Record<string, unknown>,
): OrderDetailOutletSnapshot {
  const nested = isRecord(raw.outlet)
    ? raw.outlet
    : isRecord(raw.outletSnapshot)
      ? raw.outletSnapshot
      : null;

  return {
    id:
      (nested ? readNullableString(nested, 'id') : null) ??
      readNullableString(raw, 'outletId'),
    name:
      (nested ? readString(nested, 'name') : undefined) ??
      readString(raw, 'outletName') ??
      readString(raw, 'outletNameSnapshot') ??
      'Outlet',
    category:
      (nested ? readString(nested, 'category') : undefined) ??
      readString(raw, 'outletCategory') ??
      readString(raw, 'category') ??
      '',
    locality:
      (nested ? readNullableString(nested, 'locality') : null) ??
      readNullableString(raw, 'outletLocality'),
    city:
      (nested ? readNullableString(nested, 'city') : null) ??
      readNullableString(raw, 'outletCity'),
  };
}

function parseAddressSnapshot(
  raw: Record<string, unknown>,
): OrderDetailAddressSnapshot {
  const nested = isRecord(raw.deliveryAddress)
    ? raw.deliveryAddress
    : isRecord(raw.addressSnapshot)
      ? raw.addressSnapshot
      : isRecord(raw.shippingAddress)
        ? raw.shippingAddress
        : null;

  const source = nested ?? raw;

  return {
    label:
      readNullableString(source, 'label') ??
      readNullableString(source, 'addressLabel'),
    recipientName: readNullableString(source, 'recipientName'),
    addressLine1:
      readString(source, 'addressLine1') ??
      readString(source, 'line1') ??
      readString(source, 'formattedAddress') ??
      readString(raw, 'deliveryAddressSummary') ??
      'Delivery address snapshot unavailable',
    addressLine2:
      readNullableString(source, 'addressLine2') ??
      readNullableString(source, 'line2'),
    landmark: readNullableString(source, 'landmark'),
    locality:
      readNullableString(source, 'locality') ??
      readNullableString(source, 'area'),
    city: readNullableString(source, 'city'),
    postalCode:
      readNullableString(source, 'postalCode') ??
      readNullableString(source, 'pincode'),
  };
}

function parsePartnerSummary(
  raw: Record<string, unknown>,
): OrderDetailPartnerSummary | null {
  const nested = isRecord(raw.assignedPartner)
    ? raw.assignedPartner
    : isRecord(raw.deliveryPartner)
      ? raw.deliveryPartner
      : isRecord(raw.partner)
        ? raw.partner
        : null;

  const name =
    (nested ? readNullableString(nested, 'name') : null) ??
    (nested ? readNullableString(nested, 'displayName') : null) ??
    readNullableString(raw, 'partnerName') ??
    readNullableString(raw, 'deliveryPartnerName');

  if (!name) {
    return null;
  }

  return {
    name,
    verified:
      (nested ? readOptionalBoolean(nested, 'verified') : undefined) ?? true,
    vehicleLabel:
      (nested ? readNullableString(nested, 'vehicleLabel') : null) ??
      (nested ? readNullableString(nested, 'vehicleType') : null),
  };
}

function parsePendingProposal(
  raw: Record<string, unknown>,
  status: string,
): OrderPendingProposalSummary | null {
  const nested = isRecord(raw.pendingProposal)
    ? raw.pendingProposal
    : isRecord(raw.fulfilmentProposal)
      ? raw.fulfilmentProposal
      : null;

  const normalized = status.trim().toUpperCase();
  const isProposalStatus =
    normalized === 'PARTIAL_FULFILMENT_PROPOSED' ||
    normalized === 'FULFILMENT_PROPOSAL_PENDING';

  if (!nested && !isProposalStatus) {
    return null;
  }

  return {
    proposalId:
      (nested ? readNullableString(nested, 'id') : null) ??
      (nested ? readNullableString(nested, 'proposalId') : null) ??
      readNullableString(raw, 'proposalId'),
    message:
      (nested ? readNullableString(nested, 'message') : null) ??
      'Some items in your order have updated availability. Review the outlet proposal.',
    expiresAt: nested ? readNullableString(nested, 'expiresAt') : null,
  };
}

function parseTimelineSteps(raw: unknown): OrderTimelineStep[] {
  if (!Array.isArray(raw)) {
    return [];
  }
  const steps: OrderTimelineStep[] = [];
  raw.forEach((entry, index) => {
    if (!isRecord(entry)) {
      return;
    }
    const label =
      readString(entry, 'label') ??
      readString(entry, 'title') ??
      readString(entry, 'status');
    if (!label) {
      return;
    }
    steps.push({
      key: readString(entry, 'key') ?? `step-${index}`,
      label,
      timestamp:
        readNullableString(entry, 'timestamp') ??
        readNullableString(entry, 'occurredAt') ??
        readNullableString(entry, 'time'),
      completed: readOptionalBoolean(entry, 'completed') ?? false,
      current: readOptionalBoolean(entry, 'current') ?? false,
    });
  });
  return steps;
}

function parseCustomerOrderDetail(rawPayload: unknown): CustomerOrderDetail {
  let raw = rawPayload;
  if (isRecord(rawPayload) && isRecord(rawPayload.order)) {
    raw = rawPayload.order;
  }

  if (!isRecord(raw)) {
    throw new LahmApiError({
      code: 'INVALID_RESPONSE',
      message: 'Unexpected order details response from the server.',
    });
  }

  const id = readString(raw, 'id') ?? readString(raw, 'orderId');
  const orderNumber =
    readString(raw, 'orderNumber') ??
    readString(raw, 'orderReference') ??
    readString(raw, 'orderCode') ??
    id;

  if (!id || !orderNumber) {
    throw new LahmApiError({
      code: 'INVALID_RESPONSE',
      message: 'Order identifier was missing from the server response.',
    });
  }

  const status =
    readString(raw, 'orderStatus') ??
    readString(raw, 'status') ??
    'PENDING_MERCHANT_CONFIRMATION';
  const cancelledBy =
    readNullableString(raw, 'cancelledBy') ??
    readNullableString(raw, 'cancelledByRole');

  const rawItems = Array.isArray(raw.items)
    ? raw.items
    : Array.isArray(raw.orderItems)
      ? raw.orderItems
      : [];
  const items = rawItems
    .map((entry, index) => parseOrderDetailItem(entry, index))
    .filter((entry): entry is OrderDetailItemSnapshot => entry !== null);

  const outlet = parseOutletSnapshot(raw);
  const deliveryAddress = parseAddressSnapshot(raw);
  const assignedPartner = parsePartnerSummary(raw);
  const pendingProposal = parsePendingProposal(raw, status);

  const rawOtpValue =
    readNullableString(raw, 'deliveryOtp') ??
    readNullableString(raw, 'deliveryVerificationOtp') ??
    (isRecord(raw.otp) ? readNullableString(raw.otp, 'code') : null);
  // Enforce SRS CUS-F08 Entries 042 & 044: render OTP strictly post-pickup & pre-delivery.
  const deliveryOtp =
    rawOtpValue && isPostPickupPreDeliveryStatus(status) ? rawOtpValue : null;

  const actionsRecord = isRecord(raw.eligibleActions)
    ? raw.eligibleActions
    : isRecord(raw.actions)
      ? raw.actions
      : null;

  const rawCanCancel =
    (actionsRecord ? readOptionalBoolean(actionsRecord, 'canCancel') : undefined) ??
    readOptionalBoolean(raw, 'canCancel');
  const rawCanTrack =
    (actionsRecord ? readOptionalBoolean(actionsRecord, 'canTrack') : undefined) ??
    readOptionalBoolean(raw, 'canTrack');
  const rawCanRespond =
    (actionsRecord
      ? readOptionalBoolean(actionsRecord, 'canRespondToProposal')
      : undefined) ?? readOptionalBoolean(raw, 'canRespondToProposal');
  const rawCanReportIssue =
    (actionsRecord
      ? readOptionalBoolean(actionsRecord, 'canReportIssue')
      : undefined) ?? readOptionalBoolean(raw, 'canReportIssue');
  const rawCanRequestReturn =
    (actionsRecord
      ? readOptionalBoolean(actionsRecord, 'canRequestReturn')
      : undefined) ?? readOptionalBoolean(raw, 'canRequestReturn');

  const ongoing = isOngoingOrderStatus(status, cancelledBy);
  const delivered = isDeliveredOrderStatus(status);

  const itemSubtotal =
    readAmount(raw, 'itemSubtotal') ??
    readAmount(raw, 'itemsSubtotal') ??
    readAmount(raw, 'subtotal') ??
    readAmount(raw, 'grandTotal') ??
    0;

  return {
    id,
    orderNumber,
    status,
    placedAt:
      readString(raw, 'placedAt') ??
      readString(raw, 'createdAt') ??
      '',
    deliveredAt: readNullableString(raw, 'deliveredAt'),
    cancelledAt: readNullableString(raw, 'cancelledAt'),
    cancelledBy,
    cancellationReason:
      readNullableString(raw, 'cancellationReason') ??
      readNullableString(raw, 'cancelReason') ??
      readNullableString(raw, 'rejectionReason'),
    isDelayed: readOptionalBoolean(raw, 'isDelayed') ?? false,
    delayMessage:
      readNullableString(raw, 'delayMessage') ??
      readNullableString(raw, 'delayNotice'),
    outlet,
    deliveryAddress,
    assignedPartner,
    deliveryOtp,
    items,
    itemSubtotal,
    deliveryFee:
      readAmount(raw, 'deliveryFee') ??
      readAmount(raw, 'deliveryCharge') ??
      null,
    taxTotal:
      readAmount(raw, 'taxTotal') ??
      readAmount(raw, 'taxesAndCharges') ??
      readAmount(raw, 'taxes') ??
      null,
    discountTotal:
      readAmount(raw, 'discountTotal') ??
      readAmount(raw, 'discountAmount') ??
      null,
    grandTotal:
      readAmount(raw, 'grandTotal') ??
      readAmount(raw, 'payableAmount') ??
      readAmount(raw, 'totalAmount') ??
      itemSubtotal,
    currencyCode: readString(raw, 'currencyCode') ?? 'INR',
    paymentMethod: readString(raw, 'paymentMethod') ?? 'COD',
    paymentStatus: readNullableString(raw, 'paymentStatus'),
    pendingProposal,
    eligibleActions: {
      canCancel:
        rawCanCancel === true &&
        ongoing &&
        isPreAcceptanceCancelStatus(status),
      canTrack:
        ongoing &&
        (rawCanTrack === true ||
          (rawCanTrack !== false && Boolean(assignedPartner))),
      canRespondToProposal:
        ongoing && (rawCanRespond === true || Boolean(pendingProposal)),
      canReportIssue:
        delivered &&
        (rawCanReportIssue === true ||
          (rawCanReportIssue === undefined && rawCanRequestReturn === undefined)),
      canRequestReturn: delivered && rawCanRequestReturn === true,
    },
    timeline: parseTimelineSteps(raw.timeline ?? raw.progressSteps),
  };
}

/**
 * Documented endpoint: GET /api/v1/customer/orders/{orderId}
 */
export async function fetchCustomerOrderDetail(
  orderId: string,
): Promise<CustomerOrderDetail> {
  if (!hasOrdersAccessToken()) {
    throw new LahmApiError({
      code: 'UNAUTHORIZED',
      message: 'Sign in required to view order details.',
      status: 401,
    });
  }

  const envelope = await requestApiData<unknown>(customerOrdersApiClient, {
    method: 'GET',
    url: `/api/v1/customer/orders/${encodeURIComponent(orderId)}`,
  });

  return parseCustomerOrderDetail(envelope.data);
}

/**
 * Documented endpoint: POST /api/v1/customer/orders/{orderId}/cancel
 */
export async function cancelCustomerOrder(params: {
  orderId: string;
  idempotencyKey: string;
  reason?: string;
}): Promise<CustomerOrderDetail> {
  if (!hasOrdersAccessToken()) {
    throw new LahmApiError({
      code: 'UNAUTHORIZED',
      message: 'Sign in required to cancel an order.',
      status: 401,
    });
  }

  const envelope = await requestApiData<unknown>(customerOrdersApiClient, {
    method: 'POST',
    url: `/api/v1/customer/orders/${encodeURIComponent(params.orderId)}/cancel`,
    headers: {
      'Idempotency-Key': params.idempotencyKey,
    },
    data: params.reason ? { reason: params.reason } : {},
  });

  return parseCustomerOrderDetail(envelope.data);
}

function parseCoordinates(raw: unknown): TrackingCoordinates | null {
  if (!isRecord(raw)) {
    return null;
  }
  const lat = readNumber(raw, 'latitude') ?? readNumber(raw, 'lat');
  const lng = readNumber(raw, 'longitude') ?? readNumber(raw, 'lng') ?? readNumber(raw, 'lon');
  if (lat === undefined || lng === undefined) {
    return null;
  }
  return { latitude: lat, longitude: lng };
}

function parseTrackingPartner(raw: Record<string, unknown>): TrackingPartnerInfo | null {
  const deliveryRecord = isRecord(raw.delivery) ? raw.delivery : null;
  const partnerRecord =
    (deliveryRecord && isRecord(deliveryRecord.partner) ? deliveryRecord.partner : null) ??
    (isRecord(raw.assignedPartner) ? raw.assignedPartner : null) ??
    (isRecord(raw.deliveryPartner) ? raw.deliveryPartner : null) ??
    (isRecord(raw.partner) ? raw.partner : null);

  const displayName =
    (partnerRecord ? readNullableString(partnerRecord, 'displayName') : null) ??
    (partnerRecord ? readNullableString(partnerRecord, 'name') : null) ??
    readNullableString(raw, 'partnerName') ??
    readNullableString(raw, 'deliveryPartnerName');

  if (!displayName) {
    return null;
  }

  const id =
    (partnerRecord ? readString(partnerRecord, 'id') : undefined) ??
    (partnerRecord ? readString(partnerRecord, 'partnerId') : undefined) ??
    displayName;

  const initials =
    (partnerRecord ? readNullableString(partnerRecord, 'initials') : null) ??
    computeInitials(displayName);

  const contactPhone =
    sanitizeDialablePhone(
      partnerRecord ? readNullableString(partnerRecord, 'contactPhone') : null,
    ) ??
    sanitizeDialablePhone(
      partnerRecord ? readNullableString(partnerRecord, 'phone') : null,
    ) ??
    sanitizeDialablePhone(readNullableString(raw, 'partnerContactPhone'));

  return {
    id,
    displayName,
    initials,
    contactPhone,
  };
}

function parsePartnerLocation(raw: Record<string, unknown>): TrackingPartnerLocation | null {
  const deliveryRecord = isRecord(raw.delivery) ? raw.delivery : null;
  const locRecord =
    (deliveryRecord && isRecord(deliveryRecord.partnerLocation)
      ? deliveryRecord.partnerLocation
      : null) ??
    (isRecord(raw.partnerLocation) ? raw.partnerLocation : null);

  if (!locRecord) {
    return null;
  }

  const coordinates = parseCoordinates(locRecord);
  if (!coordinates) {
    return null;
  }

  return {
    coordinates,
    updatedAt:
      readString(locRecord, 'updatedAt') ??
      readString(locRecord, 'timestamp') ??
      new Date().toISOString(),
    isStale: readOptionalBoolean(locRecord, 'isStale') ?? false,
  };
}

function parseDeliveryTrackingSnapshot(rawPayload: unknown): DeliveryTrackingSnapshot {
  let raw = rawPayload;
  if (isRecord(rawPayload) && isRecord(rawPayload.order)) {
    raw = rawPayload.order;
  }

  if (!isRecord(raw)) {
    throw new LahmApiError({
      code: 'INVALID_RESPONSE',
      message: 'Unexpected live tracking response from the server.',
    });
  }

  const orderId = readString(raw, 'id') ?? readString(raw, 'orderId');
  const orderNumber =
    readString(raw, 'orderNumber') ??
    readString(raw, 'orderReference') ??
    readString(raw, 'orderCode') ??
    orderId;

  if (!orderId || !orderNumber) {
    throw new LahmApiError({
      code: 'INVALID_RESPONSE',
      message: 'Order identifier was missing from the tracking response.',
    });
  }

  const orderStatus =
    readString(raw, 'orderStatus') ??
    readString(raw, 'status') ??
    'PENDING_MERCHANT_CONFIRMATION';
  const deliveryRecord = isRecord(raw.delivery) ? raw.delivery : null;
  const deliveryStatus =
    (deliveryRecord ? readString(deliveryRecord, 'status') : undefined) ??
    readString(raw, 'deliveryStatus') ??
    orderStatus;

  const outlet = parseOutletSnapshot(raw);
  const addressSnapshot = parseAddressSnapshot(raw);
  const rawAddressRecord = isRecord(raw.deliveryAddressSnapshot)
    ? raw.deliveryAddressSnapshot
    : isRecord(raw.deliveryAddress)
      ? raw.deliveryAddress
      : isRecord(raw.addressSnapshot)
        ? raw.addressSnapshot
        : null;

  const rawItemsArray = Array.isArray(raw.items)
    ? raw.items
    : Array.isArray(raw.orderItems)
      ? raw.orderItems
      : null;
  const itemCount =
    readNumber(raw, 'itemCount') ??
    readNumber(raw, 'itemsCount') ??
    (rawItemsArray ? rawItemsArray.length : 1);

  return {
    orderId,
    orderNumber,
    outletId: outlet.id,
    outletName: outlet.name,
    itemCount: Math.max(0, Math.floor(itemCount)),
    grandTotal:
      readAmount(raw, 'grandTotal') ??
      readAmount(raw, 'payableAmount') ??
      readAmount(raw, 'totalAmount') ??
      0,
    currencyCode: readString(raw, 'currencyCode') ?? 'INR',
    paymentMethod: readString(raw, 'paymentMethod') ?? 'COD',
    orderStatus,
    deliveryStatus,
    pickedUpAt:
      readNullableString(raw, 'pickedUpAt') ??
      (deliveryRecord ? readNullableString(deliveryRecord, 'pickedUpAt') : null),
    deliveredAt: readNullableString(raw, 'deliveredAt'),
    cancelledAt: readNullableString(raw, 'cancelledAt'),
    cancelledBy:
      readNullableString(raw, 'cancelledBy') ??
      readNullableString(raw, 'cancelledByRole'),
    etaWindowText:
      readNullableString(raw, 'etaWindowText') ??
      (deliveryRecord ? readNullableString(deliveryRecord, 'etaWindowText') : null),
    isDelayed: readOptionalBoolean(raw, 'isDelayed') ?? false,
    delayMessage:
      readNullableString(raw, 'delayMessage') ??
      readNullableString(raw, 'delayNotice'),
    destinationLabel: addressSnapshot.label,
    destinationFormattedAddress:
      (rawAddressRecord
        ? readNullableString(rawAddressRecord, 'formattedAddress')
        : null) ?? formatAddressSnapshotLines(addressSnapshot),
    destinationCoordinates: parseCoordinates(rawAddressRecord),
    partner: parseTrackingPartner(raw),
    partnerLocation: parsePartnerLocation(raw),
  };
}

/**
 * Documented endpoint: GET /api/v1/customer/orders/{orderId}
 */
export async function fetchDeliveryTracking(
  orderId: string,
): Promise<DeliveryTrackingSnapshot> {
  if (!hasOrdersAccessToken()) {
    throw new LahmApiError({
      code: 'UNAUTHORIZED',
      message: 'Sign in required to track your delivery.',
      status: 401,
    });
  }

  const envelope = await requestApiData<unknown>(customerOrdersApiClient, {
    method: 'GET',
    url: `/api/v1/customer/orders/${encodeURIComponent(orderId)}`,
  });

  return parseDeliveryTrackingSnapshot(envelope.data);
}
