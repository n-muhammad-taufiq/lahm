import { Ionicons } from '@expo/vector-icons';
import { layout, radii, spacing } from '@lahm/tokens';
import { LahmBanner, LahmButton, LahmText, useLahmTheme } from '@lahm/ui';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import type {
  ConfirmLocationOutcome,
  DraftDeliveryLocation,
} from '../types/location.types';

export type SelectedAddressCardProps = {
  draftLocation: DraftDeliveryLocation | null;
  confirmOutcome: ConfirmLocationOutcome;
  onEditPress: () => void;
  onContinueBrowsing: () => void;
  onRetryConfirm: () => void;
};

export function SelectedAddressCard({
  draftLocation,
  confirmOutcome,
  onEditPress,
  onContinueBrowsing,
  onRetryConfirm,
}: SelectedAddressCardProps) {
  const { colors, isDark } = useLahmTheme();
  const [editPressed, setEditPressed] = useState(false);
  const actionColor = isDark ? 'primary' : 'primaryHover';
  const showPendingNote = draftLocation !== null && confirmOutcome.kind === 'idle';
  const canEdit = draftLocation !== null;

  return (
    <View style={styles.container}>
      <View
        style={[
          styles.card,
          { backgroundColor: colors.surfaceContainerLow },
        ]}
      >
        <View style={styles.content}>
          <Ionicons
            name="location"
            size={20}
            color={draftLocation ? colors.primary : colors.secondaryText}
            style={styles.pin}
          />
          <View style={styles.copy}>
            <LahmText variant="titleMd" color="onSurface">
              {draftLocation ? draftLocation.title : 'No location selected yet'}
            </LahmText>
            <LahmText variant="bodySm" color="onSurfaceVariant">
              {draftLocation
                ? draftLocation.addressLine
                : 'Use device GPS or select a saved address to continue.'}
            </LahmText>
            {showPendingNote ? (
              <LahmText variant="bodySm" color="onSurfaceVariant" style={styles.note}>
                Availability will be checked when you confirm this location.
              </LahmText>
            ) : null}
          </View>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Edit selected address details"
          accessibilityState={{ disabled: !canEdit }}
          disabled={!canEdit}
          onPress={onEditPress}
          onPressIn={() => setEditPressed(true)}
          onPressOut={() => setEditPressed(false)}
          hitSlop={4}
          style={[
            styles.editButton,
            !canEdit ? styles.editDisabled : undefined,
            canEdit && editPressed ? { backgroundColor: colors.surfaceContainer } : undefined,
          ]}
        >
          <LahmText
            variant="labelSm"
            color={canEdit ? actionColor : 'onSurfaceVariant'}
            maxFontSizeMultiplier={1.3}
          >
            Edit
          </LahmText>
        </Pressable>
      </View>

      {confirmOutcome.kind === 'unserviceable' ? (
        <LahmBanner
          tone="warning"
          title="Outside current service area"
          message={confirmOutcome.message}
          icon={<Ionicons name="alert-circle-outline" size={18} color={colors.warning} />}
          action={
            <LahmButton
              variant="secondary"
              label="Continue Browsing"
              onPress={onContinueBrowsing}
            />
          }
        />
      ) : null}

      {confirmOutcome.kind === 'confirmed' ? (
        <LahmBanner
          tone="success"
          message={confirmOutcome.message}
          icon={<Ionicons name="checkmark-circle" size={18} color={colors.success} />}
        />
      ) : null}

      {confirmOutcome.kind === 'unverified_saved' ? (
        <LahmBanner
          tone="info"
          title="Saved without live verification"
          message={confirmOutcome.message}
          icon={<Ionicons name="information-circle-outline" size={18} color={colors.info} />}
          action={
            <LahmButton
              variant="secondary"
              label="Continue Browsing"
              onPress={onContinueBrowsing}
            />
          }
        />
      ) : null}

      {confirmOutcome.kind === 'error' ? (
        <LahmBanner
          tone="error"
          title="Could not verify location"
          message={confirmOutcome.message}
          icon={<Ionicons name="alert-circle-outline" size={18} color={colors.error} />}
          action={
            <LahmButton
              variant="secondary"
              label="Retry"
              onPress={onRetryConfirm}
            />
          }
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.gutterSm,
  },
  card: {
    borderRadius: radii.md,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.gutterSm,
  },
  content: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  pin: {
    marginTop: 2,
  },
  copy: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  note: {
    marginTop: spacing.gutterXs,
  },
  editButton: {
    minWidth: layout.minTouchTarget,
    minHeight: layout.minTouchTarget,
    borderRadius: radii.default,
    paddingHorizontal: spacing.gutterSm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  editDisabled: {
    opacity: 0.55,
  },
});
