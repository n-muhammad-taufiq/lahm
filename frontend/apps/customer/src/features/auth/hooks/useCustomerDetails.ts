import { LahmApiError } from '@lahm/api';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useState } from 'react';
import { useGuestCartStore } from '../../cart/stores/useGuestCartStore';
import { homeQueryKeys } from '../../home/hooks/useHomeDiscovery';
import { useCustomerHomeStore } from '../../home/stores/useCustomerHomeStore';
import { storefrontQueryKeys } from '../../storefront/hooks/useOutletStorefront';
import { fetchServerCart } from '../../storefront/services/storefront.service';
import {
  fetchCustomerProfile,
  isAuthBackendConfigured,
  updateCustomerProfile,
} from '../services/auth.service';
import {
  clearAuthTokens,
  getCachedAccessToken,
} from '../services/tokenStorage.service';
import { usePhoneOtpFlowStore } from '../stores/usePhoneOtpFlowStore';
import {
  maskIndianPhoneE164,
  validateCustomerFullName,
} from '../types/auth.types';

export type CustomerDetailsSubmitOutcome =
  | 'ready'
  | 'needs_cart_choice'
  | 'invalid'
  | 'session_expired'
  | 'error';

export const customerProfileQueryKeys = {
  profile: ['customer', 'profile'] as const,
};

export function useCustomerDetails() {
  const queryClient = useQueryClient();
  const isAuthenticated = useCustomerHomeStore((state) => state.isAuthenticated);
  const isOffline = useCustomerHomeStore((state) => state.isOffline);
  const guestItems = useGuestCartStore((state) => state.items);

  const phoneDigits = usePhoneOtpFlowStore((state) => state.phoneDigits);
  const context = usePhoneOtpFlowStore((state) => state.context);
  const authenticatedUser = usePhoneOtpFlowStore(
    (state) => state.authenticatedUser,
  );
  const setAuthenticatedSession = usePhoneOtpFlowStore(
    (state) => state.setAuthenticatedSession,
  );

  const isBackendConfigured = isAuthBackendConfigured();
  const hasSessionToken = isAuthenticated && getCachedAccessToken() !== null;

  const shouldHydrateProfile =
    isBackendConfigured &&
    hasSessionToken &&
    !isOffline &&
    !authenticatedUser?.phoneE164 &&
    phoneDigits.length === 0;

  const profileQuery = useQuery({
    queryKey: customerProfileQueryKeys.profile,
    queryFn: fetchCustomerProfile,
    enabled: shouldHydrateProfile,
  });

  const resolvedUser = authenticatedUser ?? profileQuery.data ?? null;
  const rawPhoneSource =
    resolvedUser?.phoneE164 || phoneDigits || '';

  const maskedVerifiedPhone =
    rawPhoneSource.length > 0 ? maskIndianPhoneE164(rawPhoneSource) : '+91 ••••••••••';

  const [fullName, setFullName] = useState(
    () => resolvedUser?.fullName?.trim() ?? '',
  );
  const [nameError, setNameError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const existingName = profileQuery.data?.fullName?.trim();
    if (!existingName) {
      return;
    }
    const timer = setTimeout(() => {
      setFullName((current) => (current.trim().length === 0 ? existingName : current));
    }, 0);
    return () => clearTimeout(timer);
  }, [profileQuery.data?.fullName]);

  const updateFullNameInput = useCallback((value: string) => {
    setFullName(value);
    setNameError(null);
    setSubmitError(null);
  }, []);

  const submitCustomerDetails =
    useCallback(async (): Promise<CustomerDetailsSubmitOutcome> => {
      setNameError(null);
      setSubmitError(null);

      const validation = validateCustomerFullName(fullName);
      if (!validation.valid) {
        setNameError(validation.error);
        return 'invalid';
      }

      if (isOffline) {
        setSubmitError("You're offline. Reconnect to save your details.");
        return 'error';
      }

      if (!isBackendConfigured) {
        setSubmitError(
          'Customer profile service is not connected yet. Connect the backend API before continuing.',
        );
        return 'error';
      }

      if (!isAuthenticated || getCachedAccessToken() === null) {
        await clearAuthTokens();
        setSubmitError(
          'Your session has expired. Please verify your mobile number again.',
        );
        return 'session_expired';
      }

      if (isSubmitting) {
        return 'error';
      }

      setIsSubmitting(true);
      try {
        const updatedUser = await updateCustomerProfile({
          fullName: validation.trimmed,
        });

        let needsCartChoice = false;
        if (guestItems.length > 0) {
          try {
            const serverCart = await fetchServerCart();
            needsCartChoice =
              serverCart.distinctItemCount > 0 || serverCart.items.length > 0;
          } catch {
            // Non-blocking check; CartCheckoutScreen refreshes server cart safely.
          }
        }

        // Never auto-merge guest & server carts (CUS-F07 / MAD).
        const nextOutcome = needsCartChoice ? 'needs_cart_choice' : 'ready';
        setAuthenticatedSession({
          user: updatedUser,
          outcome: nextOutcome,
        });

        await Promise.allSettled([
          queryClient.invalidateQueries({ queryKey: ['auth', 'me'] }),
          queryClient.invalidateQueries({
            queryKey: customerProfileQueryKeys.profile,
          }),
          queryClient.invalidateQueries({ queryKey: homeQueryKeys.cartCount }),
          queryClient.invalidateQueries({
            queryKey: storefrontQueryKeys.cartDetail,
          }),
        ]);

        return nextOutcome;
      } catch (error) {
        if (error instanceof LahmApiError && error.status === 401) {
          await clearAuthTokens();
          setSubmitError(
            'Your session has expired. Please verify your mobile number again.',
          );
          return 'session_expired';
        }

        setSubmitError(
          error instanceof LahmApiError
            ? error.message
            : 'Could not save your details. Please try again.',
        );
        return 'error';
      } finally {
        setIsSubmitting(false);
      }
    }, [
      fullName,
      guestItems.length,
      isAuthenticated,
      isBackendConfigured,
      isOffline,
      isSubmitting,
      queryClient,
      setAuthenticatedSession,
    ]);

  return {
    hasSessionToken,
    isBackendConfigured,
    isOffline,
    isProfileLoading: shouldHydrateProfile && profileQuery.isLoading,
    profileLoadError: shouldHydrateProfile ? profileQuery.error : null,
    context,
    maskedVerifiedPhone,
    fullName,
    nameError,
    submitError,
    isSubmitting,
    updateFullNameInput,
    submitCustomerDetails,
    retryProfileLoad: profileQuery.refetch,
  };
}
