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
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import {
  isValidIfscCode,
  isValidUpiHandle,
  type NewRefundDestinationPayload,
  type RefundDestinationItem,
  type RefundDestinationType,
} from '../types/reportIssue.types';

export type RefundDestinationPickerProps = {
  destinations: RefundDestinationItem[];
  isLoading: boolean;
  loadError: string | null;
  selectedDestinationId: string | null;
  isSavingNew: boolean;
  saveError: string | null;
  disabled?: boolean;
  onSelectDestination: (id: string) => void;
  onRetryLoad: () => void;
  onClearSaveError: () => void;
  onCreateNewDestination: (payload: NewRefundDestinationPayload) => Promise<boolean>;
};

export function RefundDestinationPicker({
  destinations,
  isLoading,
  loadError,
  selectedDestinationId,
  isSavingNew,
  saveError,
  disabled = false,
  onSelectDestination,
  onRetryLoad,
  onClearSaveError,
  onCreateNewDestination,
}: RefundDestinationPickerProps) {
  const { colors } = useLahmTheme();

  const [showAddForm, setShowAddForm] = useState(false);
  const [newType, setNewType] = useState<RefundDestinationType>('upi_id');
  const [accountHolderName, setAccountHolderName] = useState('');
  const [upiId, setUpiId] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [ifscCode, setIfscCode] = useState('');
  const [formValidationError, setFormValidationError] = useState<string | null>(
    null,
  );

  const handleSaveNew = async () => {
    setFormValidationError(null);
    onClearSaveError();

    const trimmedName = accountHolderName.trim();
    if (trimmedName.length < 2) {
      setFormValidationError('Enter the account holder name.');
      return;
    }

    if (newType === 'upi_id') {
      const trimmedUpi = upiId.trim();
      if (!isValidUpiHandle(trimmedUpi)) {
        setFormValidationError('Enter a valid UPI ID (e.g. name@bank).');
        return;
      }

      const ok = await onCreateNewDestination({
        destinationType: 'upi_id',
        accountHolderName: trimmedName,
        upiId: trimmedUpi,
      });

      if (ok) {
        setShowAddForm(false);
        setAccountHolderName('');
        setUpiId('');
      }
      return;
    }

    const digitsAccount = accountNumber.replace(/\D/g, '');
    const formattedIfsc = ifscCode.trim().toUpperCase();

    if (digitsAccount.length < 6 || digitsAccount.length > 22) {
      setFormValidationError('Enter a valid bank account number (6–22 digits).');
      return;
    }
    if (!isValidIfscCode(formattedIfsc)) {
      setFormValidationError('Enter a valid 11-character IFSC code.');
      return;
    }

    const ok = await onCreateNewDestination({
      destinationType: 'bank_account',
      accountHolderName: trimmedName,
      accountNumber: digitsAccount,
      ifscCode: formattedIfsc,
    });

    if (ok) {
      setShowAddForm(false);
      setAccountHolderName('');
      setAccountNumber('');
      setIfscCode('');
    }
  };

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: colors.surfaceContainerLow },
      ]}
    >
      <View style={styles.headerRow}>
        <LahmText variant="titleMd" color="onSurface" accessibilityRole="header">
          Refund destination
        </LahmText>
        <LahmText variant="bodySm" color="onSurfaceVariant">
          If eligible
        </LahmText>
      </View>

      <LahmText variant="bodySm" color="onSurfaceVariant">
        Select a saved destination or add a new UPI ID or bank account. Existing destinations used by past refunds are never overwritten.
      </LahmText>

      {isLoading ? (
        <View style={styles.loadingRow}>
          <ActivityIndicator size="small" color={colors.primary} />
          <LahmText variant="bodySm" color="onSurfaceVariant">
            Loading saved destinations...
          </LahmText>
        </View>
      ) : loadError ? (
        <LahmBanner
          tone="warning"
          message={loadError}
          action={
            <LahmButton
              variant="tertiary"
              label="Retry"
              onPress={onRetryLoad}
            />
          }
        />
      ) : (
        <View style={styles.optionsList}>
          {destinations.map((dest) => {
            const selected = !showAddForm && selectedDestinationId === dest.id;
            const typeTitle =
              dest.destinationType === 'upi_id'
                ? 'Saved UPI ID'
                : 'Saved Bank Account';

            return (
              <Pressable
                key={dest.id}
                accessibilityRole="radio"
                accessibilityState={{ selected }}
                accessibilityLabel={`${typeTitle}, ${dest.maskedValue}`}
                disabled={disabled}
                onPress={() => {
                  setShowAddForm(false);
                  onSelectDestination(dest.id);
                }}
                style={[
                  styles.radioCard,
                  {
                    backgroundColor: colors.surface,
                    borderColor: selected
                      ? colors.primary
                      : colors.outlineVariant,
                    borderWidth: selected ? 1.5 : layout.hairlineWidth,
                  },
                ]}
              >
                <View style={styles.radioLeft}>
                  <Ionicons
                    name={selected ? 'radio-button-on' : 'radio-button-off'}
                    size={20}
                    color={
                      selected ? colors.primary : colors.outlineVariant
                    }
                  />
                  <View style={styles.radioCopy}>
                    <LahmText variant="labelSm" color="onSurface">
                      {typeTitle}
                    </LahmText>
                    <LahmText
                      variant="monoMd"
                      color="onSurfaceVariant"
                      numberOfLines={1}
                    >
                      {dest.maskedValue}
                    </LahmText>
                  </View>
                </View>

                {selected ? (
                  <LahmText variant="labelSm" color="primaryHover">
                    Selected
                  </LahmText>
                ) : null}
              </Pressable>
            );
          })}

          <Pressable
            accessibilityRole="radio"
            accessibilityState={{ selected: showAddForm }}
            accessibilityLabel="Add new UPI ID or Bank Account"
            disabled={disabled}
            onPress={() => {
              onClearSaveError();
              setFormValidationError(null);
              setShowAddForm((prev) => !prev);
            }}
            style={[
              styles.radioCard,
              {
                backgroundColor: colors.surface,
                borderColor: showAddForm
                  ? colors.primary
                  : colors.outlineVariant,
                borderWidth: showAddForm ? 1.5 : layout.hairlineWidth,
              },
            ]}
          >
            <View style={styles.radioLeft}>
              <Ionicons
                name={showAddForm ? 'radio-button-on' : 'radio-button-off'}
                size={20}
                color={showAddForm ? colors.primary : colors.outlineVariant}
              />
              <View style={styles.radioCopy}>
                <LahmText variant="labelSm" color="onSurface">
                  Add new UPI ID or Bank Account
                </LahmText>
                <LahmText variant="bodySm" color="onSurfaceVariant">
                  Creates a new verified destination
                </LahmText>
              </View>
            </View>
          </Pressable>
        </View>
      )}

      {showAddForm && !disabled ? (
        <View
          style={[
            styles.newDestForm,
            {
              backgroundColor: colors.surface,
              borderColor: colors.outlineVariant,
              borderWidth: layout.hairlineWidth,
            },
          ]}
        >
          <View style={styles.typeToggleRow}>
            {(
              [
                { value: 'upi_id', label: 'UPI ID' },
                { value: 'bank_account', label: 'Bank Account' },
              ] as const
            ).map((opt) => {
              const active = newType === opt.value;
              return (
                <Pressable
                  key={opt.value}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  disabled={isSavingNew}
                  hitSlop={4}
                  onPress={() => {
                    setNewType(opt.value);
                    setFormValidationError(null);
                    onClearSaveError();
                  }}
                  style={[
                    styles.typeChip,
                    {
                      backgroundColor: active
                        ? colors.primary
                        : colors.surfaceContainerLow,
                      borderColor: active
                        ? colors.primary
                        : colors.outlineVariant,
                    },
                  ]}
                >
                  <LahmText
                    variant="labelSm"
                    color={active ? 'onPrimary' : 'onSurface'}
                  >
                    {opt.label}
                  </LahmText>
                </Pressable>
              );
            })}
          </View>

          <LahmInput
            label="Account holder name"
            placeholder="Full name on account"
            value={accountHolderName}
            onChangeText={(next) => {
              setAccountHolderName(next);
              setFormValidationError(null);
            }}
            disabled={isSavingNew}
          />

          {newType === 'upi_id' ? (
            <LahmInput
              label="UPI ID"
              placeholder="yourname@bank"
              autoCapitalize="none"
              autoCorrect={false}
              value={upiId}
              onChangeText={(next) => {
                setUpiId(next);
                setFormValidationError(null);
              }}
              disabled={isSavingNew}
            />
          ) : (
            <>
              <LahmInput
                label="Account number"
                placeholder="Enter bank account number"
                kind="numeric"
                value={accountNumber}
                onChangeText={(next) => {
                  setAccountNumber(next);
                  setFormValidationError(null);
                }}
                disabled={isSavingNew}
              />
              <LahmInput
                label="IFSC code"
                placeholder="e.g. ICIC0000123"
                autoCapitalize="characters"
                autoCorrect={false}
                maxLength={11}
                value={ifscCode}
                onChangeText={(next) => {
                  setIfscCode(next);
                  setFormValidationError(null);
                }}
                disabled={isSavingNew}
              />
            </>
          )}

          {formValidationError || saveError ? (
            <LahmText variant="bodySm" color="error" accessibilityLiveRegion="polite">
              {formValidationError ?? saveError}
            </LahmText>
          ) : null}

          <View style={styles.newDestActions}>
            <LahmButton
              variant="secondary"
              label="Cancel"
              disabled={isSavingNew}
              onPress={() => setShowAddForm(false)}
              style={styles.cancelDestBtn}
            />
            <LahmButton
              variant="primary"
              label="Save destination"
              loading={isSavingNew}
              disabled={isSavingNew}
              onPress={() => {
                void handleSaveNew();
              }}
              style={styles.saveDestBtn}
            />
          </View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radii.md,
    padding: 14,
    gap: 12,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.gutterSm,
  },
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.gutterSm,
    paddingVertical: 4,
  },
  optionsList: {
    gap: spacing.gutterSm,
  },
  radioCard: {
    borderRadius: radii.default,
    paddingHorizontal: 12,
    paddingVertical: 10,
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  radioLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    minWidth: 0,
  },
  radioCopy: {
    flex: 1,
    minWidth: 0,
    gap: 1,
  },
  newDestForm: {
    borderRadius: radii.md,
    padding: 12,
    gap: 12,
  },
  typeToggleRow: {
    flexDirection: 'row',
    gap: spacing.gutterSm,
  },
  typeChip: {
    flex: 1,
    minHeight: 36,
    borderRadius: radii.default,
    borderWidth: layout.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  newDestActions: {
    flexDirection: 'row',
    gap: spacing.gutterSm,
  },
  cancelDestBtn: {
    flex: 1,
  },
  saveDestBtn: {
    flex: 2,
  },
});
