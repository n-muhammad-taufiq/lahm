import type {
  SupportTicketCategory,
  SupportTicketStatus,
} from './support.types';

export type SupportAttachment = {
  id: string;
  url: string | null;
  fileName: string | null;
  mimeType: string | null;
  createdAt: string | null;
};

export type SupportMessageSenderType = 'customer' | 'support' | 'system';

export type SupportMessageItem = {
  id: string;
  senderType: SupportMessageSenderType;
  senderName: string | null;
  body: string;
  createdAt: string;
  attachments: SupportAttachment[];
};

export type SupportContactInfo = {
  phone: string | null;
  email: string | null;
};

export type SupportTicketDetail = {
  id: string;
  ticketNumber: string;
  category: SupportTicketCategory;
  subject: string;
  description: string;
  status: SupportTicketStatus;
  orderId: string | null;
  orderNumber: string | null;
  outletName: string | null;
  affectedItemSummary: string | null;
  createdAt: string;
  updatedAt: string;
  resolvedAt: string | null;
  closedAt: string | null;
  resolutionSummary: string | null;
  attachments: SupportAttachment[];
  supportContact: SupportContactInfo | null;
  messages: SupportMessageItem[];
};

export type SendTicketMessagePayload = {
  message: string;
  attachmentAssetIds?: string[];
};

export type TicketStatusBannerConfig = {
  iconName:
    | 'time-outline'
    | 'hourglass-outline'
    | 'chatbubble-ellipses-outline'
    | 'checkmark-circle';
  title: string;
  description: string;
  tone: 'info' | 'warning' | 'neutral';
};

export function getTicketStatusBannerConfig(
  status: SupportTicketStatus,
): TicketStatusBannerConfig | null {
  switch (status) {
    case 'open':
      return {
        iconName: 'time-outline',
        title: 'Issue submitted — awaiting review',
        description:
          'Your request has been logged. Our support team will review your details and respond here.',
        tone: 'info',
      };
    case 'in_progress':
      return {
        iconName: 'hourglass-outline',
        title: 'Under review',
        description:
          'Lahm Support is checking this order with the outlet and delivery partner.',
        tone: 'info',
      };
    case 'waiting_for_user':
      return {
        iconName: 'chatbubble-ellipses-outline',
        title: 'Your response needed',
        description:
          'Please reply below so our support team can continue reviewing your request.',
        tone: 'warning',
      };
    case 'closed':
      return {
        iconName: 'checkmark-circle',
        title: 'Closed by customer confirmation',
        description:
          'You confirmed this issue was resolved. Closed requests remain in your history for reference.',
        tone: 'neutral',
      };
    case 'resolved':
    default:
      return null;
  }
}

export function resolveSupportContact(
  ticketContact: SupportContactInfo | null | undefined,
): SupportContactInfo {
  const backendPhone = ticketContact?.phone?.trim() || null;
  const backendEmail = ticketContact?.email?.trim() || null;
  const envPhone = process.env.EXPO_PUBLIC_SUPPORT_PHONE?.trim() || null;
  const envEmail = process.env.EXPO_PUBLIC_SUPPORT_EMAIL?.trim() || null;

  return {
    phone: backendPhone ?? envPhone,
    email: backendEmail ?? envEmail,
  };
}

export function formatTicketTimestamp(iso: string | null | undefined): string {
  if (!iso) {
    return '';
  }
  const parsed = Date.parse(iso);
  if (Number.isNaN(parsed)) {
    return iso.trim();
  }
  const date = new Date(parsed);
  const now = new Date();
  const sameDay =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();

  const timePart = new Intl.DateTimeFormat('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(date);

  if (sameDay) {
    return timePart;
  }

  const datePart = new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
  }).format(date);

  return `${datePart}, ${timePart}`;
}

export function formatSubmittedEvidenceTimestamp(
  iso: string | null | undefined,
): string {
  if (!iso) {
    return 'Submitted with request';
  }
  const formatted = formatTicketTimestamp(iso);
  if (!formatted) {
    return 'Submitted with request';
  }
  const parsed = Date.parse(iso);
  if (!Number.isNaN(parsed)) {
    const date = new Date(parsed);
    const now = new Date();
    const sameDay =
      date.getFullYear() === now.getFullYear() &&
      date.getMonth() === now.getMonth() &&
      date.getDate() === now.getDate();
    if (sameDay) {
      return `Submitted today, ${formatted}`;
    }
  }
  return `Submitted ${formatted}`;
}
