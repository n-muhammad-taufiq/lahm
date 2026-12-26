import { Ionicons } from '@expo/vector-icons';
import { LahmApiError } from '@lahm/api';
import { layout, radii, spacing } from '@lahm/tokens';
import {
  LahmBanner,
  LahmButton,
  LahmEmptyState,
  LahmErrorState,
  LahmInput,
  LahmSkeleton,
  LahmText,
  useLahmTheme,
} from '@lahm/ui';
import { router } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { AuthHeader } from '../components/AuthHeader';
import { CartPreservationBanner } from '../components/CartPreservationBanner';
import { useCustomerDetails } from '../hooks/useCustomerDetails';
import { FULL_NAME_MAX_LENGTH } from '../types/auth.types';

function resolveErrorMessage(error: unknown, fallback: string): string {
  return error instanceof LahmApiError ? error.message : fallback;
}

export default function CustomerDetailsScreen() {
  const { colors, isDark } = useLahmTheme();
  const insets = useSafeAreaInsets();
  const [cartChoiceGuardVisible, setCartChoiceGuardVisible] = useState(false);

  const {
    hasSessionToken,
    isOffline,
    isProfileLoading,
    profileLoadError,
    context,
    maskedVerifiedPhone,
    fullName,
    nameError,
    submitError,
    isSubmitting,
    updateFullNameInput,
    submitCustomerDetails,
    retryProfileLoad,
  } = useCustomerDetails();

  const accentColor = isDark ? 'primary' : 'primaryHover';
  const destinationRoute = context === 'checkout' ? '/cart' : '/';

  const handleBackPress = useCallback(() => {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace(destinationRoute);
  }, [destinationRoute]);

  const handleContinue = useCallback(() => {
    void (async () => {
      const outcome = await submitCustomerDetails();
      if (outcome === 'needs_cart_choice') {
        setCartChoiceGuardVisible(true);
        return;
      }
      if (outcome === 'ready') {
        router.replace(destinationRoute);
      }
    })();
  }, [destinationRoute, submitCustomerDetails]);

  if (!hasSessionToken) {
    return (
      <SafeAreaView
        edges={['top']}
        style={[styles.safe, { backgroundColor: colors.surface }]}
      >
        <AuthHeader
          backAccessibilityLabel="Back"
          onBackPress={handleBackPress}
        />
        <View style={styles.stateWrap}>
          <LahmEmptyState
            title="Verification required"
            description="Please verify your mobile number before adding customer details."
            icon={
              <Ionicons
                name="shield-checkmark-outline"
                size={28}
                color={colors.onSurfaceVariant}
              />
            }
            actionLabel="Verify mobile number"
            onActionPress={() => router.replace('/auth/phone')}
          />
        </View>
      </SafeAreaView>
    );
  }

  if (cartChoiceGuardVisible) {
    return (
      <SafeAreaView
        edges={['top']}
        style={[styles.safe, { backgroundColor: colors.surface }]}
      >
        <AuthHeader
          backAccessibilityLabel="Back"
          onBackPress={() => router.replace(destinationRoute)}
        />
        <View style={styles.stateWrap}>
          <LahmEmptyState
            title="Profile saved"
            description="You also have items saved on your account alongside your guest cart. Cart choice (CUS-CART-002) will let you choose which cart to keep — carts are never merged automatically."
            icon={
              <Ionicons
                name="checkmark-circle-outline"
                size={32}
                color={colors.primary}
              />
            }
            actionLabel={context === 'checkout' ? 'Return to Cart' : 'Continue'}
            onActionPress={() => router.replace(destinationRoute)}
          />
        </View>
      </SafeAreaView>
    );
  }

  if (isProfileLoading) {
    return (
      <SafeAreaView
        edges={['top']}
        style={[styles.safe, { backgroundColor: colors.surface }]}
      >
        <AuthHeader
          backAccessibilityLabel="Back"
          onBackPress={handleBackPress}
        />
        <View style={styles.skeletonWrap}>
          <LahmSkeleton width="42%" height={14} radius="sm" />
          <LahmSkeleton width="66%" height={28} radius="sm" />
          <LahmSkeleton width="88%" height={18} radius="sm" />
          <LahmSkeleton width="100%" height={48} radius="default" tone="low" />
          <LahmSkeleton width="100%" height={48} radius="default" tone="low" />
          <LahmSkeleton width="100%" height={48} radius="default" />
        </View>
      </SafeAreaView>
    );
  }

  if (profileLoadError) {
    return (
      <SafeAreaView
        edges={['top']}
        style={[styles.safe, { backgroundColor: colors.surface }]}
      >
        <AuthHeader
          backAccessibilityLabel="Back"
          onBackPress={handleBackPress}
        />
        <View style={styles.stateWrap}>
          <LahmErrorState
            title="Could not load profile"
            description={resolveErrorMessage(
              profileLoadError,
              'Unable to load your verified details right now. Please try again.',
            )}
            icon={
              <Ionicons
                name="alert-circle-outline"
                size={28}
                color={colors.error}
              />
            }
            onRetry={() => void retryProfileLoad()}
          />
        </View>
      </SafeAreaView>
    );
  }

  const eyebrowText =
    context === 'account'
      ? 'Complete your profile'
      : 'Complete checkout profile';

  return (
    <SafeAreaView
      edges={['top']}
      style={[styles.safe, { backgroundColor: colors.surface }]}
    >
      <AuthHeader
        backAccessibilityLabel="Back to OTP Verification"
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
                A little about you
              </LahmText>
              <LahmText variant="bodyMd" color="onSurfaceVariant">
                Add your full name so the outlet and delivery partner can identify your order.
              </LahmText>
            </View>

            <View style={styles.fieldGroup}>
              <LahmText variant="labelSm" color="onSurfaceVariant">
                Verified mobile number
              </LahmText>
              <View
                accessible
                accessibilityRole="text"
                accessibilityState={{ disabled: true }}
                accessibilityLabel={`Verified mobile number ${maskedVerifiedPhone}, read only`}
                style={[
                  styles.readonlyPhoneBox,
                  {
                    backgroundColor: colors.surfaceContainerLow,
                    borderColor: colors.outlineVariant,
                  },
                ]}
              >
                <LahmText variant="bodyMd" color="onSurface" tabularNums>
                  {maskedVerifiedPhone}
                </LahmText>
                <View style={styles.verifiedBadge}>
                  <Ionicons
                    name="checkmark-circle"
                    size={16}
                    color={colors[accentColor]}
                  />
                  <LahmText variant="labelSm" color={accentColor}>
                    Verified
                  </LahmText>
                </View>
              </View>
            </View>

            <View style={styles.form}>
              <LahmInput
                label="Full name"
                value={fullName}
                onChangeText={updateFullNameInput}
                placeholder="Enter your full name"
                autoComplete="name"
                textContentType="name"
                autoCapitalize="words"
                maxLength={FULL_NAME_MAX_LENGTH}
                returnKeyType="done"
                onSubmitEditing={handleContinue}
                error={nameError ?? undefined}
                disabled={isSubmitting}
              />

              {isOffline ? (
                <LahmBanner
                  tone="warning"
                  title="You are offline"
                  message="Reconnect to save your customer details and continue."
                  icon={
                    <Ionicons
                      name="cloud-offline-outline"
                      size={18}
                      color={colors.warning}
                    />
                  }
                />
              ) : null}

              {submitError ? (
                <LahmBanner
                  tone="error"
                  message={submitError}
                  icon={
                    <Ionicons
                      name="alert-circle-outline"
                      size={18}
                      color={colors.error}
                    />
                  }
                  action={
                    <LahmButton
                      variant="tertiary"
                      label="Retry"
                      loading={isSubmitting}
                      onPress={handleContinue}
                    />
                  }
                />
              ) : null}

              <LahmButton
                variant="primary"
                label={isSubmitting ? 'Saving details...' : 'Continue'}
                loading={isSubmitting}
                disabled={isSubmitting}
                fullWidth
                onPress={handleContinue}
                style={styles.continueButton}
              />
            </View>
          </View>

          <CartPreservationBanner variant="details" />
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
  skeletonWrap: {
    paddingHorizontal: spacing.pageMargin,
    paddingTop: spacing.gutterLg,
    gap: spacing.gutterMd,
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
  fieldGroup: {
    gap: 6,
  },
  readonlyPhoneBox: {
    height: 48,
    paddingHorizontal: 14,
    borderRadius: radii.default,
    borderWidth: layout.hairlineWidth,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.gutterCard,
  },
  verifiedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.gutterXs,
  },
  form: {
    gap: spacing.gutterMd,
  },
  continueButton: {
    minHeight: 48,
  },
});
