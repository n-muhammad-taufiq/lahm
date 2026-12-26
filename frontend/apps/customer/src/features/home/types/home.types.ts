export type LaunchCategoryName = 'Food' | 'Meat' | 'Clothing';

export type HomeSelectedLocation = {
  id?: string;
  label: string;
  addressLine?: string;
  latitude?: number;
  longitude?: number;
  postalCode?: string;
};

export type ServiceabilityCheckResult = {
  serviceable: boolean;
  serviceAreaId?: string;
  serviceAreaName?: string;
  message?: string;
};

export type HomeCategoryItem = {
  id: string;
  name: LaunchCategoryName;
  imageUrl?: string | null;
};

export type HomeOutletSummary = {
  id: string;
  name: string;
  locality: string;
  category: LaunchCategoryName;
  deliveryWindow?: string | null;
  isOpen: boolean;
  orderingEnabled: boolean;
  imageUrl?: string | null;
};

export type HomeProductSummary = {
  id: string;
  outletId?: string;
  name: string;
  price: string | number;
  merchantName: string;
  locality?: string | null;
  deliveryWindow?: string | null;
  isAvailable: boolean;
  imageUrl?: string | null;
};

export type HomeCartCountResponse = {
  distinctItemCount: number;
};

export type PendingContractSection<T> = {
  contractStatus: 'pending_contract';
  items: readonly T[];
};

const LAUNCH_CATEGORY_SET = new Set<string>(['Food', 'Meat', 'Clothing']);

export function isLaunchCategoryName(value: string): value is LaunchCategoryName {
  return LAUNCH_CATEGORY_SET.has(value);
}

/** Formats backend numeric(12,2) INR string/number values safely without altering math. */
export function formatInrPrice(rawPrice: string | number): string {
  const numericValue = typeof rawPrice === 'number' ? rawPrice : Number(rawPrice);
  if (!Number.isFinite(numericValue)) {
    return '₹—';
  }
  const hasFraction = Math.abs(numericValue % 1) > Number.EPSILON;
  const formatted = numericValue.toLocaleString('en-IN', {
    minimumFractionDigits: hasFraction ? 2 : 0,
    maximumFractionDigits: hasFraction ? 2 : 0,
  });
  return `₹${formatted}`;
}

export const CAROUSEL_CARD_WIDTH_RATIO = 0.78;
