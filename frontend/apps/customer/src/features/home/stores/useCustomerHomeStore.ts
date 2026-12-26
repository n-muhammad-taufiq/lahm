import { create } from 'zustand';
import type { HomeSelectedLocation } from '../types/home.types';

type CustomerHomeClientState = {
  selectedLocation: HomeSelectedLocation | null;
  guestDistinctCartCount: number;
  isAuthenticated: boolean;
  isOffline: boolean;
  setSelectedLocation: (location: HomeSelectedLocation | null) => void;
  setGuestDistinctCartCount: (count: number) => void;
  setAuthenticated: (authenticated: boolean) => void;
  setOffline: (offline: boolean) => void;
};

/**
 * Non-authoritative local client state for Customer Home.
 * Server-owned catalogue, serviceability, and authenticated cart data live in TanStack Query.
 */
export const useCustomerHomeStore = create<CustomerHomeClientState>((set) => ({
  selectedLocation: null,
  guestDistinctCartCount: 0,
  isAuthenticated: false,
  isOffline: false,
  setSelectedLocation: (selectedLocation) => set({ selectedLocation }),
  setGuestDistinctCartCount: (count) =>
    set({ guestDistinctCartCount: Math.max(0, Math.floor(count)) }),
  setAuthenticated: (isAuthenticated) => set({ isAuthenticated }),
  setOffline: (isOffline) => set({ isOffline }),
}));
