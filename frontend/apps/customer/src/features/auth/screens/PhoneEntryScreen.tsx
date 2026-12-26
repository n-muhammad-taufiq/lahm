import { Ionicons } from '@expo/vector-icons';
import { layout, radii, spacing, tabularNumsStyle, typography } from '@lahm/tokens';
import { LahmBanner, LahmButton, LahmText, useLahmTheme } from '@lahm/ui';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
  type TextInputInstance,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { AuthHeader } from '../components/AuthHeader';
import { CartPreservationBanner } from '../components/CartPreservationBanner';
import { usePhoneOtpAuth } from '../hooks/usePhoneOtpAuth';
import { usePhoneOtpFlowStore } from '../stores/usePhoneOtpFlowStore';
import { normalizeAuthContext } from '../types/auth.types';

export default function PhoneEntryScreen() {
  const { colors, isDark } = useLahmTheme();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ context?: string | string[] }>();
  const entryContext = normalizeAuthContext(params.context);
  const setContext = usePhoneOtpFlowStore((state) => state.setContext);

  const [isFocused, setIsFocused] = useState(false);
  const phoneInputRef = useRef<TextInputInstance | null>(null);

  const {
    phoneDigits,
    isOffline,
    phoneValidationError,
    requestError,
    isSendingOtp,
    updatePhoneInput,
    sendOtp,
  } = usePhoneOtpAuth();

  useEffect(() => {
    setContext(entryContext);
  }, [entryContext, setContext]);

  const handleBackPress = useCallback(() => {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace('/');
  }, []);

  const handleSubmit = useCallback(() => {
    setContext(entryContext);
    void (async () => {
      const outcome = await sendOtp();
      if (outcome === 'invalid') {
        phoneInputRef.current?.focus();
        return;
      }
      if (outcome === 'sent') {
        router.push('/auth/otp');
      }
    })();
  }, [entryContext, sendOtp, setContext]);

  const accentColor = isDark ? 'primary' : 'primaryHover';
  const eyebrowText =
    entryContext === 'account'
      ? 'Account sign-in • Step 1 of 2'
      : 'Checkout verification • Step 1 of 2';
  const subtitleText =
    entryContext === 'account'
      ? 'We will send a one-time verification code (OTP) by SMS so you can sign in.'
      : 'We will send a one-time verification code (OTP) by SMS so you can place your order.';

  const inputBorderColor = phoneValidationError
    ? colors.error
    : isFocused
      ? colors.primary
      : colors.outlineVariant;

  return (
    <SafeAreaView
      edges={['top']}
      style={[styles.safe, { backgroundColor: colors.surface }]}
    >
      <AuthHeader
        backAccessibilityLabel="Back to previous screen"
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
                Verify your mobile number
              </LahmText>
              <LahmText variant="bodyMd" color="onSurfaceVariant">
                {subtitleText}
              </LahmText>
            </View>

            <View style={styles.form}>
              <View style={styles.fieldGroup}>
                <LahmText variant="labelSm" color="onSurface">
                  Mobile number
                </LahmText>

                <View style={styles.phoneRow}>
                  <View
                    accessibilityLabel="Country code India plus 91"
                    style={[
                      styles.countryBadge,
                      {
                        backgroundColor: colors.surfaceContainerLow,
                        borderColor: colors.outlineVariant,
                      },
                    ]}
                  >
                    <LahmText
                      variant="bodyMd"
                      color="onSurface"
                      tabularNums
                      maxFontSizeMultiplier={1.35}
                    >
                      IN +91
                    </LahmText>
                  </View>

                  <View
                    style={[
                      styles.inputWrapper,
                      {
                        backgroundColor: colors.surfaceContainerLow,
                        borderColor: inputBorderColor,
                        borderWidth: isFocused
                          ? layout.focusRingWidth
                          : layout.hairlineWidth,
                      },
                    ]}
                  >
                    <TextInput
                      ref={phoneInputRef}
                      value={phoneDigits}
                      onChangeText={updatePhoneInput}
                      onFocus={() => setIsFocused(true)}
                      onBlur={() => setIsFocused(false)}
                      onSubmitEditing={handleSubmit}
                      editable={!isSendingOtp}
                      keyboardType="number-pad"
                      textContentType="telephoneNumber"
                      autoComplete="tel-national"
                      maxLength={10}
                      returnKeyType="done"
                      placeholder="10-digit mobile number"
                      placeholderTextColor={colors.onSurfaceVariant}
                      accessibilityLabel="10-digit Indian mobile number"
                      style={[
                        styles.input,
                        tabularNumsStyle,
                        {
                          color: colors.onSurface,
                          fontFamily: typography.bodyMd.fontFamily,
                          fontSize: typography.bodyMd.fontSize,
                          lineHeight: typography.bodyMd.lineHeight,
                        },
                      ]}
                    />
                  </View>
                </View>

                {phoneValidationError ? (
                  <LahmText
                    variant="bodySm"
                    color="error"
                    accessibilityLiveRegion="polite"
                  >
                    {phoneValidationError}
                  </LahmText>
                ) : null}
              </View>

              {isOffline ? (
                <LahmBanner
                  tone="warning"
                  title="You are offline"
                  message="Reconnect to the internet to receive an SMS verification code."
                  icon={
                    <Ionicons
                      name="cloud-offline-outline"
                      size={18}
                      color={colors.warning}
                    />
                  }
                />
              ) : null}

              {requestError ? (
                <LahmBanner
                  tone="error"
                  message={requestError}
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
                label={isSendingOtp ? 'Sending OTP...' : 'Send OTP'}
                loading={isSendingOtp}
                disabled={isSendingOtp}
                fullWidth
                onPress={handleSubmit}
                style={styles.submitButton}
              />
            </View>
          </View>

          <CartPreservationBanner variant="phone" />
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
  form: {
    gap: spacing.gutterMd,
  },
  fieldGroup: {
    gap: 6,
  },
  phoneRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: spacing.gutterSm,
  },
  countryBadge: {
    height: 48,
    paddingHorizontal: 14,
    borderRadius: radii.default,
    borderWidth: layout.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inputWrapper: {
    flex: 1,
    height: 48,
    paddingHorizontal: 14,
    borderRadius: radii.default,
    justifyContent: 'center',
  },
  input: {
    flex: 1,
    minHeight: layout.minTouchTarget,
    paddingVertical: 0,
    includeFontPadding: false,
  },
  submitButton: {
    minHeight: 48,
  },
});
