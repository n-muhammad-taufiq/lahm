import type { LahmStatusTone } from '@lahm/ui';
import {
  formatOrderCategory,
  formatOrderItemCount,
  formatOrderReference,
  mapOrderStatusDisplay,
} from '../../orders/types/myOrders.types';
import { isDeliveredOrderStatus } from '../../orders/types/orderDetail.types';

export {
  formatOrderCategory,
  formatOrderItemCount,
  formatOrderReference,
  isDeliveredOrderStatus,
  mapOrderStatusDisplay,
};

export type SupportTicketCategory =
  | 'order'
  | 'delivery'
  | 'payment'
  | 'account'
  | 'other';

export type SupportTicketStatus =
  | 'open'
  | 'in_progress'
  | 'waiting_for_user'
  | 'resolved'
  | 'closed';

export type SupportTicketSummary = {
  id: string;
  ticketNumber: string;
  category: SupportTicketCategory;
  subject: string;
  status: SupportTicketStatus;
  orderId: string | null;
  orderNumber: string | null;
  outletName: string | null;
  updatedAt: string;
  summaryLine: string | null;
};

export type SupportTicketPage = {
  items: SupportTicketSummary[];
  nextCursor: string | null;
  hasMore: boolean;
};

export type CreateSupportTicketPayload = {
  category: SupportTicketCategory;
  subject: string;
  message: string;
  orderId?: string;
  attachmentAssetIds?: string[];
};

export type SupportTopicItem = {
  key: 'order' | 'delivery' | 'payment' | 'account_other';
  category: SupportTicketCategory;
  title: string;
  description: string;
  iconName:
    | 'receipt-outline'
    | 'car-outline'
    | 'card-outline'
    | 'person-circle-outline';
};

export const SUPPORT_TOPICS: readonly SupportTopicItem[] = [
  {
    key: 'order',
    category: 'order',
    title: 'Order Issue',
    description: 'Missing, damaged, or wrong items; clothing returns',
    iconName: 'receipt-outline',
  },
  {
    key: 'delivery',
    category: 'delivery',
    title: 'Delivery Issue',
    description: 'Delayed delivery, handover, or partner concern',
    iconName: 'car-outline',
  },
  {
    key: 'payment',
    category: 'payment',
    title: 'Payment Issue',
    description: 'COD or UPI collection question, refund status',
    iconName: 'card-outline',
  },
  {
    key: 'account_other',
    category: 'account',
    title: 'Account Issue & Other',
    description: 'Profile, saved addresses, or general questions',
    iconName: 'person-circle-outline',
  },
];

export const SUPPORT_TICKET_CATEGORY_OPTIONS: readonly {
  value: SupportTicketCategory;
  label: string;
}[] = [
  { value: 'order', label: 'Order' },
  { value: 'delivery', label: 'Delivery' },
  { value: 'payment', label: 'Payment' },
  { value: 'account', label: 'Account' },
  { value: 'other', label: 'Other' },
];

export type TicketStatusDisplay = {
  label: string;
  tone: LahmStatusTone;
  requiresConfirmation: boolean;
  isClosedVisual: boolean;
};

export function mapTicketStatusDisplay(status: string): TicketStatusDisplay {
  const normalized = status.trim().toLowerCase();
  switch (normalized) {
    case 'resolved':
      return {
        label: 'Resolved',
        tone: 'success',
        requiresConfirmation: true,
        isClosedVisual: false,
      };
    case 'in_progress':
      return {
        label: 'In Progress',
        tone: 'info',
        requiresConfirmation: false,
        isClosedVisual: false,
      };
    case 'waiting_for_user':
      return {
        label: 'Waiting for you',
        tone: 'warning',
        requiresConfirmation: false,
        isClosedVisual: false,
      };
    case 'closed':
      return {
        label: 'Closed',
        tone: 'neutral',
        requiresConfirmation: false,
        isClosedVisual: true,
      };
    case 'open':
    default:
      return {
        label: 'Open',
        tone: 'info',
        requiresConfirmation: false,
        isClosedVisual: false,
      };
  }
}

export function formatTicketCategoryLabel(category: SupportTicketCategory): string {
  switch (category) {
    case 'order':
      return 'Order Issue';
    case 'delivery':
      return 'Delivery Issue';
    case 'payment':
      return 'Payment Issue';
    case 'account':
      return 'Account Issue';
    case 'other':
    default:
      return 'General Support';
  }
}

export function formatTicketReference(rawNumber: string): string {
  const trimmed = rawNumber.trim();
  if (!trimmed) {
    return '#SUP';
  }
  return trimmed.startsWith('#') ? trimmed : `#${trimmed}`;
}

export function formatSupportRelativeTime(
  iso: string | null | undefined,
  nowMs: number = Date.now(),
): string {
  if (!iso) {
    return 'Recently updated';
  }
  const timestamp = Date.parse(iso);
  if (Number.isNaN(timestamp)) {
    return iso.trim() || 'Recently updated';
  }

  const diffSeconds = Math.max(0, Math.floor((nowMs - timestamp) / 1000));
  if (diffSeconds < 60) {
    return `Updated ${diffSeconds}s ago`;
  }
  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) {
    return `Updated ${diffMinutes}m ago`;
  }
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) {
    return `Updated ${diffHours}h ago`;
  }
  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(timestamp));
}

export type SupportContextualOrder = {
  id: string;
  orderNumber: string;
  outletName: string;
  category: string;
  itemCount: number;
  grandTotal: string | number;
  status: string;
  cancelledBy: string | null;
  timestampIso: string;
};
