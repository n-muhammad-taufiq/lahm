import type { LaunchCategoryName } from '../../home/types/home.types';

export type OutletDetail = {
  id: string;
  name: string;
  locality: string;
  category: LaunchCategoryName;
  tagline?: string | null;
  deliveryWindow?: string | null;
  imageUrl?: string | null;
  isOpen: boolean;
  orderingEnabled: boolean;
  statusMessage?: string | null;
};

export type StorefrontProduct = {
  id: string;
  productId: string;
  defaultVariantId: string;
  name: string;
  description?: string | null;
  section?: string | null;
  price: string | number;
  imageUrl?: string | null;
  isAvailable: boolean;
  isCustomizable: boolean;
  availabilityLabel?: string | null;
  minOrderQty?: string | number | null;
  maxOrderQty?: string | number | null;
  orderQtyStep?: string | number | null;
  availableStock?: string | number | null;
};

export type ServerCartItem = {
  id: string;
  outletProductId: string;
  productId: string;
  variantId: string;
  name: string;
  variantLabel?: string | null;
  imageUrl?: string | null;
  unitPrice: string | number;
  quantity: string | number;
  isAvailable: boolean;
};

export type ServerCart = {
  id?: string;
  version: number;
  outletId: string | null;
  outletName?: string | null;
  distinctItemCount: number;
  subtotal: string | number;
  items: ServerCartItem[];
};

export type StorefrontListEntry =
  | { type: 'section'; key: string; title: string }
  | {
      type: 'product';
      key: string;
      product: StorefrontProduct;
      isFirstInSection: boolean;
      isLastInSection: boolean;
    };

export function parseNumeric(
  value: string | number | null | undefined,
  fallback: number,
): number {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value;
  }
  if (typeof value === 'string' && value.trim().length > 0) {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) {
      return parsed;
    }
  }
  return fallback;
}

export function parseNullableNumeric(
  value: string | number | null | undefined,
): number | null {
  if (value === null || value === undefined) {
    return null;
  }
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value;
  }
  if (typeof value === 'string' && value.trim().length > 0) {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) {
      return parsed;
    }
  }
  return null;
}

function roundToThousandths(value: number): number {
  return Math.round(value * 1000) / 1000;
}

export function formatOrderQuantity(quantity: number): string {
  const rounded = roundToThousandths(quantity);
  if (Math.abs(rounded % 1) < Number.EPSILON) {
    return String(Math.round(rounded));
  }
  return String(rounded);
}

export type QuantityStepParams = {
  currentQty: number;
  direction: 'increment' | 'decrement';
  minOrderQty: number;
  maxOrderQty: number | null;
  orderQtyStep: number;
  availableStock: number | null;
};

/**
 * Computes next allowed quantity respecting min/max/step and stock constraints.
 * Decrementing below minOrderQty returns 0 so the item is removed immediately.
 */
export function computeNextStepQuantity({
  currentQty,
  direction,
  minOrderQty,
  maxOrderQty,
  orderQtyStep,
  availableStock,
}: QuantityStepParams): { nextQty: number; blockedReason: 'max' | 'stock' | null } {
  const safeMin = minOrderQty > 0 ? minOrderQty : 1;
  const safeStep = orderQtyStep > 0 ? orderQtyStep : 1;

  if (direction === 'decrement') {
    if (currentQty <= safeMin) {
      return { nextQty: 0, blockedReason: null };
    }
    const stepped = roundToThousandths(currentQty - safeStep);
    return {
      nextQty: stepped < safeMin ? 0 : stepped,
      blockedReason: null,
    };
  }

  const candidate =
    currentQty <= 0 ? safeMin : roundToThousandths(currentQty + safeStep);

  if (availableStock !== null && candidate > availableStock) {
    return { nextQty: currentQty, blockedReason: 'stock' };
  }
  if (maxOrderQty !== null && candidate > maxOrderQty) {
    return { nextQty: currentQty, blockedReason: 'max' };
  }

  return { nextQty: candidate, blockedReason: null };
}
