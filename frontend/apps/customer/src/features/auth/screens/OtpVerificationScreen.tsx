import { Ionicons } from '@expo/vector-icons';
import { radii, spacing } from '@lahm/tokens';
import {
  LahmBanner,
  LahmButton,
  LahmEmptyState,
  LahmText,
  useLahmTheme,
} from '@lahm/ui';
import { router } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { AuthHeader } from '../components/AuthHeader';
import { CartPreservationBanner } from '../components/CartPreservationBanner';
import { OtpCodeInput } from '../components/OtpCodeInput';
import { usePhoneOtpAuth } from '../hooks/usePhoneOtpAuth';
import type { AuthPostVerifyOutcome } from '../types/auth.types';

const EMPTY_DIGITS = ['', '', '', '', '', ''];

export default function OtpVerificationScreen() {
  const { colors, isDark } = useLahmTheme();
  const insets = useSafeAreaInsets();
  const [otpDigits, setOtpDigits] = useState<string[]>(EMPTY_DIGITS);
  const [changePressed, setChangePressed] = useState(false);
  const [resendPressed, setResendPressed] = useState(false);
  const [guardedOutcome, setGuardedOutcome] =
    useState<AuthPostVerifyOutcome | null>(null);

  const {
    phoneDigits,
    maskedPhone,
    context,
    isOffline,
    otpError,
    isResendingOtp,
    isVerifyingOtp,
    cooldownSecondsLeft,
    isOtpExpired,
    clearOtpError,
    resendOtp,
    verifyOtpCode,
  } = usePhoneOtpAuth();

  const accentColor = isDark ? 'primary' : 'primaryHover';

  const handleBackPress = useCallback(() => {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace('/auth/phone');
  }, []);

  const handleChangeNumber = useCallback(() => {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace('/auth/phone');
  }, []);

  const handleChangeDigits = useCallback(
    (next: string[]) => {
      setOtpDigits(next);
      clearOtpError();
    },
    [clearOtpError],
  );

  const handleVerify = useCallback(() => {
    const code = otpDigits.join('');
    void (async () => {
      const outcome = await verifyOtpCode(code);
      if (!outcome) {
        return;
      }
      if (outcome === 'needs_profile') {
        router.push('/auth/customer-details');
        return;
      }
      if (outcome === 'needs_cart_choice') {
        setGuardedOutcome(outcome);
        return;
      }
      if (context === 'checkout') {
        router.replace('/cart');
        return;
      }
      router.replace('/');
    })();
  }, [context, otpDigits, verifyOtpCode]);

  const handleResend = useCallback(() => {
    void (async () => {
      const resent = await resendOtp();
      if (resent) {
        setOtpDigits(EMPTY_DIGITS);
      }
    })();
  }, [resendOtp]);

  const handleContinueAfterGuard = useCallback(() => {
    if (context === 'checkout') {
      router.replace('/cart');
      return;
    }
    router.replace('/');
  }, [context]);

  if (phoneDigits.length === 0 && !guardedOutcome) {
    return (
      <SafeAreaView
        edges={['top']}
        style={[styles.safe, { backgroundColor: colors.surface }]}
      >
        <AuthHeader
          backAccessibilityLabel="Back to Phone Number Entry"
          onBackPress={handleBackPress}
        />
        <View style={styles.stateWrap}>
          <LahmEmptyState
            title="Enter your mobile number first"
            description="Start by entering your 10-digit Indian mobile number to receive a verification code."
            icon={
              <Ionicons
                name="phone-portrait-outline"
                size={28}
                color={colors.onSurfaceVariant}
              />
            }
            actionLabel="Enter mobile number"
            onActionPress={() => router.replace('/auth/phone')}
          />
        </View>
      </SafeAreaView>
    );
  }

  if (guardedOutcome) {
    return (
      <SafeAreaView
        edges={['top']}
        style={[styles.safe, { backgroundColor: colors.surface }]}
      >
        <AuthHeader
          backAccessibilityLabel="Back"
          onBackPress={handleContinueAfterGuard}
        />
        <View style={styles.stateWrap}>
          <LahmEmptyState
            title="Mobile number verified"
            description="Your account already has saved items alongside your guest cart. Cart choice (CUS-CART-002) will let you choose which cart to keep — carts are never merged automatically."
            icon={
              <Ionicons
                name="checkmark-circle-outline"
                size={32}
                color={colors.primary}
              />
            }
            actionLabel={context === 'checkout' ? 'Return to Cart' : 'Continue'}
            onActionPress={handleContinueAfterGuard}
          />
        </View>
      </SafeAreaView>
    );
  }

  const eyebrowText =
    context === 'account'
      ? 'Account sign-in • Step 2 of 2'
      : 'Checkout verification • Step 2 of 2';

  const isResendDisabled =
    cooldownSecondsLeft > 0 || isResendingOtp || isVerifyingOtp;

  return (
    <SafeAreaView
      edges={['top']}
      style={[styles.safe, { backgroundColor: colors.surface }]}
    >
      <AuthHeader
        backAccessibilityLabel="Back to Phone Number Entry"
        onBackPress={handleBackPress}
      />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.scrollContent,
            {
              paddingBottom: Math.max(insets.bottom, spacing.gutterLg) + spacing.gutterSm,
            },
          ]}
        >
          <View style={styles.mainGroup}>
            <View style={styles.headingGroup}>
              <LahmText variant="labelSm" color={accentColor}>
                {eyebrowText}
              </LahmText>
              <LahmText
                variant="displayLgMobile"
                color="onSurface"
                accessibilityRole="header"
              >
                Enter verification code
              </LahmText>
              <View style={styles.sentRow}>
                <LahmText variant="bodyMd" color="onSurfaceVariant">
                  {'Sent via SMS to '}
                </LahmText>
                <LahmText variant="labelLg" color="onSurface" tabularNums>
                  {maskedPhone}
                </LahmText>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Change mobile number"
                  hitSlop={{ top: 12, bottom: 12, left: 8, right: 8 }}
                  onPress={handleChangeNumber}
                  onPressIn={() => setChangePressed(true)}
                  onPressOut={() => setChangePressed(false)}
                  style={[
                    styles.inlineLink,
                    {
                      backgroundColor: changePressed
                        ? colors.surfaceContainerLow
                        : 'transparent',
                    },
                  ]}
                >
                  <LahmText variant="labelSm" color={accentColor}>
                    Change number
                  </LahmText>
                </Pressable>
              </View>
            </View>

            <View style={styles.form}>
              <View style={styles.otpGroup}>
                <LahmText variant="labelSm" color="onSurface">
                  6-digit verification code
                </LahmText>

                <OtpCodeInput
                  digits={otpDigits}
                  hasError={Boolean(otpError) || isOtpExpired}
                  disabled={isVerifyingOtp || isResendingOtp}
                  onChangeDigits={handleChangeDigits}
                />

                <LahmText
                  variant="bodySm"
                  color={isOtpExpired ? 'error' : 'onSurfaceVariant'}
                  accessibilityLiveRegion="polite"
                >
                  {isOtpExpired
                    ? 'This code has expired. Tap Resend OTP to receive a new code.'
                    : 'Code expires in 5 minutes.'}
                </LahmText>
              </View>

              {isOffline ? (
                <LahmBanner
                  tone="warning"
                  title="You are offline"
                  message="Reconnect to verify your code or resend an SMS."
                  icon={
                    <Ionicons
                      name="cloud-offline-outline"
                      size={18}
                      color={colors.warning}
                    />
                  }
                />
              ) : null}

              {otpError ? (
                <LahmBanner
                  tone="error"
                  message={otpError}
                  icon={
                    <Ionicons
                      name="alert-circle-outline"
                      size={18}
                      color={colors.error}
                    />
                  }
                />
              ) : null}

              <LahmButton
                variant="primary"
                label={isVerifyingOtp ? 'Verifying...' : 'Verify & Continue'}
                loading={isVerifyingOtp}
                disabled={isVerifyingOtp || isResendingOtp}
                fullWidth
                onPress={handleVerify}
                style={styles.verifyButton}
              />

              <View style={styles.resendRow}>
                <LahmText
                  variant="bodySm"
                  color="onSurfaceVariant"
                  tabularNums
                  accessibilityLiveRegion="polite"
                >
                  {cooldownSecondsLeft > 0
                    ? `Resend code in ${cooldownSecondsLeft}s`
                    : 'Did not receive the SMS?'}
                </LahmText>

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Resend OTP"
                  accessibilityState={{
                    disabled: isResendDisabled,
                    busy: isResendingOtp,
                  }}
                  disabled={isResendDisabled}
                  hitSlop={4}
                  onPress={handleResend}
                  onPressIn={() => setResendPressed(true)}
                  onPressOut={() => setResendPressed(false)}
                  style={[
                    styles.resendButton,
                    {
                      backgroundColor:
                        !isResendDisabled && resendPressed
                          ? colors.surfaceContainerLow
                          : 'transparent',
                    },
                  ]}
                >
                  <LahmText
                    variant="labelSm"
                    color={isResendDisabled ? 'onSurfaceVariant' : accentColor}
                    maxFontSizeMultiplier={1.35}
                  >
                    {isResendingOtp ? 'Sending...' : 'Resend OTP'}
                  </LahmText>
                </Pressable>
              </View>
            </View>
          </View>

          <CartPreservationBanner variant="otp" />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  stateWrap: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: spacing.pageMargin,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'space-between',
    paddingHorizontal: spacing.pageMargin,
    paddingTop: spacing.gutterLg,
    gap: spacing.gutterLg,
  },
  mainGroup: {
    gap: spacing.gutterLg,
  },
  headingGroup: {
    gap: spacing.gutterSm,
  },
  sentRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: spacing.gutterXs,
  },
  inlineLink: {
    paddingHorizontal: spacing.gutterXs,
    paddingVertical: 2,
    borderRadius: radii.sm,
  },
  form: {
    gap: spacing.gutterMd,
  },
  otpGroup: {
    gap: spacing.gutterSm,
  },
  verifyButton: {
    minHeight: 48,
  },
  resendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.gutterSm,
    paddingTop: spacing.gutterXs,
  },
  resendButton: {
    minHeight: 36,
    paddingHorizontal: 10,
    borderRadius: radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
