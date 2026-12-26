import {
  LahmApiError,
  createLahmApiClient,
  isApiConfigured,
  requestApiData,
} from '@lahm/api';
import type {
  AuthSessionResponse,
  AuthTokens,
  AuthUser,
  CustomerProfileUpdatePayload,
  OtpRequestPayload,
  OtpRequestResponse,
  OtpVerifyPayload,
} from '../types/auth.types';
import { getCachedAccessToken } from './tokenStorage.service';

const apiBaseUrl = process.env.EXPO_PUBLIC_API_URL;
const DEFAULT_OTP_EXPIRY_SECONDS = 300;
const DEFAULT_RESEND_COOLDOWN_SECONDS = 30;

export function isAuthBackendConfigured(): boolean {
  return isApiConfigured(apiBaseUrl);
}

const authApiClient = createLahmApiClient({
  baseUrl: apiBaseUrl,
  getAccessToken: () => getCachedAccessToken(),
});

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readString(
  record: Record<string, unknown>,
  key: string,
): string | undefined {
  const value = record[key];
  return typeof value === 'string' && value.trim().length > 0 ? value : undefined;
}

function readOptionalNumber(
  record: Record<string, unknown>,
  key: string,
): number | undefined {
  const value = record[key];
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined;
}

function parseUser(raw: unknown): AuthUser {
  if (!isRecord(raw)) {
    throw new LahmApiError({
      code: 'INVALID_RESPONSE',
      message: 'Unexpected user profile in authentication response.',
    });
  }
  const id = readString(raw, 'id');
  const phoneE164 = readString(raw, 'phoneE164');
  if (!id || !phoneE164) {
    throw new LahmApiError({
      code: 'INVALID_RESPONSE',
      message: 'Incomplete user profile in authentication response.',
    });
  }

  return {
    id,
    phoneE164,
    fullName: typeof raw.fullName === 'string' ? raw.fullName : null,
    role: readString(raw, 'role') ?? 'CUSTOMER',
  };
}

/**
 * Documented endpoint: POST /api/v1/auth/otp/request
 */
export async function requestOtp(
  payload: OtpRequestPayload,
): Promise<OtpRequestResponse> {
  const envelope = await requestApiData<unknown>(authApiClient, {
    method: 'POST',
    url: '/api/v1/auth/otp/request',
    data: payload,
  });

  if (!isRecord(envelope.data)) {
    return {
      expiresInSeconds: DEFAULT_OTP_EXPIRY_SECONDS,
      resendCooldownSeconds: DEFAULT_RESEND_COOLDOWN_SECONDS,
    };
  }

  const expiresIn = readOptionalNumber(envelope.data, 'expiresInSeconds');
  const cooldown = readOptionalNumber(envelope.data, 'resendCooldownSeconds');

  return {
    expiresInSeconds:
      expiresIn !== undefined && expiresIn > 0
        ? Math.floor(expiresIn)
        : DEFAULT_OTP_EXPIRY_SECONDS,
    resendCooldownSeconds:
      cooldown !== undefined && cooldown >= 0
        ? Math.floor(cooldown)
        : DEFAULT_RESEND_COOLDOWN_SECONDS,
  };
}

/**
 * Documented endpoint: POST /api/v1/auth/otp/verify
 */
export async function verifyOtp(
  payload: OtpVerifyPayload,
): Promise<AuthSessionResponse> {
  const envelope = await requestApiData<unknown>(authApiClient, {
    method: 'POST',
    url: '/api/v1/auth/otp/verify',
    data: payload,
  });

  if (!isRecord(envelope.data)) {
    throw new LahmApiError({
      code: 'INVALID_RESPONSE',
      message: 'Unexpected verification response from the server.',
    });
  }

  const accessToken = readString(envelope.data, 'accessToken');
  const refreshToken = readString(envelope.data, 'refreshToken');
  if (!accessToken || !refreshToken) {
    throw new LahmApiError({
      code: 'INVALID_RESPONSE',
      message: 'Missing session tokens in verification response.',
    });
  }

  const user = parseUser(envelope.data.user);
  const isNewUser =
    typeof envelope.data.isNewUser === 'boolean'
      ? envelope.data.isNewUser
      : false;
  const hasServerCart =
    typeof envelope.data.hasServerCart === 'boolean'
      ? envelope.data.hasServerCart
      : undefined;

  return {
    accessToken,
    refreshToken,
    user,
    isNewUser,
    hasServerCart,
  };
}

/**
 * Documented endpoint: POST /api/v1/auth/refresh
 */
export async function refreshAuthSession(
  refreshToken: string,
): Promise<AuthTokens> {
  const envelope = await requestApiData<unknown>(authApiClient, {
    method: 'POST',
    url: '/api/v1/auth/refresh',
    data: { refreshToken },
  });

  if (!isRecord(envelope.data)) {
    throw new LahmApiError({
      code: 'INVALID_RESPONSE',
      message: 'Unexpected session refresh response from the server.',
    });
  }

  const nextAccess = readString(envelope.data, 'accessToken');
  const nextRefresh = readString(envelope.data, 'refreshToken');
  if (!nextAccess || !nextRefresh) {
    throw new LahmApiError({
      code: 'INVALID_RESPONSE',
      message: 'Incomplete session tokens returned during refresh.',
    });
  }

  return { accessToken: nextAccess, refreshToken: nextRefresh };
}

/**
 * Documented endpoint: GET /api/v1/auth/me
 */
export async function fetchCurrentAuthUser(): Promise<AuthUser> {
  const envelope = await requestApiData<unknown>(authApiClient, {
    method: 'GET',
    url: '/api/v1/auth/me',
  });
  return parseUser(envelope.data);
}

/**
 * Documented endpoint: POST /api/v1/auth/logout
 */
export async function logoutAuthSession(
  refreshToken?: string | null,
): Promise<void> {
  await requestApiData<unknown>(authApiClient, {
    method: 'POST',
    url: '/api/v1/auth/logout',
    data: refreshToken ? { refreshToken } : undefined,
  });
}

/**
 * Documented endpoints: GET /api/v1/customer/profile (with GET /api/v1/auth/me fallback)
 */
export async function fetchCustomerProfile(): Promise<AuthUser> {
  try {
    const envelope = await requestApiData<unknown>(authApiClient, {
      method: 'GET',
      url: '/api/v1/customer/profile',
    });
    return parseUser(envelope.data);
  } catch (error) {
    if (error instanceof LahmApiError && error.status === 404) {
      return fetchCurrentAuthUser();
    }
    throw error;
  }
}

/**
 * Documented endpoint: PATCH /api/v1/customer/profile
 */
export async function updateCustomerProfile(
  payload: CustomerProfileUpdatePayload,
): Promise<AuthUser> {
  const envelope = await requestApiData<unknown>(authApiClient, {
    method: 'PATCH',
    url: '/api/v1/customer/profile',
    data: payload,
  });
  return parseUser(envelope.data);
}
