import type { SupportTicketCategory } from './support.types';

export type ReportFlowMode = 'food' | 'clothing' | 'general';

export type EvidenceUploadStatus = 'uploading' | 'uploaded' | 'failed';

export type EvidenceUploadPurpose =
  | 'refund_evidence'
  | 'return_evidence'
  | 'support_attachment';

export type EvidencePhotoItem = {
  localId: string;
  localUri: string;
  fileName: string;
  mimeType: string;
  fileSize: number | null;
  status: EvidenceUploadStatus;
  fileAssetId: string | null;
  errorMessage: string | null;
};

export type RefundDestinationType = 'upi_id' | 'bank_account';

export type RefundDestinationItem = {
  id: string;
  destinationType: RefundDestinationType;
  maskedValue: string;
  verificationStatus: string;
  isDefault: boolean;
  accountHolderName: string | null;
};

export type NewRefundDestinationPayload = {
  destinationType: RefundDestinationType;
  accountHolderName: string;
  upiId?: string;
  accountNumber?: string;
  ifscCode?: string;
};

export type SubmitRefundEvidencePayload = {
  itemIds: string[];
  category: string;
  description: string;
  evidenceAssetIds: string[];
  refundDestinationId?: string;
};

export type SubmitClothingReturnItem = {
  orderItemId: string;
  quantity: number;
};

export type SubmitClothingReturnPayload = {
  items: SubmitClothingReturnItem[];
  reasonCode: string;
  description: string;
  evidenceAssetIds: string[];
  refundDestinationId?: string;
};

export type SubmitIssueResult = {
  referenceCode: string;
  ticketId?: string | null;
  kind: 'issue' | 'return' | 'ticket';
  message: string;
};

export type ReportReasonOption = {
  code: string;
  label: string;
  ticketCategory?: SupportTicketCategory;
};

export const FOOD_ISSUE_REASONS: readonly ReportReasonOption[] = [
  {
    code: 'missing_or_wrong_item',
    label: 'Order Issue — Missing or wrong item',
    ticketCategory: 'order',
  },
  {
    code: 'packaging_or_quality',
    label: 'Order Issue — Packaging or quality concern',
    ticketCategory: 'order',
  },
  {
    code: 'delivery_handover_delay',
    label: 'Delivery Issue — Handover or delay',
    ticketCategory: 'delivery',
  },
  {
    code: 'payment_collection_refund',
    label: 'Payment Issue — Collection or refund',
    ticketCategory: 'payment',
  },
];

export const CLOTHING_RETURN_REASONS: readonly ReportReasonOption[] = [
  {
    code: 'size_or_fit_mismatch',
    label: 'Size or fit does not match',
  },
  {
    code: 'damaged_or_defective',
    label: 'Item arrived damaged or defective',
  },
  {
    code: 'wrong_item_or_colour',
    label: 'Wrong item or colour delivered',
  },
];

export const GENERAL_SUPPORT_REASONS: readonly ReportReasonOption[] = [
  {
    code: 'account',
    label: 'Account Issue',
    ticketCategory: 'account',
  },
  {
    code: 'payment',
    label: 'Payment Issue',
    ticketCategory: 'payment',
  },
  {
    code: 'other',
    label: 'Other',
    ticketCategory: 'other',
  },
];

export function getReasonsForFlow(flow: ReportFlowMode): readonly ReportReasonOption[] {
  switch (flow) {
    case 'food':
      return FOOD_ISSUE_REASONS;
    case 'clothing':
      return CLOTHING_RETURN_REASONS;
    case 'general':
    default:
      return GENERAL_SUPPORT_REASONS;
  }
}

export function getPolicyCopyForFlow(flow: ReportFlowMode): string {
  switch (flow) {
    case 'food':
      return 'Food and meat orders are not physically returned. Share clear photo evidence for review; eligible refunds are handled after verification.';
    case 'clothing':
      return 'Clothing return requests require a reason and photos, within the one-day window (maximum 2 attempts). Subject to merchant approval.';
    case 'general':
    default:
      return 'Ask a question or report an account or payment issue. Your request remains open until you confirm it is resolved.';
  }
}

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;
const ONE_DAY_MS = 24 * 60 * 60 * 1000;

function getIstDayNumber(timestampMs: number): number {
  return Math.floor((timestampMs + IST_OFFSET_MS) / ONE_DAY_MS);
}

export function isWithinClothingReturnWindowIst(
  deliveredAtIso: string | null | undefined,
  nowMs: number = Date.now(),
): boolean {
  if (!deliveredAtIso) {
    return true;
  }
  const deliveredMs = Date.parse(deliveredAtIso);
  if (Number.isNaN(deliveredMs)) {
    return true;
  }
  const deliveredDay = getIstDayNumber(deliveredMs);
  const currentDay = getIstDayNumber(nowMs);
  return currentDay - deliveredDay <= 1;
}

export type OrderFlowEligibility = {
  canUseFoodFlow: boolean;
  canUseClothingFlow: boolean;
  isDelivered: boolean;
  orderCategoryKind: 'food' | 'clothing' | 'unknown';
  lockReason: string | null;
  clothingAttemptCount: number;
  clothingMaxAttempts: number;
};

export function evaluateOrderReportEligibility(params: {
  orderStatus: string;
  outletCategory: string;
  deliveredAt: string | null;
  canReportIssueFlag: boolean;
  canRequestReturnFlag: boolean;
  nowMs?: number;
}): OrderFlowEligibility {
  const normalizedStatus = params.orderStatus.trim().toUpperCase();
  const isDelivered =
    normalizedStatus === 'DELIVERED' || normalizedStatus === 'COMPLETED';
  const normalizedCategory = params.outletCategory.trim().toUpperCase();
  const orderCategoryKind: 'food' | 'clothing' | 'unknown' =
    normalizedCategory === 'CLOTHING'
      ? 'clothing'
      : normalizedCategory === 'FOOD' || normalizedCategory === 'MEAT'
        ? 'food'
        : 'unknown';

  if (!isDelivered) {
    return {
      canUseFoodFlow: false,
      canUseClothingFlow: false,
      isDelivered: false,
      orderCategoryKind,
      lockReason:
        'Order issues and return requests can only be submitted after delivery is completed. You can still submit a General support request below.',
      clothingAttemptCount: 0,
      clothingMaxAttempts: 2,
    };
  }

  if (orderCategoryKind === 'clothing') {
    const withinWindow = isWithinClothingReturnWindowIst(
      params.deliveredAt,
      params.nowMs,
    );
    const eligible = params.canRequestReturnFlag || params.canReportIssueFlag;

    if (!withinWindow) {
      return {
        canUseFoodFlow: false,
        canUseClothingFlow: false,
        isDelivered: true,
        orderCategoryKind,
        lockReason:
          'The 1-day return window for this delivered clothing order has closed. You can still reach our team under General support.',
        clothingAttemptCount: 1,
        clothingMaxAttempts: 2,
      };
    }

    if (!eligible) {
      return {
        canUseFoodFlow: false,
        canUseClothingFlow: false,
        isDelivered: true,
        orderCategoryKind,
        lockReason:
          'This clothing order is no longer eligible for a return request. You can submit a General support request if you need help.',
        clothingAttemptCount: 2,
        clothingMaxAttempts: 2,
      };
    }

    return {
      canUseFoodFlow: false,
      canUseClothingFlow: true,
      isDelivered: true,
      orderCategoryKind,
      lockReason: null,
      clothingAttemptCount: 1,
      clothingMaxAttempts: 2,
    };
  }

  return {
    canUseFoodFlow: true,
    canUseClothingFlow: false,
    isDelivered: true,
    orderCategoryKind,
    lockReason: null,
    clothingAttemptCount: 0,
    clothingMaxAttempts: 2,
  };
}

export function isValidIfscCode(raw: string): boolean {
  return /^[A-Z]{4}0[A-Z0-9]{6}$/.test(raw.trim().toUpperCase());
}

export function isValidUpiHandle(raw: string): boolean {
  return /^[a-zA-Z0-9._-]{2,}@[a-zA-Z0-9]{2,}$/.test(raw.trim());
}
