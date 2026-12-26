import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { setCartAccessTokenProvider } from '../../cart/services/cartCheckout.service';
import { setHomeAccessTokenProvider } from '../../home/services/homeDiscovery.service';
import { useCustomerHomeStore } from '../../home/stores/useCustomerHomeStore';
import { setLocationAccessTokenProvider } from '../../location/services/location.service';
import { setOrdersAccessTokenProvider } from '../../orders/services/orders.service';
import { setSupportAccessTokenProvider } from '../../support/services/support.service';
import type { AuthTokens } from '../types/auth.types';

const ACCESS_TOKEN_KEY = 'lahm.customer.access_token';
const REFRESH_TOKEN_KEY = 'lahm.customer.refresh_token';

let cachedAccessToken: string | null = null;
let providersWired = false;

export function getCachedAccessToken(): string | null {
  return cachedAccessToken;
}

export function wireCustomerTokenProviders(): void {
  if (providersWired) {
    return;
  }
  const provider = () => cachedAccessToken;
  setHomeAccessTokenProvider(provider);
  setLocationAccessTokenProvider(provider);
  setCartAccessTokenProvider(provider);
  setOrdersAccessTokenProvider(provider);
  setSupportAccessTokenProvider(provider);
  providersWired = true;
}

export async function saveAuthTokens(tokens: AuthTokens): Promise<void> {
  wireCustomerTokenProviders();
  if (Platform.OS !== 'web') {
    await Promise.all([
      SecureStore.setItemAsync(ACCESS_TOKEN_KEY, tokens.accessToken),
      SecureStore.setItemAsync(REFRESH_TOKEN_KEY, tokens.refreshToken),
    ]);
  }
  cachedAccessToken = tokens.accessToken;
  useCustomerHomeStore.getState().setAuthenticated(true);
}

export async function loadStoredAuthTokens(): Promise<{
  accessToken: string | null;
  refreshToken: string | null;
}> {
  wireCustomerTokenProviders();
  if (Platform.OS === 'web') {
    useCustomerHomeStore.getState().setAuthenticated(cachedAccessToken !== null);
    return { accessToken: cachedAccessToken, refreshToken: null };
  }
  try {
    const [accessToken, refreshToken] = await Promise.all([
      SecureStore.getItemAsync(ACCESS_TOKEN_KEY),
      SecureStore.getItemAsync(REFRESH_TOKEN_KEY),
    ]);
    cachedAccessToken =
      typeof accessToken === 'string' && accessToken.trim().length > 0
        ? accessToken
        : null;
    useCustomerHomeStore.getState().setAuthenticated(cachedAccessToken !== null);
    return {
      accessToken: cachedAccessToken,
      refreshToken:
        typeof refreshToken === 'string' && refreshToken.trim().length > 0
          ? refreshToken
          : null,
    };
  } catch {
    cachedAccessToken = null;
    useCustomerHomeStore.getState().setAuthenticated(false);
    return { accessToken: null, refreshToken: null };
  }
}

export async function clearAuthTokens(): Promise<void> {
  wireCustomerTokenProviders();
  cachedAccessToken = null;
  useCustomerHomeStore.getState().setAuthenticated(false);
  if (Platform.OS === 'web') {
    return;
  }
  try {
    await Promise.all([
      SecureStore.deleteItemAsync(ACCESS_TOKEN_KEY),
      SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY),
    ]);
  } catch {
    // Ignore storage cleanup errors when already signing out locally.
  }
}
