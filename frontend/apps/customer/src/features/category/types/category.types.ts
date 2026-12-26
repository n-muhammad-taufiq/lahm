import type { HomeOutletSummary, LaunchCategoryName } from '../../home/types/home.types';

export type { LaunchCategoryName };

export const LAUNCH_CATEGORIES: readonly LaunchCategoryName[] = [
  'Food',
  'Meat',
  'Clothing',
] as const;

/**
 * Extends the shared nearby-outlet summary with optional display fields.
 * Never populate missing API fields with invented copy.
 */
export type CategoryOutletItem = HomeOutletSummary & {
  description?: string | null;
  openingInfo?: string | null;
};

/**
 * Normalizes a route category parameter case-insensitively to a confirmed launch category.
 * Unknown values fall back to 'Food'.
 */
export function normalizeCategoryParam(
  raw: string | string[] | undefined,
): LaunchCategoryName {
  const candidate = Array.isArray(raw) ? raw[0] : raw;
  if (typeof candidate !== 'string') {
    return 'Food';
  }
  const normalized = candidate.trim().toLowerCase();
  switch (normalized) {
    case 'meat':
      return 'Meat';
    case 'clothing':
      return 'Clothing';
    case 'food':
    default:
      return 'Food';
  }
}

export function formatOutletCount(count: number): string {
  const safeCount = Math.max(0, Math.floor(count));
  return `${safeCount} ${safeCount === 1 ? 'outlet' : 'outlets'}`;
}
