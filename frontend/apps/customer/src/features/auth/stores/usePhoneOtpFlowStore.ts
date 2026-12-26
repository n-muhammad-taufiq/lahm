import { create } from 'zustand';
import type {
  AuthEntryContext,
  AuthPostVerifyOutcome,
  AuthUser,
  OtpPurpose,
} from '../types/auth.types';

type PhoneOtpFlowState = {
  phoneDigits: string;
  context: AuthEntryContext;
  resendAvailableAt: number | null;
  otpExpiresAt: number | null;
  authenticatedUser: AuthUser | null;
  postVerifyOutcome: AuthPostVerifyOutcome | null;
  setPhoneDigits: (digits: string) => void;
  setContext: (context: AuthEntryContext) => void;
  setOtpTimers: (params: {
    resendCooldownSeconds: number;
    expiresInSeconds: number;
  }) => void;
  setAuthenticatedSession: (params: {
    user: AuthUser;
    outcome: AuthPostVerifyOutcome;
  }) => void;
  clearFlowState: () => void;
};

export function getPurposeForContext(context: AuthEntryContext): OtpPurpose {
  return context === 'checkout' ? 'CHECKOUT' : 'LOGIN';
}

/**
 * Ephemeral in-memory flow state for 2-step Phone/OTP auth.
 * Tokens live exclusively in expo-secure-store; phone digits never go in URL params.
 */
export const usePhoneOtpFlowStore = create<PhoneOtpFlowState>((set) => ({
  phoneDigits: '',
  context: 'checkout',
  resendAvailableAt: null,
  otpExpiresAt: null,
  authenticatedUser: null,
  postVerifyOutcome: null,
  setPhoneDigits: (phoneDigits) => set({ phoneDigits }),
  setContext: (context) => set({ context }),
  setOtpTimers: ({ resendCooldownSeconds, expiresInSeconds }) => {
    const now = Date.now();
    set({
      resendAvailableAt: now + Math.max(0, resendCooldownSeconds) * 1000,
      otpExpiresAt: now + Math.max(1, expiresInSeconds) * 1000,
    });
  },
  setAuthenticatedSession: ({ user, outcome }) =>
    set({
      authenticatedUser: user,
      postVerifyOutcome: outcome,
      resendAvailableAt: null,
      otpExpiresAt: null,
    }),
  clearFlowState: () =>
    set({
      resendAvailableAt: null,
      otpExpiresAt: null,
      postVerifyOutcome: null,
    }),
}));
