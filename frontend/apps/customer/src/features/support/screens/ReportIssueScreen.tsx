import { Ionicons } from '@expo/vector-icons';
import { layout, radii, spacing } from '@lahm/tokens';
import {
  LahmBanner,
  LahmButton,
  LahmInput,
  LahmText,
  useLahmTheme,
} from '@lahm/ui';
import { router } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { AffectedItemsSelector } from '../components/AffectedItemsSelector';
import { EvidencePhotoUploader } from '../components/EvidencePhotoUploader';
import { RefundDestinationPicker } from '../components/RefundDestinationPicker';
import { ReportIssueHeader } from '../components/ReportIssueHeader';
import { SelectReasonSheet } from '../components/SelectReasonSheet';
import { useReportIssue } from '../hooks/useReportIssue';
import {
  getPolicyCopyForFlow,
  type ReportFlowMode,
} from '../types/reportIssue.types';

export type ReportIssueScreenProps = {
  routeOrderId?: string | null;
  initialFlow?: string | null;
  initialTopic?: string | null;
};

const FLOW_TABS: readonly { mode: ReportFlowMode; label: string }[] = [
  { mode: 'food', label: 'Food / Meat' },
  { mode: 'clothing', label: 'Clothing Return' },
  { mode: 'general', label: 'General' },
];

export default function ReportIssueScreen({
  routeOrderId,
  initialFlow,
  initialTopic,
}: ReportIssueScreenProps) {
  const { colors } = useLahmTheme();
  const insets = useSafeAreaInsets();

  const {
    isAuthenticated,
    isOffline,
    activeFlow,
    isFoodFlowAllowed,
    isClothingFlowAllowed,
    eligibleOrders,
    orderDetail,
    eligibility,
    isLoadingContext,
    contextLoadError,
    itemQuantities,
    reasonOptions,
    selectedReason,
    description,
    setDescription,
    descriptionValidationError,
    itemSelectionError,
    photoValidationError,
    photos,
    maxPhotos,
    permissionNotice,
    openDeviceSettings,
    dismissPermissionNotice,
    destinations,
    isLoadingDestinations,
    destinationsLoadError,
    selectedDestinationId,
    setSelectedDestinationId,
    isSavingDestination,
    destinationError,
    clearDestinationError,
    saveNewDestination,
    isSubmitting,
    submitError,
    submitResult,
    sessionExpiredNotice,
    hasUnsavedChanges,
    selectFlow,
    selectEligibleOrder,
    toggleItemSelection,
    adjustItemQuantity,
    selectReasonCode,
    pickPhoto,
    retryPhotoUpload,
    removePhoto,
    submitForm,
    dismissSessionExpiredNotice,
    refetchDestinations,
  } = useReportIssue({
    routeOrderId,
    initialFlow,
    initialTopic,
  });

  const [reasonSheetOpen, setReasonSheetOpen] = useState(false);

  const navigateBack = useCallback(() => {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace('/support');
  }, []);

  const handleBackPress = useCallback(() => {
    if (!hasUnsavedChanges) {
      navigateBack();
      return;
    }
    Alert.alert(
      'Discard draft?',
      'You have entered details or attached photos that have not been submitted.',
      [
        { text: 'Keep editing', style: 'cancel' },
        { text: 'Discard', style: 'destructive', onPress: navigateBack },
      ],
    );
  }, [hasUnsavedChanges, navigateBack]);

  const handleSignInPress = useCallback(() => {
    router.push({
      pathname: '/auth/phone',
      params: { context: 'account' },
    });
  }, []);

  const handleTrackSubmitted = useCallback(() => {
    if (submitResult?.ticketId) {
      router.replace({
        pathname: '/support/[ticketId]',
        params: { ticketId: submitResult.ticketId },
      });
      return;
    }
    router.replace('/support');
  }, [submitResult]);

  const reasonFieldLabel =
    activeFlow === 'clothing'
      ? 'Return reason'
      : activeFlow === 'general'
        ? 'Support category'
        : 'Issue category';

  const submitButtonLabel =
    activeFlow === 'clothing'
      ? 'Submit return request'
      : activeFlow === 'general'
        ? 'Submit request'
        : 'Submit issue';

  const isOrderBoundFlow = activeFlow === 'food' || activeFlow === 'clothing';
  const formLocked = Boolean(submitResult);

  return (
    <SafeAreaView
      edges={['top']}
      style={[styles.safe, { backgroundColor: colors.surface }]}
    >
      <ReportIssueHeader
        flow={activeFlow}
        orderNumber={orderDetail?.orderNumber ?? null}
        outletName={orderDetail?.outlet.name ?? null}
        onBackPress={handleBackPress}
      />

      {!isAuthenticated ? (
        <View style={styles.guestWrap}>
          {sessionExpiredNotice ? (
            <LahmBanner
              tone="warning"
              title="Session expired"
              message="Please sign in again to submit an order issue or return request."
              icon={
                <Ionicons
                  name="warning-outline"
                  size={18}
                  color={colors.warning}
                />
              }
              action={
                <LahmButton
                  variant="tertiary"
                  label="Dismiss"
                  onPress={dismissSessionExpiredNotice}
                />
              }
            />
          ) : null}

          <View
            style={[
              styles.guestCard,
              { backgroundColor: colors.surfaceContainerLow },
            ]}
          >
            <View
              style={[
                styles.guestIconCircle,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.outlineVariant,
                },
              ]}
            >
              <Ionicons
                name="document-text-outline"
                size={26}
                color={colors.onSurfaceVariant}
              />
            </View>
            <View style={styles.guestCopy}>
              <LahmText
                variant="headlineSm"
                color="onSurface"
                style={styles.centeredText}
              >
                Sign in to report an issue
              </LahmText>
              <LahmText
                variant="bodyMd"
                color="onSurfaceVariant"
                style={styles.centeredText}
              >
                Verify your mobile number to attach photo evidence, choose a refund destination, or request a clothing return.
              </LahmText>
            </View>
            <LahmButton
              variant="primary"
              label="Sign in to continue"
              onPress={handleSignInPress}
              fullWidth
            />
          </View>
        </View>
      ) : isLoadingContext && !orderDetail && routeOrderId ? (
        <View accessibilityLiveRegion="polite" style={styles.loadingWrap}>
          <ActivityIndicator size="small" color={colors.primary} />
          <LahmText variant="bodyMd" color="onSurfaceVariant">
            Checking order eligibility...
          </LahmText>
        </View>
      ) : (
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.flexContainer}
        >
          <ScrollView
            keyboardDismissMode="on-drag"
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={[
              styles.scrollContent,
              { paddingBottom: Math.max(insets.bottom, 24) + 12 },
            ]}
          >
            {isOffline ? (
              <LahmBanner
                tone="warning"
                title="You are offline"
                message="You can continue filling out details, but photo uploads and submission require a connection."
                icon={
                  <Ionicons
                    name="cloud-offline-outline"
                    size={18}
                    color={colors.warning}
                  />
                }
              />
            ) : null}

            {/* Request Flow Switcher */}
            <View style={styles.flowSection}>
              <LahmText variant="bodySm" color="onSurfaceVariant">
                Request flow by category
              </LahmText>
              <View
                style={[
                  styles.flowTabsBar,
                  { backgroundColor: colors.surfaceContainerLow },
                ]}
              >
                {FLOW_TABS.map((tab) => {
                  const selected = activeFlow === tab.mode;
                  const disabledByOrder =
                    formLocked ||
                    (tab.mode === 'food' && !isFoodFlowAllowed) ||
                    (tab.mode === 'clothing' && !isClothingFlowAllowed);

                  return (
                    <Pressable
                      key={tab.mode}
                      accessibilityRole="tab"
                      accessibilityState={{
                        selected,
                        disabled: disabledByOrder,
                      }}
                      disabled={disabledByOrder}
                      hitSlop={4}
                      onPress={() => selectFlow(tab.mode)}
                      style={[
                        styles.flowTab,
                        selected
                          ? {
                              backgroundColor: colors.surface,
                              borderColor: colors.outlineVariant,
                              borderWidth: layout.hairlineWidth,
                            }
                          : null,
                        disabledByOrder && !selected ? styles.disabledTab : null,
                      ]}
                    >
                      <LahmText
                        variant="labelSm"
                        color={selected ? 'primaryHover' : 'onSurfaceVariant'}
                        numberOfLines={1}
                      >
                        {tab.label}
                      </LahmText>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* Context Error or Policy Lock Banner */}
            {contextLoadError ? (
              <LahmBanner
                tone="warning"
                title="Order context unavailable"
                message={contextLoadError}
                icon={
                  <Ionicons
                    name="warning-outline"
                    size={18}
                    color={colors.warning}
                  />
                }
              />
            ) : null}

            {eligibility?.lockReason ? (
              <LahmBanner
                tone="warning"
                title="Order reporting restricted"
                message={eligibility.lockReason}
                icon={
                  <Ionicons
                    name="lock-closed-outline"
                    size={18}
                    color={colors.warning}
                  />
                }
              />
            ) : null}

            {/* Policy Notice */}
            <View
              accessibilityLiveRegion="polite"
              style={[
                styles.policyBox,
                {
                  backgroundColor: colors.surfaceContainerLow,
                  borderColor: colors.outlineVariant,
                },
              ]}
            >
              <Ionicons
                name="information-circle-outline"
                size={20}
                color={colors.primaryHover}
                style={styles.policyIcon}
              />
              <LahmText
                variant="bodySm"
                color="onSurfaceVariant"
                style={styles.policyText}
              >
                {getPolicyCopyForFlow(activeFlow)}
              </LahmText>
            </View>

            {/* Affected Order & Item Context */}
            {isOrderBoundFlow ? (
              <AffectedItemsSelector
                flow={activeFlow}
                routeOrderId={routeOrderId ?? null}
                eligibleOrders={eligibleOrders}
                orderDetail={orderDetail}
                itemQuantities={itemQuantities}
                clothingAttemptCount={eligibility?.clothingAttemptCount ?? 1}
                clothingMaxAttempts={eligibility?.clothingMaxAttempts ?? 2}
                validationError={itemSelectionError}
                onSelectOrder={selectEligibleOrder}
                onToggleItem={(id) => {
                  if (!formLocked) {
                    toggleItemSelection(id);
                  }
                }}
                onAdjustQuantity={(id, delta, maxQty) => {
                  if (!formLocked) {
                    adjustItemQuantity(id, delta, maxQty);
                  }
                }}
              />
            ) : null}

            {/* Reason Selector Field (Replaces web <select>) */}
            <View style={styles.fieldGroup}>
              <LahmText variant="labelSm" color="onSurface">
                {reasonFieldLabel}
              </LahmText>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${reasonFieldLabel}: ${selectedReason.label}`}
                accessibilityHint="Opens reason selection sheet"
                disabled={formLocked}
                onPress={() => setReasonSheetOpen(true)}
                style={[
                  styles.reasonSelectField,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.outlineVariant,
                  },
                ]}
              >
                <LahmText
                  variant="bodyMd"
                  color="onSurface"
                  numberOfLines={1}
                  style={styles.reasonFieldText}
                >
                  {selectedReason.label}
                </LahmText>
                <Ionicons
                  name="chevron-down"
                  size={20}
                  color={colors.onSurfaceVariant}
                />
              </Pressable>
            </View>

            {/* Problem Description */}
            <LahmInput
              label="Describe the problem"
              placeholder="Share what happened so our team can review your request..."
              value={description}
              onChangeText={setDescription}
              multiline
              numberOfLines={4}
              textAlignVertical="top"
              disabled={formLocked || isSubmitting}
              error={descriptionValidationError}
              inputStyle={styles.multilineInput}
            />

            {/* Signed Photo Evidence Uploader */}
            <EvidencePhotoUploader
              photos={photos}
              maxPhotos={maxPhotos}
              required={isOrderBoundFlow}
              validationError={photoValidationError}
              permissionNotice={permissionNotice}
              disabled={formLocked || isSubmitting}
              onPickPhoto={(source) => {
                void pickPhoto(source);
              }}
              onRetryPhoto={retryPhotoUpload}
              onRemovePhoto={removePhoto}
              onOpenSettings={openDeviceSettings}
              onDismissPermissionNotice={dismissPermissionNotice}
            />

            {/* Immutable Refund Destination Picker */}
            {isOrderBoundFlow ? (
              <RefundDestinationPicker
                destinations={destinations}
                isLoading={isLoadingDestinations}
                loadError={destinationsLoadError}
                selectedDestinationId={selectedDestinationId}
                isSavingNew={isSavingDestination}
                saveError={destinationError}
                disabled={formLocked || isSubmitting}
                onSelectDestination={setSelectedDestinationId}
                onRetryLoad={() => {
                  void refetchDestinations();
                }}
                onClearSaveError={clearDestinationError}
                onCreateNewDestination={saveNewDestination}
              />
            ) : null}

            {/* Submission Error Banner (Form & Uploaded Photos Preserved) */}
            {submitError ? (
              <LahmBanner
                tone="error"
                title="Submission failed"
                message={submitError}
                icon={
                  <Ionicons
                    name="alert-circle-outline"
                    size={18}
                    color={colors.error}
                  />
                }
              />
            ) : null}

            {/* Submitted Success Banner */}
            {submitResult ? (
              <LahmBanner
                tone="success"
                title={`Request submitted (${submitResult.referenceCode})`}
                message={submitResult.message}
                icon={
                  <Ionicons
                    name="checkmark-circle"
                    size={18}
                    color={colors.success}
                  />
                }
                action={
                  <LahmButton
                    variant="tertiary"
                    label="Track request status"
                    onPress={handleTrackSubmitted}
                  />
                }
              />
            ) : null}

            {/* Submit Button & Honest Disclaimer */}
            <View style={styles.submitBlock}>
              <LahmButton
                variant="primary"
                label={submitButtonLabel}
                loading={isSubmitting}
                disabled={isSubmitting || Boolean(submitResult)}
                fullWidth
                onPress={submitForm}
              />
              <LahmText
                variant="bodySm"
                color="onSurfaceVariant"
                style={styles.disclaimerText}
              >
                Submitting a request starts a review and does not guarantee approval or an immediate refund.
              </LahmText>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      )}

      <SelectReasonSheet
        visible={reasonSheetOpen}
        title={reasonFieldLabel}
        options={reasonOptions}
        selectedCode={selectedReason.code}
        onSelect={selectReasonCode}
        onClose={() => setReasonSheetOpen(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  flexContainer: {
    flex: 1,
  },
  guestWrap: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: spacing.pageMargin,
    gap: spacing.gutterMd,
  },
  guestCard: {
    borderRadius: radii.md,
    padding: spacing.gutterLg,
    alignItems: 'center',
    gap: spacing.gutterCard,
  },
  guestIconCircle: {
    width: 56,
    height: 56,
    borderRadius: radii.full,
    borderWidth: layout.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  guestCopy: {
    maxWidth: 300,
    alignItems: 'center',
    gap: spacing.gutterXs,
  },
  centeredText: {
    textAlign: 'center',
  },
  loadingWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.gutterSm,
  },
  scrollContent: {
    paddingHorizontal: spacing.pageMargin,
    paddingTop: 16,
    gap: 18,
  },
  flowSection: {
    gap: spacing.gutterSm,
  },
  flowTabsBar: {
    flexDirection: 'row',
    gap: 6,
    padding: 4,
    borderRadius: radii.md,
  },
  flowTab: {
    flex: 1,
    minHeight: 38,
    paddingHorizontal: 8,
    borderRadius: radii.default,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabledTab: {
    opacity: 0.45,
  },
  policyBox: {
    padding: 12,
    borderRadius: radii.md,
    borderWidth: layout.hairlineWidth,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  policyIcon: {
    marginTop: 2,
    flexShrink: 0,
  },
  policyText: {
    flex: 1,
  },
  fieldGroup: {
    gap: 6,
  },
  reasonSelectField: {
    minHeight: layout.minTouchTarget,
    paddingHorizontal: 12,
    borderRadius: radii.default,
    borderWidth: layout.hairlineWidth,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.gutterSm,
  },
  reasonFieldText: {
    flex: 1,
  },
  multilineInput: {
    minHeight: 88,
    paddingTop: 10,
    paddingBottom: 10,
  },
  submitBlock: {
    gap: spacing.gutterSm,
    paddingTop: 4,
  },
  disclaimerText: {
    textAlign: 'center',
  },
});
