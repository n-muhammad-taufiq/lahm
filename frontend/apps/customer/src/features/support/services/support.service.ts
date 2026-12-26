import {
  LahmApiError,
  createLahmApiClient,
  isApiConfigured,
  requestApiData,
} from '@lahm/api';
import type {
  SendTicketMessagePayload,
  SupportAttachment,
  SupportContactInfo,
  SupportMessageItem,
  SupportMessageSenderType,
  SupportTicketDetail,
} from '../types/issueDetail.types';
import type {
  NewRefundDestinationPayload,
  RefundDestinationItem,
  RefundDestinationType,
  SubmitClothingReturnPayload,
  SubmitIssueResult,
  SubmitRefundEvidencePayload,
} from '../types/reportIssue.types';
import type {
  CreateSupportTicketPayload,
  SupportTicketCategory,
  SupportTicketPage,
  SupportTicketStatus,
  SupportTicketSummary,
} from '../types/support.types';

const apiBaseUrl = process.env.EXPO_PUBLIC_API_URL;
let accessTokenProvider: (() => string | null) | null = null;

export function setSupportAccessTokenProvider(
  provider: (() => string | null) | null,
): void {
  accessTokenProvider = provider;
}

export function hasSupportAccessToken(): boolean {
  const token = accessTokenProvider?.();
  return typeof token === 'string' && token.trim().length > 0;
}

export function isSupportBackendConfigured(): boolean {
  return isApiConfigured(apiBaseUrl);
}

export const supportApiClient = createLahmApiClient({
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
  return typeof value === 'string' && value.trim().length > 0
    ? value
    : undefined;
}

function readNullableString(
  record: Record<string, unknown>,
  key: string,
): string | null {
  const value = record[key];
  return typeof value === 'string' && value.trim().length > 0 ? value : null;
}

function normalizeTicketCategory(raw: string | undefined): SupportTicketCategory {
  const normalized = (raw ?? '').trim().toLowerCase();
  if (
    normalized === 'order' ||
    normalized === 'delivery' ||
    normalized === 'payment' ||
    normalized === 'account' ||
    normalized === 'other'
  ) {
    return normalized;
  }
  return 'other';
}

function normalizeTicketStatus(raw: string | undefined): SupportTicketStatus {
  const normalized = (raw ?? '').trim().toLowerCase();
  if (
    normalized === 'open' ||
    normalized === 'in_progress' ||
    normalized === 'waiting_for_user' ||
    normalized === 'resolved' ||
    normalized === 'closed'
  ) {
    return normalized;
  }
  return 'open';
}

function parseTicketSummary(raw: unknown): SupportTicketSummary | null {
  if (!isRecord(raw)) {
    return null;
  }

  const nestedOrder = isRecord(raw.order) ? raw.order : null;
  const id = readString(raw, 'id') ?? readString(raw, 'ticketId');
  const ticketNumber =
    readString(raw, 'ticketNumber') ??
    readString(raw, 'ticketReference') ??
    readString(raw, 'reference') ??
    id;

  if (!id || !ticketNumber) {
    return null;
  }

  return {
    id,
    ticketNumber,
    category: normalizeTicketCategory(readString(raw, 'category')),
    subject:
      readString(raw, 'subject') ??
      readString(raw, 'title') ??
      'Support request',
    status: normalizeTicketStatus(readString(raw, 'status')),
    orderId:
      readNullableString(raw, 'orderId') ??
      (nestedOrder ? readNullableString(nestedOrder, 'id') : null),
    orderNumber:
      readNullableString(raw, 'orderNumber') ??
      (nestedOrder ? readNullableString(nestedOrder, 'orderNumber') : null),
    outletName:
      readNullableString(raw, 'outletName') ??
      (nestedOrder ? readNullableString(nestedOrder, 'outletName') : null),
    updatedAt:
      readString(raw, 'updatedAt') ??
      readString(raw, 'createdAt') ??
      '',
    summaryLine:
      readNullableString(raw, 'summaryLine') ??
      readNullableString(raw, 'statusNote'),
  };
}

/**
 * Documented endpoint: GET /api/v1/customer/support/tickets?cursor&limit
 */
export async function fetchSupportTicketsPage(params: {
  cursor?: string | null;
  limit?: number;
} = {}): Promise<SupportTicketPage> {
  if (!hasSupportAccessToken()) {
    throw new LahmApiError({
      code: 'UNAUTHORIZED',
      message: 'Sign in required to view support requests.',
      status: 401,
    });
  }

  const queryParams: Record<string, string | number> = {
    limit: params.limit ?? 20,
  };
  if (params.cursor) {
    queryParams.cursor = params.cursor;
  }

  const envelope = await requestApiData<unknown>(supportApiClient, {
    method: 'GET',
    url: '/api/v1/customer/support/tickets',
    params: queryParams,
  });

  let rawItems: unknown[];
  if (Array.isArray(envelope.data)) {
    rawItems = envelope.data;
  } else if (isRecord(envelope.data) && Array.isArray(envelope.data.tickets)) {
    rawItems = envelope.data.tickets;
  } else if (isRecord(envelope.data) && Array.isArray(envelope.data.items)) {
    rawItems = envelope.data.items;
  } else {
    throw new LahmApiError({
      code: 'INVALID_RESPONSE',
      message: 'Unexpected support tickets response from the server.',
    });
  }

  const items = rawItems
    .map(parseTicketSummary)
    .filter((entry): entry is SupportTicketSummary => entry !== null);

  const nextCursor = envelope.meta?.pagination?.nextCursor ?? null;
  const hasMore = Boolean(envelope.meta?.pagination?.hasMore && nextCursor);

  return {
    items,
    nextCursor,
    hasMore,
  };
}

/**
 * Documented endpoint: POST /api/v1/customer/support/tickets
 */
export async function createSupportTicket(
  payload: CreateSupportTicketPayload,
  idempotencyKey: string,
): Promise<SupportTicketSummary> {
  if (!hasSupportAccessToken()) {
    throw new LahmApiError({
      code: 'UNAUTHORIZED',
      message: 'Sign in required to create a support request.',
      status: 401,
    });
  }

  const envelope = await requestApiData<unknown>(supportApiClient, {
    method: 'POST',
    url: '/api/v1/customer/support/tickets',
    headers: {
      'Idempotency-Key': idempotencyKey,
    },
    data: {
      category: payload.category,
      subject: payload.subject,
      message: payload.message,
      ...(payload.orderId ? { orderId: payload.orderId } : {}),
      ...(payload.attachmentAssetIds && payload.attachmentAssetIds.length > 0
        ? { attachmentAssetIds: payload.attachmentAssetIds }
        : {}),
    },
  });

  const parsed = parseTicketSummary(
    isRecord(envelope.data) && isRecord(envelope.data.ticket)
      ? envelope.data.ticket
      : envelope.data,
  );
  if (!parsed) {
    throw new LahmApiError({
      code: 'INVALID_RESPONSE',
      message: 'Unexpected ticket creation response from the server.',
    });
  }
  return parsed;
}

function readOptionalBoolean(
  record: Record<string, unknown>,
  key: string,
): boolean | undefined {
  const value = record[key];
  return typeof value === 'boolean' ? value : undefined;
}

function normalizeDestinationType(raw: string | undefined): RefundDestinationType {
  const normalized = (raw ?? '').trim().toLowerCase();
  if (normalized === 'bank_account' || normalized === 'bank') {
    return 'bank_account';
  }
  return 'upi_id';
}

function parseRefundDestination(raw: unknown): RefundDestinationItem | null {
  if (!isRecord(raw)) {
    return null;
  }

  const id = readString(raw, 'id') ?? readString(raw, 'destinationId');
  const maskedValue =
    readString(raw, 'maskedValue') ??
    readString(raw, 'maskedIdentifier') ??
    readString(raw, 'displayValue');

  if (!id || !maskedValue) {
    return null;
  }

  return {
    id,
    destinationType: normalizeDestinationType(
      readString(raw, 'destinationType') ?? readString(raw, 'type'),
    ),
    maskedValue,
    verificationStatus:
      readString(raw, 'verificationStatus') ??
      readString(raw, 'status') ??
      'verified',
    isDefault: readOptionalBoolean(raw, 'isDefault') ?? false,
    accountHolderName: readNullableString(raw, 'accountHolderName'),
  };
}

/**
 * Documented endpoint: GET /api/v1/customer/refund-destinations
 */
export async function fetchRefundDestinations(): Promise<RefundDestinationItem[]> {
  if (!hasSupportAccessToken()) {
    throw new LahmApiError({
      code: 'UNAUTHORIZED',
      message: 'Sign in required to view refund destinations.',
      status: 401,
    });
  }

  const envelope = await requestApiData<unknown>(supportApiClient, {
    method: 'GET',
    url: '/api/v1/customer/refund-destinations',
  });

  const rawItems = Array.isArray(envelope.data)
    ? envelope.data
    : isRecord(envelope.data) && Array.isArray(envelope.data.destinations)
      ? envelope.data.destinations
      : isRecord(envelope.data) && Array.isArray(envelope.data.items)
        ? envelope.data.items
        : null;

  if (!rawItems) {
    throw new LahmApiError({
      code: 'INVALID_RESPONSE',
      message: 'Unexpected refund destinations response from the server.',
    });
  }

  return rawItems
    .map(parseRefundDestination)
    .filter((entry): entry is RefundDestinationItem => entry !== null);
}

/**
 * Documented endpoint: POST /api/v1/customer/refund-destinations
 * Creates a new immutable destination version (never overwrites existing rows).
 */
export async function createRefundDestination(
  payload: NewRefundDestinationPayload,
  idempotencyKey: string,
): Promise<RefundDestinationItem> {
  if (!hasSupportAccessToken()) {
    throw new LahmApiError({
      code: 'UNAUTHORIZED',
      message: 'Sign in required to save a refund destination.',
      status: 401,
    });
  }

  const envelope = await requestApiData<unknown>(supportApiClient, {
    method: 'POST',
    url: '/api/v1/customer/refund-destinations',
    headers: {
      'Idempotency-Key': idempotencyKey,
    },
    data: {
      destinationType: payload.destinationType,
      accountHolderName: payload.accountHolderName,
      ...(payload.destinationType === 'upi_id'
        ? { upiId: payload.upiId }
        : {
            accountNumber: payload.accountNumber,
            ifscCode: payload.ifscCode,
          }),
    },
  });

  const parsed = parseRefundDestination(
    isRecord(envelope.data) && isRecord(envelope.data.destination)
      ? envelope.data.destination
      : envelope.data,
  );
  if (!parsed) {
    throw new LahmApiError({
      code: 'INVALID_RESPONSE',
      message: 'Unexpected refund destination response from the server.',
    });
  }
  return parsed;
}

function parseSubmitIssueResult(
  rawPayload: unknown,
  kind: SubmitIssueResult['kind'],
): SubmitIssueResult {
  const raw = isRecord(rawPayload)
    ? isRecord(rawPayload.request)
      ? rawPayload.request
      : isRecord(rawPayload.returnRequest)
        ? rawPayload.returnRequest
        : rawPayload
    : null;

  const rawCode = raw
    ? readString(raw, 'referenceCode') ??
      readString(raw, 'returnNumber') ??
      readString(raw, 'ticketNumber') ??
      readString(raw, 'id')
    : undefined;

  const formattedRef = rawCode
    ? rawCode.startsWith('#')
      ? rawCode
      : `#${rawCode}`
    : kind === 'return'
      ? '#RET'
      : '#SUP';

  const ticketId = raw
    ? readNullableString(raw, 'supportTicketId') ??
      readNullableString(raw, 'ticketId') ??
      (kind === 'ticket' ? readNullableString(raw, 'id') : null)
    : null;

  return {
    referenceCode: formattedRef,
    ticketId,
    kind,
    message:
      (raw ? readNullableString(raw, 'message') : null) ??
      'Our team will review your request. You will be asked to confirm before the issue is closed.',
  };
}

/**
 * Documented endpoint: POST /api/v1/customer/orders/{orderId}/refund-evidence
 */
export async function submitOrderRefundEvidence(
  orderId: string,
  payload: SubmitRefundEvidencePayload,
  idempotencyKey: string,
): Promise<SubmitIssueResult> {
  if (!hasSupportAccessToken()) {
    throw new LahmApiError({
      code: 'UNAUTHORIZED',
      message: 'Sign in required to submit an order issue.',
      status: 401,
    });
  }

  const envelope = await requestApiData<unknown>(supportApiClient, {
    method: 'POST',
    url: `/api/v1/customer/orders/${encodeURIComponent(orderId)}/refund-evidence`,
    headers: {
      'Idempotency-Key': idempotencyKey,
    },
    data: payload,
  });

  return parseSubmitIssueResult(envelope.data, 'issue');
}

/**
 * Documented endpoint: POST /api/v1/customer/orders/{orderId}/returns
 */
export async function submitClothingReturn(
  orderId: string,
  payload: SubmitClothingReturnPayload,
  idempotencyKey: string,
): Promise<SubmitIssueResult> {
  if (!hasSupportAccessToken()) {
    throw new LahmApiError({
      code: 'UNAUTHORIZED',
      message: 'Sign in required to submit a return request.',
      status: 401,
    });
  }

  const envelope = await requestApiData<unknown>(supportApiClient, {
    method: 'POST',
    url: `/api/v1/customer/orders/${encodeURIComponent(orderId)}/returns`,
    headers: {
      'Idempotency-Key': idempotencyKey,
    },
    data: payload,
  });

  return parseSubmitIssueResult(envelope.data, 'return');
}

function parseAttachment(raw: unknown): SupportAttachment | null {
  if (!isRecord(raw)) {
    return null;
  }
  const id = readString(raw, 'id') ?? readString(raw, 'fileAssetId');
  const url =
    readNullableString(raw, 'url') ??
    readNullableString(raw, 'signedUrl') ??
    readNullableString(raw, 'downloadUrl') ??
    readNullableString(raw, 'previewUrl');
  if (!id && !url) {
    return null;
  }
  return {
    id: id ?? url ?? 'attachment',
    url,
    fileName:
      readNullableString(raw, 'fileName') ??
      readNullableString(raw, 'originalFilename') ??
      readNullableString(raw, 'name'),
    mimeType: readNullableString(raw, 'mimeType'),
    createdAt: readNullableString(raw, 'createdAt'),
  };
}

function parseAttachmentList(raw: unknown): SupportAttachment[] {
  if (!Array.isArray(raw)) {
    return [];
  }
  const items: SupportAttachment[] = [];
  for (const entry of raw) {
    const parsed = parseAttachment(entry);
    if (parsed) {
      items.push(parsed);
    }
  }
  return items;
}

function normalizeMessageSenderType(raw: string | undefined): SupportMessageSenderType {
  const normalized = (raw ?? '').trim().toLowerCase();
  if (
    normalized === 'customer' ||
    normalized === 'user' ||
    normalized === 'buyer'
  ) {
    return 'customer';
  }
  if (normalized === 'system') {
    return 'system';
  }
  return 'support';
}

function parseSupportMessage(raw: unknown): SupportMessageItem | null {
  if (!isRecord(raw)) {
    return null;
  }
  const id = readString(raw, 'id') ?? readString(raw, 'messageId');
  const body =
    readString(raw, 'body') ??
    readString(raw, 'message') ??
    readString(raw, 'content');
  if (!id || !body) {
    return null;
  }
  const senderRecord = isRecord(raw.sender) ? raw.sender : null;
  const senderType = normalizeMessageSenderType(
    readString(raw, 'senderType') ??
      readString(raw, 'authorRole') ??
      readString(raw, 'senderRole') ??
      (senderRecord ? readString(senderRecord, 'role') : undefined),
  );
  const senderName =
    readNullableString(raw, 'senderName') ??
    readNullableString(raw, 'authorName') ??
    (senderRecord ? readNullableString(senderRecord, 'name') : null);

  return {
    id,
    senderType,
    senderName,
    body,
    createdAt:
      readString(raw, 'createdAt') ??
      readString(raw, 'sentAt') ??
      readString(raw, 'updatedAt') ??
      '',
    attachments: parseAttachmentList(raw.attachments),
  };
}

function parseSupportContact(raw: unknown): SupportContactInfo | null {
  if (!isRecord(raw)) {
    return null;
  }
  const phone =
    readNullableString(raw, 'phone') ??
    readNullableString(raw, 'supportPhone') ??
    readNullableString(raw, 'tel');
  const email =
    readNullableString(raw, 'email') ??
    readNullableString(raw, 'supportEmail');
  if (!phone && !email) {
    return null;
  }
  return { phone, email };
}

function parseTicketDetail(rawPayload: unknown): SupportTicketDetail | null {
  const raw = isRecord(rawPayload)
    ? isRecord(rawPayload.ticket)
      ? rawPayload.ticket
      : rawPayload
    : null;
  if (!raw) {
    return null;
  }

  const summary = parseTicketSummary(raw);
  if (!summary) {
    return null;
  }

  const nestedOrder = isRecord(raw.order) ? raw.order : null;
  const rawMessages = Array.isArray(raw.messages) ? raw.messages : [];
  const parsedMessages: SupportMessageItem[] = [];
  for (const entry of rawMessages) {
    const parsed = parseSupportMessage(entry);
    if (parsed) {
      parsedMessages.push(parsed);
    }
  }

  const description =
    readString(raw, 'description') ??
    readString(raw, 'details') ??
    readString(raw, 'initialMessage') ??
    summary.summaryLine ??
    summary.subject;

  return {
    id: summary.id,
    ticketNumber: summary.ticketNumber,
    category: summary.category,
    subject: summary.subject,
    description,
    status: summary.status,
    orderId: summary.orderId,
    orderNumber: summary.orderNumber,
    outletName: summary.outletName,
    affectedItemSummary:
      readNullableString(raw, 'affectedItemSummary') ??
      readNullableString(raw, 'itemSummary') ??
      (nestedOrder ? readNullableString(nestedOrder, 'itemSummary') : null),
    createdAt: readString(raw, 'createdAt') ?? summary.updatedAt,
    updatedAt: summary.updatedAt || readString(raw, 'createdAt') || '',
    resolvedAt: readNullableString(raw, 'resolvedAt'),
    closedAt: readNullableString(raw, 'closedAt'),
    resolutionSummary:
      readNullableString(raw, 'resolutionSummary') ??
      readNullableString(raw, 'resolutionNote'),
    attachments: parseAttachmentList(raw.attachments ?? raw.evidenceAttachments),
    supportContact: parseSupportContact(
      raw.supportContact ?? raw.contact ?? raw.helpContact,
    ),
    messages: parsedMessages,
  };
}

/**
 * Documented endpoint: GET /api/v1/customer/support/tickets/{ticketId}
 */
export async function fetchSupportTicketDetail(
  ticketId: string,
): Promise<SupportTicketDetail> {
  if (!hasSupportAccessToken()) {
    throw new LahmApiError({
      code: 'UNAUTHORIZED',
      message: 'Sign in required to view support request details.',
      status: 401,
    });
  }

  const envelope = await requestApiData<unknown>(supportApiClient, {
    method: 'GET',
    url: `/api/v1/customer/support/tickets/${encodeURIComponent(ticketId)}`,
  });

  const parsed = parseTicketDetail(envelope.data);
  if (!parsed) {
    throw new LahmApiError({
      code: 'INVALID_RESPONSE',
      message: 'Unexpected support ticket response from the server.',
    });
  }
  return parsed;
}

/**
 * Documented endpoint: GET /api/v1/customer/support/tickets/{ticketId}/messages
 */
export async function fetchSupportTicketMessages(
  ticketId: string,
): Promise<SupportMessageItem[]> {
  if (!hasSupportAccessToken()) {
    throw new LahmApiError({
      code: 'UNAUTHORIZED',
      message: 'Sign in required to view support messages.',
      status: 401,
    });
  }

  const envelope = await requestApiData<unknown>(supportApiClient, {
    method: 'GET',
    url: `/api/v1/customer/support/tickets/${encodeURIComponent(ticketId)}/messages`,
  });

  let rawItems: unknown[];
  if (Array.isArray(envelope.data)) {
    rawItems = envelope.data;
  } else if (isRecord(envelope.data) && Array.isArray(envelope.data.items)) {
    rawItems = envelope.data.items;
  } else if (isRecord(envelope.data) && Array.isArray(envelope.data.messages)) {
    rawItems = envelope.data.messages;
  } else {
    throw new LahmApiError({
      code: 'INVALID_RESPONSE',
      message: 'Unexpected support messages response from the server.',
    });
  }

  const messages: SupportMessageItem[] = [];
  for (const item of rawItems) {
    const parsed = parseSupportMessage(item);
    if (parsed) {
      messages.push(parsed);
    }
  }
  return messages;
}

/**
 * Documented endpoint: POST /api/v1/customer/support/tickets/{ticketId}/messages
 */
export async function sendSupportTicketMessage(
  ticketId: string,
  payload: SendTicketMessagePayload,
  idempotencyKey: string,
): Promise<SupportMessageItem> {
  if (!hasSupportAccessToken()) {
    throw new LahmApiError({
      code: 'UNAUTHORIZED',
      message: 'Sign in required to send a reply.',
      status: 401,
    });
  }

  const envelope = await requestApiData<unknown>(supportApiClient, {
    method: 'POST',
    url: `/api/v1/customer/support/tickets/${encodeURIComponent(ticketId)}/messages`,
    headers: {
      'Idempotency-Key': idempotencyKey,
    },
    data: payload,
  });

  const rawItem =
    isRecord(envelope.data) && isRecord(envelope.data.message)
      ? envelope.data.message
      : envelope.data;

  const parsed = parseSupportMessage(rawItem);
  if (!parsed) {
    throw new LahmApiError({
      code: 'INVALID_RESPONSE',
      message: 'Unexpected message reply response from the server.',
    });
  }
  return parsed;
}

/**
 * Documented endpoint: POST /api/v1/customer/support/tickets/{ticketId}/confirm-resolution
 */
export async function confirmTicketResolution(
  ticketId: string,
  idempotencyKey: string,
): Promise<SupportTicketDetail | null> {
  if (!hasSupportAccessToken()) {
    throw new LahmApiError({
      code: 'UNAUTHORIZED',
      message: 'Sign in required to confirm resolution.',
      status: 401,
    });
  }

  const envelope = await requestApiData<unknown>(supportApiClient, {
    method: 'POST',
    url: `/api/v1/customer/support/tickets/${encodeURIComponent(ticketId)}/confirm-resolution`,
    headers: {
      'Idempotency-Key': idempotencyKey,
    },
  });

  return parseTicketDetail(envelope.data);
}

/**
 * Documented endpoint: POST /api/v1/customer/support/tickets/{ticketId}/reopen
 */
export async function reopenSupportTicket(
  ticketId: string,
  reason: string,
  idempotencyKey: string,
): Promise<SupportTicketDetail | null> {
  if (!hasSupportAccessToken()) {
    throw new LahmApiError({
      code: 'UNAUTHORIZED',
      message: 'Sign in required to reopen an issue.',
      status: 401,
    });
  }

  const envelope = await requestApiData<unknown>(supportApiClient, {
    method: 'POST',
    url: `/api/v1/customer/support/tickets/${encodeURIComponent(ticketId)}/reopen`,
    headers: {
      'Idempotency-Key': idempotencyKey,
    },
    data: { reason },
  });

  return parseTicketDetail(envelope.data);
}
