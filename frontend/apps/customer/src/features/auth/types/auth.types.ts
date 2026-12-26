export type OtpPurpose = 'LOGIN' | 'CHECKOUT' | 'REGISTER';

export type AuthEntryContext = 'checkout' | 'account';

export type AuthUser = {
  id: string;
  phoneE164: string;
  fullName?: string | null;
  role: string;
};

export type AuthTokens = {
  accessToken: string;
  refreshToken: string;
};

export type OtpRequestPayload = {
  phoneE164: string;
  purpose: OtpPurpose;
};

export type OtpRequestResponse = {
  expiresInSeconds: number;
  resendCooldownSeconds: number;
};

export type OtpVerifyPayload = {
  phoneE164: string;
  code: string;
  purpose: OtpPurpose;
  deviceId?: string;
  deviceLabel?: string;
};

export type AuthSessionResponse = AuthTokens & {
  user: AuthUser;
  isNewUser: boolean;
  hasServerCart?: boolean;
};

export type AuthPostVerifyOutcome =
  | 'ready'
  | 'needs_profile'
  | 'needs_cart_choice';

const INDIA_MOBILE_REGEX = /^[6-9]\d{9}$/;

export function sanitizeIndianMobileDigits(raw: string): string {
  return raw.replace(/\D/g, '').slice(0, 10);
}

export function isValidIndianMobile(digits: string): boolean {
  return INDIA_MOBILE_REGEX.test(digits.trim());
}

export function formatIndianPhoneE164(digits: string): string {
  const clean = sanitizeIndianMobileDigits(digits);
  return `+91${clean}`;
}

export function maskIndianPhoneE164(digitsOrE164: string): string {
  const digits = digitsOrE164.replace(/\D/g, '').slice(-10);
  const last4 = digits.slice(-4).padStart(4, '•');
  return `+91 ••••••${last4}`;
}

export function normalizeAuthContext(
  raw: string | string[] | undefined,
): AuthEntryContext {
  const value = Array.isArray(raw) ? raw[0] : raw;
  return value === 'account' ? 'account' : 'checkout';
}

export type CustomerProfileUpdatePayload = {
  fullName: string;
};

export const FULL_NAME_MIN_LENGTH = 2;
export const FULL_NAME_MAX_LENGTH = 100;

const UNICODE_LETTER_REGEX = /\p{L}/u;

/**
 * SRS CUS-F01 / CUS-F02 full-name validation:
 * trimmed 2-100 chars, rejects whitespace/punctuation-only strings,
 * and allows spaces, hyphens, and non-Latin writing systems.
 */
export function validateCustomerFullName(raw: string): {
  valid: boolean;
  trimmed: string;
  error: string | null;
} {
  const trimmed = raw.trim();
  if (trimmed.length === 0) {
    return {
      valid: false,
      trimmed,
      error: 'Please enter your full name to continue.',
    };
  }
  if (trimmed.length < FULL_NAME_MIN_LENGTH) {
    return {
      valid: false,
      trimmed,
      error: 'Full name must be at least 2 characters.',
    };
  }
  if (trimmed.length > FULL_NAME_MAX_LENGTH) {
    return {
      valid: false,
      trimmed,
      error: 'Full name cannot exceed 100 characters.',
    };
  }
  if (!UNICODE_LETTER_REGEX.test(trimmed)) {
    return {
      valid: false,
      trimmed,
      error: 'Enter a valid full name with letters.',
    };
  }
  return { valid: true, trimmed, error: null };
}
