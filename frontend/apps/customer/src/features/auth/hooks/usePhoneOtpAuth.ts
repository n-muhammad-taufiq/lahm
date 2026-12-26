import { LahmApiError } from '@lahm/api';
import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { useGuestCartStore } from '../../cart/stores/useGuestCartStore';
import { homeQueryKeys } from '../../home/hooks/useHomeDiscovery';
import { useCustomerHomeStore } from '../../home/stores/useCustomerHomeStore';
import { storefrontQueryKeys } from '../../storefront/hooks/useOutletStorefront';
import { fetchServerCart } from '../../storefront/services/storefront.service';
import {
  isAuthBackendConfigured,
  requestOtp,
  verifyOtp,
} from '../services/auth.service';
import { saveAuthTokens } from '../services/tokenStorage.service';
import {
  getPurposeForContext,
  usePhoneOtpFlowStore,
} from '../stores/usePhoneOtpFlowStore';
import {
  formatIndianPhoneE164,
  isValidIndianMobile,
  maskIndianPhoneE164,
  sanitizeIndianMobileDigits,
  type AuthPostVerifyOutcome,
} from '../types/auth.types';

function mapOtpRequestError(error: unknown): string {
  if (error instanceof LahmApiError) {
    if (error.status === 429) {
      return (
        error.message ||
        'Too many OTP requests for this number. Please wait before trying again.'
      );
    }
    return error.message;
  }
  return 'Unable to send OTP right now. Check your connection and try again.';
}

function mapOtpVerifyError(error: unknown): string {
  if (error instanceof LahmApiError) {
    if (error.status === 429) {
      return (
        error.message ||
        'Too many incorrect verification attempts. Request a new OTP to try again.'
      );
    }
    return error.message;
  }
  return 'Unable to verify your code right now. Please try again.';
}

export function usePhoneOtpAuth() {
  const queryClient = useQueryClient();
  const isOffline = useCustomerHomeStore((state) => state.isOffline);
  const guestItems = useGuestCartStore((state) => state.items);

  const phoneDigits = usePhoneOtpFlowStore((state) => state.phoneDigits);
  const context = usePhoneOtpFlowStore((state) => state.context);
  const resendAvailableAt = usePhoneOtpFlowStore(
    (state) => state.resendAvailableAt,
  );
  const otpExpiresAt = usePhoneOtpFlowStore((state) => state.otpExpiresAt);
  const postVerifyOutcome = usePhoneOtpFlowStore(
    (state) => state.postVerifyOutcome,
  );
  const setPhoneDigitsStore = usePhoneOtpFlowStore(
    (state) => state.setPhoneDigits,
  );
  const setOtpTimers = usePhoneOtpFlowStore((state) => state.setOtpTimers);
  const setAuthenticatedSession = usePhoneOtpFlowStore(
    (state) => state.setAuthenticatedSession,
  );

  const [nowMs, setNowMs] = useState(() => Date.now());
  const [phoneValidationError, setPhoneValidationError] = useState<
    string | null
  >(null);
  const [requestError, setRequestError] = useState<string | null>(null);
  const [otpError, setOtpError] = useState<string | null>(null);
  const [isSendingOtp, setIsSendingOtp] = useState(false);
  const [isResendingOtp, setIsResendingOtp] = useState(false);
  const [isVerifyingOtp, setIsVerifyingOtp] = useState(false);

  useEffect(() => {
    const hasActiveCooldown =
      resendAvailableAt !== null && resendAvailableAt > Date.now();
    const hasActiveExpiry = otpExpiresAt !== null && otpExpiresAt > Date.now();
    if (!hasActiveCooldown && !hasActiveExpiry) {
      return;
    }

    const appStateSub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        setNowMs(Date.now());
      }
    });

    const interval = setInterval(() => {
      const current = Date.now();
      setNowMs(current);
      const stillCooling =
        resendAvailableAt !== null && resendAvailableAt > current;
      const stillUnexpired = otpExpiresAt !== null && otpExpiresAt > current;
      if (!stillCooling && !stillUnexpired) {
        clearInterval(interval);
      }
    }, 1000);

    return () => {
      clearInterval(interval);
      appStateSub.remove();
    };
  }, [otpExpiresAt, resendAvailableAt]);

  const cooldownSecondsLeft =
    resendAvailableAt !== null && resendAvailableAt > nowMs
      ? Math.ceil((resendAvailableAt - nowMs) / 1000)
      : 0;

  const isOtpExpired = otpExpiresAt !== null && nowMs >= otpExpiresAt;

  const isBackendConfigured = isAuthBackendConfigured();
  const maskedPhone = maskIndianPhoneE164(phoneDigits);
  const purpose = getPurposeForContext(context);

  const updatePhoneInput = useCallback(
    (raw: string) => {
      const clean = sanitizeIndianMobileDigits(raw);
      setPhoneDigitsStore(clean);
      setPhoneValidationError(null);
      setRequestError(null);
    },
    [setPhoneDigitsStore],
  );

  const clearOtpError = useCallback(() => {
    setOtpError(null);
  }, []);

  const sendOtp = useCallback(async (): Promise<
    'sent' | 'invalid' | 'error'
  > => {
    setPhoneValidationError(null);
    setRequestError(null);

    if (!isValidIndianMobile(phoneDigits)) {
      setPhoneValidationError(
        'Enter a valid 10-digit Indian mobile number starting with 6–9.',
      );
      return 'invalid';
    }

    if (isOffline) {
      setRequestError(
        "You're offline. Reconnect to request a verification code.",
      );
      return 'error';
    }

    if (!isBackendConfigured) {
      setRequestError(
        'Authentication service is not connected yet. Connect the backend API before requesting an OTP.',
      );
      return 'error';
    }

    if (isSendingOtp) {
      return 'error';
    }

    setIsSendingOtp(true);
    try {
      const response = await requestOtp({
        phoneE164: formatIndianPhoneE164(phoneDigits),
        purpose,
      });
      const current = Date.now();
      setNowMs(current);
      setOtpTimers({
        resendCooldownSeconds: response.resendCooldownSeconds,
        expiresInSeconds: response.expiresInSeconds,
      });
      return 'sent';
    } catch (error) {
      // OTP-007: Never claim SMS was sent or navigate without server confirmation.
      setRequestError(mapOtpRequestError(error));
      return 'error';
    } finally {
      setIsSendingOtp(false);
    }
  }, [
    isBackendConfigured,
    isOffline,
    isSendingOtp,
    phoneDigits,
    purpose,
    setOtpTimers,
  ]);

  const resendOtp = useCallback(async (): Promise<boolean> => {
    setOtpError(null);

    if (cooldownSecondsLeft > 0 || isResendingOtp || isVerifyingOtp) {
      return false;
    }

    if (isOffline) {
      setOtpError("You're offline. Reconnect to resend your verification code.");
      return false;
    }

    if (!isBackendConfigured) {
      setOtpError(
        'Authentication service is not connected yet. Unable to resend OTP.',
      );
      return false;
    }

    setIsResendingOtp(true);
    try {
      const response = await requestOtp({
        phoneE164: formatIndianPhoneE164(phoneDigits),
        purpose,
      });
      const current = Date.now();
      setNowMs(current);
      setOtpTimers({
        resendCooldownSeconds: response.resendCooldownSeconds,
        expiresInSeconds: response.expiresInSeconds,
      });
      return true;
    } catch (error) {
      setOtpError(mapOtpRequestError(error));
      return false;
    } finally {
      setIsResendingOtp(false);
    }
  }, [
    cooldownSecondsLeft,
    isBackendConfigured,
    isOffline,
    isResendingOtp,
    isVerifyingOtp,
    phoneDigits,
    purpose,
    setOtpTimers,
  ]);

  const verifyOtpCode = useCallback(
    async (code: string): Promise<AuthPostVerifyOutcome | null> => {
      setOtpError(null);
      const cleanCode = code.replace(/\D/g, '');

      if (cleanCode.length !== 6) {
        setOtpError('Enter all 6 digits from your SMS to verify.');
        return null;
      }

      if (otpExpiresAt !== null && Date.now() >= otpExpiresAt) {
        setNowMs(Date.now());
        setOtpError('Your verification code expired. Request a new OTP below.');
        return null;
      }

      if (isOffline) {
        setOtpError("You're offline. Reconnect to verify your code.");
        return null;
      }

      if (!isBackendConfigured) {
        setOtpError(
          'Authentication service is not connected yet. Unable to verify OTP.',
        );
        return null;
      }

      if (isVerifyingOtp || isResendingOtp) {
        return null;
      }

      setIsVerifyingOtp(true);
      try {
        const session = await verifyOtp({
          phoneE164: formatIndianPhoneE164(phoneDigits),
          code: cleanCode,
          purpose,
        });

        await saveAuthTokens({
          accessToken: session.accessToken,
          refreshToken: session.refreshToken,
        });

        let hasServerCart = session.hasServerCart === true;
        if (session.hasServerCart === undefined && guestItems.length > 0) {
          try {
            const remoteCart = await fetchServerCart();
            hasServerCart =
              remoteCart.distinctItemCount > 0 || remoteCart.items.length > 0;
          } catch (cartCheckError) {
            // Only assume no server cart when backend confirms 404; otherwise preserve guest cart choice.
            if (
              !(
                cartCheckError instanceof LahmApiError &&
                cartCheckError.status === 404
              )
            ) {
              hasServerCart = true;
            }
          }
        }

        // Never auto-merge guest & server carts (CUS-F07 / MAD).
        const needsProfile =
          session.isNewUser || !session.user.fullName?.trim();
        const needsCartChoice = guestItems.length > 0 && hasServerCart;

        const outcome: AuthPostVerifyOutcome = needsProfile
          ? 'needs_profile'
          : needsCartChoice
            ? 'needs_cart_choice'
            : 'ready';

        setAuthenticatedSession({ user: session.user, outcome });

        await Promise.allSettled([
          queryClient.invalidateQueries({ queryKey: homeQueryKeys.cartCount }),
          queryClient.invalidateQueries({
            queryKey: storefrontQueryKeys.cartDetail,
          }),
          queryClient.invalidateQueries({
            queryKey: ['location', 'saved-addresses'],
          }),
        ]);

        return outcome;
      } catch (error) {
        setOtpError(mapOtpVerifyError(error));
        return null;
      } finally {
        setIsVerifyingOtp(false);
      }
    },
    [
      guestItems.length,
      isBackendConfigured,
      isOffline,
      isResendingOtp,
      isVerifyingOtp,
      otpExpiresAt,
      phoneDigits,
      purpose,
      queryClient,
      setAuthenticatedSession,
    ],
  );

  return {
    phoneDigits,
    maskedPhone,
    context,
    isBackendConfigured,
    isOffline,
    phoneValidationError,
    requestError,
    otpError,
    isSendingOtp,
    isResendingOtp,
    isVerifyingOtp,
    cooldownSecondsLeft,
    isOtpExpired,
    postVerifyOutcome,
    updatePhoneInput,
    clearOtpError,
    sendOtp,
    resendOtp,
    verifyOtpCode,
  };
}
