import type {
  OrderPlacementResult,
  PaymentMethod,
} from '../../cart/types/cart.types';

export type OrderPlacementOutcome = 'placed' | 'failed' | 'uncertain';

export type OrderPlacementContextSnapshot = {
  outletId: string;
  outletName: string;
  deliveryAddressId: string;
  deliveryAddressLabel?: string | null;
  paymentMethod: PaymentMethod;
  quoteId: string;
  cartId?: string | null;
  cartVersion: number;
  payableTotal: number;
  submittedAtIso: string;
};

export type OrderResultErrorInfo = {
  code: string;
  status?: number;
  message: string;
  requiresRequote: boolean;
};

export type CustomerOrderSummary = {
  orderId: string;
  orderNumber?: string | null;
  outletId?: string | null;
  outletName?: string | null;
  grandTotal?: number | null;
  paymentMethod?: PaymentMethod;
  status: string;
  createdAt?: string | null;
  idempotencyKey?: string | null;
  quoteId?: string | null;
};

export type PlacedOrderResultSummary = OrderPlacementResult & {
  outletName?: string | null;
  grandTotal?: number | null;
  paymentMethod?: PaymentMethod;
};

export function formatOrderReference(
  orderNumber?: string | null,
  orderId?: string | null,
): string {
  const cleanNumber = orderNumber?.trim();
  if (cleanNumber && cleanNumber.length > 0) {
    return cleanNumber.startsWith('#') ? cleanNumber : `#${cleanNumber}`;
  }
  const cleanId = orderId?.trim();
  if (cleanId && cleanId.length > 0) {
    return cleanId.startsWith('#') ? cleanId : `#${cleanId}`;
  }
  return '#—';
}

export function formatPaymentMethodDisplay(method: PaymentMethod): string {
  return method === 'UPI' ? 'UPI' : 'Cash on Delivery';
}

export function formatOrderStatusLabel(status: string): string {
  const normalized = status.trim().toUpperCase();
  switch (normalized) {
    case 'PENDING_MERCHANT_CONFIRMATION':
    case 'PLACED':
    case 'CREATED':
      return 'Awaiting outlet response';
    case 'CONFIRMED':
    case 'ACCEPTED':
      return 'Accepted by outlet';
    case 'PREPARING':
      return 'Being prepared';
    case 'READY_FOR_PICKUP':
      return 'Ready for pickup';
    case 'OUT_FOR_DELIVERY':
      return 'Out for delivery';
    case 'DELIVERED':
      return 'Delivered';
    case 'CANCELLED':
    case 'REJECTED':
      return 'Cancelled';
    default:
      return status.trim().length > 0 ? status : 'Awaiting outlet response';
  }
}
