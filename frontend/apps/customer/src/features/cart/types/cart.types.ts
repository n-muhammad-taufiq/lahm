import type { LaunchCategoryName } from '../../home/types/home.types';
import type { OutletDetail, ServerCart, ServerCartItem } from '../../storefront/types/storefront.types';

export type PaymentMethod = 'COD' | 'UPI';

export type CartSyncStatus = 'local' | 'synced' | 'syncing' | 'offline';

export type CartLineValidation = {
  cartItemId: string;
  outletProductId: string;
  isAvailable: boolean;
  availableStock: number | null;
  maxOrderQty: number | null;
  minOrderQty: number | null;
  orderQtyStep: number | null;
  stockShortage: boolean;
  previousPrice: string | number | null;
  currentPrice: string | number | null;
  priceVersion: string | number | null;
  requiresPriceAck: boolean;
  shortageMessage?: string | null;
};

export type CartValidationResult = {
  valid: boolean;
  outletIsOpen?: boolean;
  outletOrderingEnabled?: boolean;
  outletStatusMessage?: string | null;
  items: CartLineValidation[];
};

export type CheckoutQuote = {
  quoteId: string;
  cartVersion: number;
  deliveryAddressId: string;
  paymentMethod: PaymentMethod;
  availableItemCount: number;
  unavailableItemCount: number;
  itemSubtotal: string | number;
  deliveryFee: string | number | null;
  taxTotal: string | number | null;
  grandTotal: string | number;
  expiresAt?: string | null;
};

export type OrderPlacementResult = {
  orderId: string;
  orderNumber?: string | null;
  status: string;
};

export type DisplayCartItem = {
  key: string;
  serverItemId?: string;
  outletProductId: string;
  productId: string;
  variantId: string;
  name: string;
  variantLabel?: string | null;
  imageUrl?: string | null;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
  isAvailable: boolean;
  minOrderQty: number;
  maxOrderQty: number | null;
  orderQtyStep: number;
  availableStock: number | null;
  stockShortage: boolean;
  shortageMessage: string | null;
  requiresPriceAck: boolean;
  previousPrice: number | null;
  priceVersion: string | number | null;
};

export type CartOutletInfo = {
  id: string;
  name: string;
  category?: LaunchCategoryName;
  isOpen: boolean;
  orderingEnabled: boolean;
  statusKnown: boolean;
  statusMessage?: string | null;
  detail?: OutletDetail | null;
};

export type CartCheckoutServerSnapshot = {
  cart: ServerCart;
  validation: CartValidationResult | null;
};

export type ServerCartLookupItem = ServerCartItem;
