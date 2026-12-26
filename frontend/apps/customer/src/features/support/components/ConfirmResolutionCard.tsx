import { Ionicons } from '@expo/vector-icons';
import { layout, radii, spacing } from '@lahm/tokens';
import { LahmBanner, LahmButton, LahmInput, LahmText, useLahmTheme } from '@lahm/ui';
import { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export type ConfirmResolutionCardProps = {
  resolutionSummary?: string | null;
  isConfirming: boolean;
  isReopening: boolean;
  reopenError: string | null;
  onConfirmResolved: () => void;
  onSubmitReopen: (reason: string) => Promise<boolean>;
  onClearReopenError: () => void;
};

export function ConfirmResolutionCard({
  resolutionSummary,
  isConfirming,
  isReopening,
  reopenError,
  onConfirmResolved,
  onSubmitReopen,
  onClearReopenError,
}: ConfirmResolutionCardProps) {
  const { colors } = useLahmTheme();
  const insets = useSafeAreaInsets();
  const [modalVisible, setModalVisible] = useState(false);
  const [reopenReason, setReopenReason] = useState('');
  const [localValidationError, setLocalValidationError] = useState<string | null>(
    null,
  );
  const [closeModalPressed, setCloseModalPressed] = useState(false);

  const handleConfirmPress = () => {
    if (isConfirming || isReopening) {
      return;
    }
    Alert.alert(
      'Confirm & close issue?',
      'Confirming marks this issue as permanently closed. Closed issues remain in your history for reference and cannot receive further replies.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Confirm resolved',
          style: 'default',
          onPress: onConfirmResolved,
        },
      ],
    );
  };

  const openReopenModal = () => {
    if (isConfirming || isReopening) {
      return;
    }
    onClearReopenError();
    setLocalValidationError(null);
    setModalVisible(true);
  };

  const closeReopenModal = () => {
    if (isReopening) {
      return;
    }
    onClearReopenError();
    setLocalValidationError(null);
    setModalVisible(false);
  };

  const handleReopenSubmit = async () => {
    const trimmed = reopenReason.trim();
    if (trimmed.length < 5) {
      setLocalValidationError(
        'Please enter at least 5 characters explaining why this issue still needs attention.',
      );
      return;
    }
    setLocalValidationError(null);
    const succeeded = await onSubmitReopen(trimmed);
    if (succeeded) {
      setReopenReason('');
      setModalVisible(false);
    }
  };

  const displayedReasonError = localValidationError ?? reopenError;

  return (
    <>
      <View
        style={[
          styles.card,
          {
            backgroundColor: colors.surfaceContainerLow,
            borderColor: colors.primary,
          },
        ]}
      >
        <View style={styles.headerRow}>
          <Ionicons
            name="checkmark-circle"
            size={22}
            color={colors.primaryHover}
            style={styles.icon}
          />
          <View style={styles.headerCopy}>
            <LahmText variant="titleMd" color="onSurface">
              Confirm resolution
            </LahmText>
            <LahmText variant="bodySm" color="onSurfaceVariant">
              {resolutionSummary?.trim()
                ? `${resolutionSummary.trim()} This issue remains open until you confirm it has been resolved.`
                : 'Support marked this issue as resolved. This issue remains open until you confirm it has been resolved.'}
            </LahmText>
          </View>
        </View>

        <View style={styles.buttonsRow}>
          <View style={styles.buttonCell}>
            <LahmButton
              variant="primary"
              label="Confirm resolved"
              loading={isConfirming}
              disabled={isConfirming || isReopening}
              fullWidth
              onPress={handleConfirmPress}
            />
          </View>
          <View style={styles.buttonCell}>
            <LahmButton
              variant="secondary"
              label="Reopen issue"
              disabled={isConfirming || isReopening}
              fullWidth
              onPress={openReopenModal}
            />
          </View>
        </View>
      </View>

      <Modal
        visible={modalVisible}
        transparent
        animationType="slide"
        onRequestClose={closeReopenModal}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalRoot}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close reopen modal"
            onPress={closeReopenModal}
            style={styles.backdrop}
          />

          <View
            style={[
              styles.sheet,
              {
                backgroundColor: colors.surface,
                borderTopColor: colors.outlineVariant,
                paddingBottom: Math.max(insets.bottom, 20),
              },
            ]}
          >
            <View style={styles.sheetHeader}>
              <View style={styles.sheetHeaderCopy}>
                <LahmText variant="headlineSm" color="onSurface">
                  Reopen this issue
                </LahmText>
                <LahmText variant="bodySm" color="onSurfaceVariant">
                  Tell our support team what is still unresolved so we can continue assisting you.
                </LahmText>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Close"
                onPress={closeReopenModal}
                onPressIn={() => setCloseModalPressed(true)}
                onPressOut={() => setCloseModalPressed(false)}
                style={[
                  styles.closeBtn,
                  {
                    backgroundColor: closeModalPressed
                      ? colors.surfaceContainer
                      : colors.surfaceContainerLow,
                  },
                ]}
              >
                <Ionicons name="close" size={20} color={colors.onSurface} />
              </Pressable>
            </View>

            {reopenError ? (
              <LahmBanner
                tone="error"
                message={reopenError}
              />
            ) : null}

            <LahmInput
              label="Reason for reopening"
              placeholder="Describe what still needs to be resolved..."
              value={reopenReason}
              onChangeText={(text) => {
                setReopenReason(text);
                if (localValidationError) {
                  setLocalValidationError(null);
                }
                if (reopenError) {
                  onClearReopenError();
                }
              }}
              multiline
              numberOfLines={4}
              maxLength={1000}
              textAlignVertical="top"
              inputStyle={styles.reasonInput}
              error={displayedReasonError ?? undefined}
              hint="Minimum 5 characters required."
              disabled={isReopening}
            />

            <View style={styles.modalActions}>
              <View style={styles.buttonCell}>
                <LahmButton
                  variant="secondary"
                  label="Cancel"
                  disabled={isReopening}
                  fullWidth
                  onPress={closeReopenModal}
                />
              </View>
              <View style={styles.buttonCell}>
                <LahmButton
                  variant="primary"
                  label="Submit & reopen"
                  loading={isReopening}
                  disabled={isReopening}
                  fullWidth
                  onPress={() => {
                    void handleReopenSubmit();
                  }}
                />
              </View>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radii.md,
    borderWidth: layout.hairlineWidth,
    padding: spacing.gutterMd,
    gap: spacing.gutterCard,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  icon: {
    marginTop: 2,
  },
  headerCopy: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  buttonsRow: {
    flexDirection: 'row',
    gap: spacing.gutterSm,
  },
  buttonCell: {
    flex: 1,
  },
  modalRoot: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(17, 20, 19, 0.45)',
  },
  sheet: {
    borderTopLeftRadius: radii.lg,
    borderTopRightRadius: radii.lg,
    borderTopWidth: layout.hairlineWidth,
    paddingHorizontal: spacing.pageMargin,
    paddingTop: spacing.gutterMd,
    gap: spacing.gutterMd,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.gutterSm,
  },
  sheetHeaderCopy: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  closeBtn: {
    width: layout.minTouchTarget,
    height: layout.minTouchTarget,
    borderRadius: radii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reasonInput: {
    minHeight: 104,
    paddingTop: 10,
  },
  modalActions: {
    flexDirection: 'row',
    gap: spacing.gutterSm,
  },
});
