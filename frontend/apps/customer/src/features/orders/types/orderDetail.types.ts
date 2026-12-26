import {
  formatOrderCategory,
  formatOrderItemCount,
  formatOrderPaymentMethodShort,
  formatOrderReference,
  mapOrderStatusDisplay,
} from './myOrders.types';

export {
  formatOrderCategory,
  formatOrderItemCount,
  formatOrderPaymentMethodShort,
  formatOrderReference,
  mapOrderStatusDisplay,
};

export type OrderDetailCustomizationSnapshot = {
  groupName: string;
  optionName: string;
  priceDelta: string | number | null;
};

export type OrderDetailItemSnapshot = {
  id: string;
  outletProductId: string | null;
  productId: string | null;
  productName: string;
  variantName: string | null;
  imageUrl: string | null;
  quantity: number;
  fulfillableQuantity: number | null;
  unavailableQuantity: number | null;
  unitPrice: string | number;
  lineTotal: string | number;
  customizations: OrderDetailCustomizationSnapshot[];
};

export type OrderDetailAddressSnapshot = {
  label: string | null;
  recipientName: string | null;
  addressLine1: string;
  addressLine2: string | null;
  landmark: string | null;
  locality: string | null;
  city: string | null;
  postalCode: string | null;
};

export type OrderDetailOutletSnapshot = {
  id: string | null;
  name: string;
  category: string;
  locality: string | null;
  city: string | null;
};

export type OrderDetailPartnerSummary = {
  name: string;
  verified: boolean;
  vehicleLabel: string | null;
};

export type OrderPendingProposalSummary = {
  proposalId: string | null;
  message: string | null;
  expiresAt: string | null;
};

export type OrderEligibleActions = {
  canCancel: boolean;
  canTrack: boolean;
  canRespondToProposal: boolean;
  canReportIssue: boolean;
  canRequestReturn: boolean;
};

export type OrderTimelineStep = {
  key: string;
  label: string;
  timestamp: string | null;
  completed: boolean;
  current: boolean;
};

export type CustomerOrderDetail = {
  id: string;
  orderNumber: string;
  status: string;
  placedAt: string;
  deliveredAt: string | null;
  cancelledAt: string | null;
  cancelledBy: string | null;
  cancellationReason: string | null;
  isDelayed: boolean;
  delayMessage: string | null;
  outlet: OrderDetailOutletSnapshot;
  deliveryAddress: OrderDetailAddressSnapshot;
  assignedPartner: OrderDetailPartnerSummary | null;
  deliveryOtp: string | null;
  items: OrderDetailItemSnapshot[];
  itemSubtotal: string | number;
  deliveryFee: string | number | null;
  taxTotal: string | number | null;
  discountTotal: string | number | null;
  grandTotal: string | number;
  currencyCode: string;
  paymentMethod: string;
  paymentStatus: string | null;
  pendingProposal: OrderPendingProposalSummary | null;
  eligibleActions: OrderEligibleActions;
  timeline: OrderTimelineStep[];
};

export function isOngoingOrderStatus(
  status: string,
  cancelledBy?: string | null,
): boolean {
  return mapOrderStatusDisplay(status, cancelledBy).section === 'ongoing';
}

export function isPreAcceptanceCancelStatus(status: string): boolean {
  const normalized = status.trim().toUpperCase();
  return (
    normalized === 'PENDING_MERCHANT_CONFIRMATION' ||
    normalized === 'AWAITING_MERCHANT_CONFIRMATION' ||
    normalized === 'PLACED' ||
    normalized === 'CREATED' ||
    normalized === 'PENDING'
  );
}

export function isPostPickupPreDeliveryStatus(status: string): boolean {
  const normalized = status.trim().toUpperCase();
  return (
    normalized === 'PICKED_UP' ||
    normalized === 'OUT_FOR_DELIVERY' ||
    normalized === 'IN_TRANSIT' ||
    normalized === 'DISPATCHED'
  );
}

export function isDeliveredOrderStatus(status: string): boolean {
  const normalized = status.trim().toUpperCase();
  return normalized === 'DELIVERED' || normalized === 'COMPLETED';
}

export function isCancelledOrderStatus(
  status: string,
  cancelledBy?: string | null,
): boolean {
  return mapOrderStatusDisplay(status, cancelledBy).isCancelledVisual;
}

export function formatDetailDateTime(
  iso: string | null | undefined,
  now: Date = new Date(),
): string {
  if (!iso) {
    return 'Recent';
  }
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return iso.trim() || 'Recent';
  }

  const timeLabel = new Intl.DateTimeFormat('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  })
    .format(date)
    .replace(/\s?(am|pm)$/i, (match) => match.toUpperCase());

  const isSameDay =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();

  if (isSameDay) {
    return `Today, ${timeLabel}`;
  }

  const dateLabel = new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);

  return `${dateLabel}, ${timeLabel}`;
}

export function formatOrderStageSummary(
  status: string,
  cancelledBy?: string | null,
): string {
  const normalized = status.trim().toUpperCase();
  const normalizedCancelledBy = (cancelledBy ?? '').trim().toUpperCase();

  if (
    normalized === 'CANCELLED_BY_MERCHANT' ||
    (normalized === 'CANCELLED' && normalizedCancelledBy === 'MERCHANT')
  ) {
    return 'Cancelled by Merchant';
  }

  switch (normalized) {
    case 'PENDING_MERCHANT_CONFIRMATION':
    case 'AWAITING_MERCHANT_CONFIRMATION':
    case 'PLACED':
    case 'CREATED':
    case 'PENDING':
      return 'Waiting for outlet acceptance';
    case 'PARTIAL_FULFILMENT_PROPOSED':
    case 'FULFILMENT_PROPOSAL_PENDING':
      return 'Outlet proposed an item availability update';
    case 'CONFIRMED':
    case 'ACCEPTED':
    case 'MERCHANT_ACCEPTED':
      return 'Outlet accepted your order';
    case 'PREPARING':
    case 'PACKING':
    case 'IN_PREPARATION':
      return 'Outlet is preparing your order';
    case 'READY_FOR_PICKUP':
    case 'READY':
      return 'Ready and waiting for delivery partner';
    case 'PARTNER_ASSIGNED':
    case 'DELIVERY_PARTNER_ASSIGNED':
    case 'ASSIGNED':
      return 'Heading to outlet for pickup';
    case 'PICKED_UP':
    case 'OUT_FOR_DELIVERY':
    case 'IN_TRANSIT':
    case 'DISPATCHED':
      return 'Partner on the way';
    case 'DELIVERED':
    case 'COMPLETED':
      return 'Order completed';
    case 'CANCELLED':
    case 'CANCELLED_BY_CUSTOMER':
    case 'CUSTOMER_CANCELLED':
      return 'Order cancelled';
    case 'MERCHANT_REJECTED':
    case 'REJECTED':
      return 'Order rejected by outlet';
    case 'EXPIRED':
    case 'TIMED_OUT':
    case 'AUTO_EXPIRED':
      return 'Order timed out awaiting confirmation';
    case 'FAILED':
    case 'PAYMENT_FAILED':
      return 'Order could not be completed';
    default:
      return mapOrderStatusDisplay(status, cancelledBy).label;
  }
}

export function formatAddressSnapshotLines(
  address: OrderDetailAddressSnapshot,
): string {
  return [
    address.addressLine1,
    address.addressLine2,
    address.landmark,
    address.locality,
    address.city && address.postalCode
      ? `${address.city} ${address.postalCode}`
      : address.city ?? address.postalCode,
  ]
    .filter((part): part is string => typeof part === 'string' && part.trim().length > 0)
    .join(', ');
}
