import {
  fetchNearbyOutlets,
  isHomeBackendConfigured,
} from '../../home/services/homeDiscovery.service';
import {
  isLaunchCategoryName,
  type HomeSelectedLocation,
  type LaunchCategoryName,
} from '../../home/types/home.types';
import type {
  SearchOutletRecord,
  SearchPendingProductsResult,
} from '../types';

export function isSearchBackendConfigured(): boolean {
  return isHomeBackendConfigured();
}

/**
 * Reuses the documented GET /api/v1/outlets/nearby endpoint for the Outlets tab baseline.
 * Never invent an undocumented global search endpoint or return fake outlets.
 */
export async function fetchSearchOutlets(
  location: HomeSelectedLocation | null,
  category?: LaunchCategoryName,
): Promise<SearchOutletRecord[]> {
  const items = await fetchNearbyOutlets(location, category);
  return items.filter(
    (item): item is SearchOutletRecord =>
      typeof item?.id === 'string' &&
      item.id.trim().length > 0 &&
      typeof item?.category === 'string' &&
      isLaunchCategoryName(item.category),
  );
}

/**
 * API Design has no documented global product search endpoint yet.
 * Keep Products search as an explicit typed pending_contract slot with zero fake results.
 */
export const PENDING_PRODUCTS_SEARCH_RESULT: SearchPendingProductsResult = {
  contractStatus: 'pending_contract',
  items: [],
};
