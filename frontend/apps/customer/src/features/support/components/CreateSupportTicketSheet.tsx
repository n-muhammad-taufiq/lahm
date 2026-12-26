import { Ionicons } from '@expo/vector-icons';
import { layout, radii, spacing } from '@lahm/tokens';
import {
  LahmBanner,
  LahmButton,
  LahmInput,
  LahmText,
  useLahmTheme,
} from '@lahm/ui';
import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  SUPPORT_TICKET_CATEGORY_OPTIONS,
  formatOrderReference,
  type CreateSupportTicketPayload,
  type SupportContextualOrder,
  type SupportTicketCategory,
} from '../types/support.types';

export type CreateSupportTicketSheetProps = {
  visible: boolean;
  sessionKey: number;
  initialCategory: SupportTicketCategory;
  initialOrder: SupportContextualOrder | null;
  isOffline: boolean;
  isSubmitting: boolean;
  submitError: string | null;
  onClearSubmitError: () => void;
  onSubmit: (payload: CreateSupportTicketPayload) => Promise<boolean>;
  onClose: () => void;
};

type SheetFormProps = {
  initialCategory: SupportTicketCategory;
  initialOrder: SupportContextualOrder | null;
  isOffline: boolean;
  isSubmitting: boolean;
  submitError: string | null;
  onClearSubmitError: () => void;
  onSubmit: (payload: CreateSupportTicketPayload) => Promise<boolean>;
  onClose: () => void;
};

function CreateSupportTicketForm({
  initialCategory,
  initialOrder,
  isOffline,
  isSubmitting,
  submitError,
  onClearSubmitError,
  onSubmit,
  onClose,
}: SheetFormProps) {
  const { colors } = useLahmTheme();
  const insets = useSafeAreaInsets();

  const [category, setCategory] =
    useState<SupportTicketCategory>(initialCategory);
  const [attachOrder, setAttachOrder] = useState(
    Boolean(initialOrder) &&
      (initialCategory === 'order' || initialCategory === 'delivery'),
  );
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [subjectError, setSubjectError] = useState<string | undefined>();
  const [messageError, setMessageError] = useState<string | undefined>();

  const validateAndSubmit = async () => {
    const trimmedSubject = subject.trim();
    const trimmedMessage = message.trim();
    let hasErrors = false;

    if (trimmedSubject.length < 5) {
      setSubjectError('Please enter a subject of at least 5 characters.');
      hasErrors = true;
    } else if (trimmedSubject.length > 180) {
      setSubjectError('Subject must be 180 characters or fewer.');
      hasErrors = true;
    } else {
      setSubjectError(undefined);
    }

    if (trimmedMessage.length < 10) {
      setMessageError('Please describe the issue in at least 10 characters.');
      hasErrors = true;
    } else {
      setMessageError(undefined);
    }

    if (hasErrors) {
      return;
    }

    const ok = await onSubmit({
      category,
      subject: trimmedSubject,
      message: trimmedMessage,
      ...(attachOrder && initialOrder ? { orderId: initialOrder.id } : {}),
    });

    if (ok) {
      onClose();
    }
  };

  return (
    <View
      style={[
        styles.sheetCard,
        {
          backgroundColor: colors.surface,
          borderTopColor: colors.outlineVariant,
          borderTopWidth: layout.hairlineWidth,
          paddingBottom: Math.max(insets.bottom, spacing.gutterLg),
        },
      ]}
    >
      <View style={styles.sheetHeader}>
        <View style={styles.sheetTitleBlock}>
          <LahmText variant="headlineSm" color="onSurface" accessibilityRole="header">
            New support request
          </LahmText>
          <LahmText variant="bodySm" color="onSurfaceVariant">
            Tell us what happened and our team will follow up.
          </LahmText>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close new support request"
          disabled={isSubmitting}
          hitSlop={4}
          onPress={onClose}
          style={[
            styles.closeButton,
            { backgroundColor: colors.surfaceContainerLow },
          ]}
        >
          <Ionicons name="close" size={20} color={colors.onSurface} />
        </Pressable>
      </View>

      <ScrollView
        keyboardDismissMode="on-drag"
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.formContent}
      >
        {isOffline ? (
          <LahmBanner
            tone="warning"
            title="You are offline"
            message="Reconnect to submit a support request. Any text you type stays preserved."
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

        <View style={styles.fieldGroup}>
          <LahmText variant="labelSm" color="onSurface">
            Topic
          </LahmText>
          <View style={styles.chipsWrap}>
            {SUPPORT_TICKET_CATEGORY_OPTIONS.map((option) => {
              const selected = option.value === category;
              return (
                <Pressable
                  key={option.value}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  disabled={isSubmitting}
                  hitSlop={4}
                  onPress={() => {
                    setCategory(option.value);
                    onClearSubmitError();
                  }}
                  style={[
                    styles.topicChip,
                    {
                      backgroundColor: selected
                        ? colors.primary
                        : colors.surfaceContainerLow,
                      borderColor: selected
                        ? colors.primary
                        : colors.outlineVariant,
                      borderWidth: layout.hairlineWidth,
                    },
                  ]}
                >
                  <LahmText
                    variant="labelSm"
                    color={selected ? 'onPrimary' : 'onSurface'}
                  >
                    {option.label}
                  </LahmText>
                </Pressable>
              );
            })}
          </View>
        </View>

        {initialOrder ? (
          <Pressable
            accessibilityRole="checkbox"
            accessibilityState={{ checked: attachOrder }}
            disabled={isSubmitting}
            onPress={() => setAttachOrder((prev) => !prev)}
            style={[
              styles.orderAttachBox,
              {
                backgroundColor: colors.surfaceContainerLow,
                borderColor: attachOrder
                  ? colors.primary
                  : colors.outlineVariant,
                borderWidth: layout.hairlineWidth,
              },
            ]}
          >
            <View style={styles.orderAttachCopy}>
              <LahmText variant="labelSm" color="onSurface">
                Link to order {formatOrderReference(initialOrder.orderNumber)}
              </LahmText>
              <LahmText variant="bodySm" color="onSurfaceVariant" numberOfLines={1}>
                {initialOrder.outletName}
              </LahmText>
            </View>
            <Ionicons
              name={attachOrder ? 'checkbox' : 'square-outline'}
              size={22}
              color={attachOrder ? colors.primary : colors.onSurfaceVariant}
            />
          </Pressable>
        ) : null}

        <LahmInput
          label="Subject"
          placeholder="Short summary (e.g., Missing item from order)"
          value={subject}
          onChangeText={(nextValue) => {
            setSubject(nextValue);
            if (subjectError) {
              setSubjectError(undefined);
            }
            if (submitError) {
              onClearSubmitError();
            }
          }}
          maxLength={180}
          disabled={isSubmitting}
          error={subjectError}
          hint={`${subject.trim().length}/180 characters`}
          returnKeyType="next"
        />

        <LahmInput
          label="Details"
          placeholder="Describe what happened so our team can assist quickly..."
          value={message}
          onChangeText={(nextValue) => {
            setMessage(nextValue);
            if (messageError) {
              setMessageError(undefined);
            }
            if (submitError) {
              onClearSubmitError();
            }
          }}
          multiline
          numberOfLines={4}
          textAlignVertical="top"
          disabled={isSubmitting}
          error={messageError}
          inputStyle={styles.multilineInput}
        />

        <View style={styles.submitWrap}>
          <LahmButton
            variant="primary"
            label="Submit support request"
            loading={isSubmitting}
            disabled={isSubmitting}
            fullWidth
            onPress={() => {
              void validateAndSubmit();
            }}
          />
        </View>
      </ScrollView>
    </View>
  );
}

export function CreateSupportTicketSheet({
  visible,
  sessionKey,
  initialCategory,
  initialOrder,
  isOffline,
  isSubmitting,
  submitError,
  onClearSubmitError,
  onSubmit,
  onClose,
}: CreateSupportTicketSheetProps) {
  const { colors } = useLahmTheme();

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={() => {
        if (!isSubmitting) {
          onClose();
        }
      }}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.modalBackdrop}
      >
        <View
          style={[
            styles.scrimOverlay,
            { backgroundColor: colors.onSurface },
          ]}
        />
        <Pressable
          accessibilityLabel="Dismiss modal backdrop"
          onPress={() => {
            if (!isSubmitting) {
              onClose();
            }
          }}
          style={styles.backdropDismissArea}
        />
        <CreateSupportTicketForm
          key={sessionKey}
          initialCategory={initialCategory}
          initialOrder={initialOrder}
          isOffline={isOffline}
          isSubmitting={isSubmitting}
          submitError={submitError}
          onClearSubmitError={onClearSubmitError}
          onSubmit={onSubmit}
          onClose={onClose}
        />
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalBackdrop: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  scrimOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    opacity: 0.45,
  },
  backdropDismissArea: {
    flex: 1,
  },
  sheetCard: {
    borderTopLeftRadius: radii.lg,
    borderTopRightRadius: radii.lg,
    maxHeight: '88%',
    paddingTop: spacing.gutterMd,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.gutterSm,
    paddingHorizontal: spacing.pageMargin,
    paddingBottom: spacing.gutterCard,
  },
  sheetTitleBlock: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  closeButton: {
    width: layout.minTouchTarget,
    height: layout.minTouchTarget,
    borderRadius: radii.full,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  formContent: {
    paddingHorizontal: spacing.pageMargin,
    gap: spacing.gutterMd,
    paddingBottom: spacing.gutterSm,
  },
  fieldGroup: {
    gap: spacing.gutterSm,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.gutterSm,
  },
  topicChip: {
    minHeight: 36,
    paddingHorizontal: 12,
    borderRadius: radii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  orderAttachBox: {
    borderRadius: radii.md,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.gutterSm,
  },
  orderAttachCopy: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  multilineInput: {
    minHeight: 96,
    paddingTop: 10,
    paddingBottom: 10,
  },
  submitWrap: {
    marginTop: spacing.gutterXs,
  },
});
