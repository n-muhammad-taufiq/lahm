import type {
  HomeOutletSummary,
  LaunchCategoryName,
  PendingContractSection,
} from '../home/types/home.types';

export type SearchResultTab = 'products' | 'outlets';

export type SearchCategoryFilter = 'All' | LaunchCategoryName;

export type SearchAvailabilityFilter = 'all' | 'available';

export type SearchSortOption = 'relevance' | 'price-asc' | 'price-desc';

export type SearchContractStatus = 'pending_contract';

export const SEARCH_CATEGORY_FILTERS: readonly SearchCategoryFilter[] = [
  'All',
  'Food',
  'Meat',
  'Clothing',
] as const;

export const SEARCH_SORT_LABELS: Record<SearchSortOption, string> = {
  relevance: 'Relevance',
  'price-asc': 'Price: Low to High',
  'price-desc': 'Price: High to Low',
};

export type SearchProductRecord = {
  id: string;
  outletId: string;
  name: string;
  outletName: string;
  locality?: string | null;
  category: LaunchCategoryName;
  price: string | number;
  isAvailable: boolean;
  imageUrl?: string | null;
};

export type SearchOutletRecord = HomeOutletSummary & {
  description?: string | null;
  openingInfo?: string | null;
};

export type SearchPendingProductsResult =
  PendingContractSection<SearchProductRecord>;

/**
 * Legacy types retained strictly so untouched, unused data/searchFixtures.ts keeps compiling.
 * Do not import in production code; remove together with searchFixtures.ts during cleanup.
 */
export type SearchProductItem = {
  id: string;
  outletId: string;
  name: string;
  outlet: string;
  category: LaunchCategoryName;
  price: number;
  available: boolean;
  image: string;
  alt: string;
};

export type SearchOutletItem = {
  id: string;
  name: string;
  category: LaunchCategoryName;
  delivery: string;
  open: boolean;
  image: string;
  alt: string;
};

export type AppliedSearchFilters = {
  category: SearchCategoryFilter;
  availability: SearchAvailabilityFilter;
  sortBy: SearchSortOption;
};

export function normalizeSearchQueryParam(
  raw: string | string[] | undefined,
): string {
  const candidate = Array.isArray(raw) ? raw[0] : raw;
  return typeof candidate === 'string' ? candidate : '';
}

export function formatSearchResultCount(
  count: number,
  tab: SearchResultTab,
): string {
  const safeCount = Math.max(0, Math.floor(count));
  if (tab === 'products') {
    return `${safeCount} ${safeCount === 1 ? 'product' : 'products'}`;
  }
  return `${safeCount} ${safeCount === 1 ? 'outlet' : 'outlets'}`;
}

export function getActiveFilterCount(
  category: SearchCategoryFilter,
  availability: SearchAvailabilityFilter,
): number {
  let count = 0;
  if (category !== 'All') {
    count += 1;
  }
  if (availability !== 'all') {
    count += 1;
  }
  return count;
}
