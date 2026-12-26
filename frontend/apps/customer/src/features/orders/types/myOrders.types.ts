import type { LahmStatusTone } from '@lahm/ui';
import { formatOrderReference } from './orderResult.types';

export { formatOrderReference };

export type OrderListCategory = 'FOOD' | 'MEAT' | 'CLOTHING' | string;

export type OrderSectionKind = 'ongoing' | 'past';

export type OrderListStatusDisplay = {
  label: string;
  tone: LahmStatusTone;
  section: OrderSectionKind;
  isCancelledVisual: boolean;
};

export type CustomerOrderListItem = {
  id: string;
  orderNumber: string;
  outletId: string | null;
  outletName: string;
  category: OrderListCategory;
  itemCount: number | null;
  paymentMethod: string;
  grandTotal: string | number;
  currencyCode: string;
  status: string;
  cancelledBy: string | null;
  createdAt: string;
};

export type CustomerOrderListPage = {
  items: CustomerOrderListItem[];
  nextCursor: string | null;
  hasMore: boolean;
};

export type FetchCustomerOrdersParams = {
  cursor?: string | null;
  limit?: number;
};

function toReadableStatusLabel(rawStatus: string): string {
  const trimmed = rawStatus.trim();
  if (!trimmed) {
    return 'Order update';
  }
  const words = trimmed.replace(/_/g, ' ').toLowerCase().split(/\s+/);
  return words
    .map((word) => (word.length > 0 ? word[0].toUpperCase() + word.slice(1) : ''))
    .join(' ');
}

export function mapOrderStatusDisplay(
  status: string,
  cancelledBy?: string | null,
): OrderListStatusDisplay {
  const normalizedStatus = status.trim().toUpperCase();
  const normalizedCancelledBy = (cancelledBy ?? '').trim().toUpperCase();

  if (
    normalizedStatus === 'CANCELLED_BY_MERCHANT' ||
    (normalizedStatus === 'CANCELLED' && normalizedCancelledBy === 'MERCHANT')
  ) {
    return {
      label: 'Cancelled by Merchant',
      tone: 'neutral',
      section: 'past',
      isCancelledVisual: true,
    };
  }

  switch (normalizedStatus) {
    case 'PENDING_MERCHANT_CONFIRMATION':
    case 'AWAITING_MERCHANT_CONFIRMATION':
    case 'PLACED':
    case 'CREATED':
    case 'PENDING':
      return {
        label: 'Awaiting response',
        tone: 'warning',
        section: 'ongoing',
        isCancelledVisual: false,
      };
    case 'PARTIAL_FULFILMENT_PROPOSED':
    case 'FULFILMENT_PROPOSAL_PENDING':
      return {
        label: 'Proposal pending',
        tone: 'warning',
        section: 'ongoing',
        isCancelledVisual: false,
      };
    case 'CONFIRMED':
    case 'ACCEPTED':
    case 'MERCHANT_ACCEPTED':
      return {
        label: 'Accepted by outlet',
        tone: 'info',
        section: 'ongoing',
        isCancelledVisual: false,
      };
    case 'PREPARING':
    case 'PACKING':
    case 'IN_PREPARATION':
      return {
        label: 'Being prepared',
        tone: 'info',
        section: 'ongoing',
        isCancelledVisual: false,
      };
    case 'READY_FOR_PICKUP':
    case 'READY':
      return {
        label: 'Ready for pickup',
        tone: 'info',
        section: 'ongoing',
        isCancelledVisual: false,
      };
    case 'PARTNER_ASSIGNED':
    case 'DELIVERY_PARTNER_ASSIGNED':
    case 'ASSIGNED':
      return {
        label: 'Partner assigned',
        tone: 'info',
        section: 'ongoing',
        isCancelledVisual: false,
      };
    case 'PICKED_UP':
    case 'OUT_FOR_DELIVERY':
    case 'IN_TRANSIT':
    case 'DISPATCHED':
      return {
        label: 'Out for delivery',
        tone: 'info',
        section: 'ongoing',
        isCancelledVisual: false,
      };
    case 'DELIVERED':
    case 'COMPLETED':
      return {
        label: 'Delivered',
        tone: 'success',
        section: 'past',
        isCancelledVisual: false,
      };
    case 'CANCELLED':
    case 'CANCELLED_BY_CUSTOMER':
    case 'CUSTOMER_CANCELLED':
      return {
        label: 'Cancelled',
        tone: 'neutral',
        section: 'past',
        isCancelledVisual: true,
      };
    case 'MERCHANT_REJECTED':
    case 'REJECTED':
      return {
        label: 'Rejected',
        tone: 'neutral',
        section: 'past',
        isCancelledVisual: true,
      };
    case 'EXPIRED':
    case 'TIMED_OUT':
    case 'AUTO_EXPIRED':
      return {
        label: 'Timed out',
        tone: 'neutral',
        section: 'past',
        isCancelledVisual: true,
      };
    case 'FAILED':
    case 'PAYMENT_FAILED':
      return {
        label: 'Failed',
        tone: 'error',
        section: 'past',
        isCancelledVisual: true,
      };
    default:
      return {
        label: toReadableStatusLabel(status),
        tone: 'neutral',
        section: 'past',
        isCancelledVisual: normalizedStatus.includes('CANCEL'),
      };
  }
}

export function formatOrderItemCount(count: number | null): string | null {
  if (count === null || !Number.isFinite(count)) {
    return null;
  }
  const safeCount = Math.max(0, Math.floor(count));
  return safeCount === 1 ? '1 item' : `${safeCount} items`;
}

export function formatOrderCategory(category: string): string {
  const normalized = category.trim().toUpperCase();
  switch (normalized) {
    case 'FOOD':
      return 'Food';
    case 'MEAT':
      return 'Meat';
    case 'CLOTHING':
      return 'Clothing';
    default: {
      const trimmed = category.trim();
      if (!trimmed) {
        return 'Order';
      }
      return trimmed[0].toUpperCase() + trimmed.slice(1).toLowerCase();
    }
  }
}

export function formatOrderPaymentMethodShort(method: string): string {
  const normalized = method.trim().toUpperCase();
  if (!normalized || normalized === 'CASH_ON_DELIVERY' || normalized === 'COD') {
    return 'COD';
  }
  if (normalized === 'UPI') {
    return 'UPI';
  }
  return normalized;
}

export function formatOrderTimestamp(
  iso: string,
  section: OrderSectionKind,
  now: Date = new Date(),
): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return iso.trim() || 'Recent';
  }

  const isSameDay =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();

  if (section === 'ongoing' && isSameDay) {
    const timeLabel = new Intl.DateTimeFormat('en-IN', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    })
      .format(date)
      .replace(/\s?(am|pm)$/i, (match) => match.toUpperCase());

    return `Today, ${timeLabel}`;
  }

  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}
