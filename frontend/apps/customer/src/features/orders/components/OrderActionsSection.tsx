import { Ionicons } from '@expo/vector-icons';
import { layout, radii, spacing } from '@lahm/tokens';
import { LahmText, useLahmTheme } from '@lahm/ui';
import { useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, View } from 'react-native';
import {
  isDeliveredOrderStatus,
  type CustomerOrderDetail,
} from '../types/orderDetail.types';

export type OrderActionsSectionProps = {
  order: CustomerOrderDetail;
  isOffline: boolean;
  isCancelling: boolean;
  onConfirmCancel: () => void;
  onReportOrReturnPress: () => void;
  onGetHelpPress: () => void;
};

type OutlinedActionButtonProps = {
  label: string;
  accessibilityHint?: string;
  iconName?: 'headset-outline' | 'flag-outline';
  iconColor?: string;
  textColorKey: 'onSurface' | 'error';
  disabled?: boolean;
  loading?: boolean;
  onPress: () => void;
};

function OutlinedActionButton({
  label,
  accessibilityHint,
  iconName,
  iconColor,
  textColorKey,
  disabled = false,
  loading = false,
  onPress,
}: OutlinedActionButtonProps) {
  const { colors } = useLahmTheme();
  const [pressed, setPressed] = useState(false);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled, busy: loading }}
      disabled={disabled}
      onPress={onPress}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      style={[
        styles.actionButton,
        {
          backgroundColor:
            pressed && !disabled
              ? colors.surfaceContainerLow
              : colors.surface,
          borderColor: colors.outlineVariant,
          borderWidth: layout.hairlineWidth,
          opacity: disabled && !loading ? 0.6 : 1,
        },
      ]}
    >
      {loading ? (
        <ActivityIndicator
          size="small"
          color={textColorKey === 'error' ? colors.error : colors.primary}
        />
      ) : iconName ? (
        <Ionicons
          name={iconName}
          size={18}
          color={iconColor ?? colors.primary}
        />
      ) : null}

      <LahmText
        variant="labelSm"
        color={textColorKey}
        maxFontSizeMultiplier={1.35}
      >
        {label}
      </LahmText>
    </Pressable>
  );
}

export function OrderActionsSection({
  order,
  isOffline,
  isCancelling,
  onConfirmCancel,
  onReportOrReturnPress,
  onGetHelpPress,
}: OrderActionsSectionProps) {
  const { colors } = useLahmTheme();

  const showCancelOrder = order.eligibleActions.canCancel === true;
  const showReportOrReturn =
    isDeliveredOrderStatus(order.status) &&
    (order.eligibleActions.canReportIssue ||
      order.eligibleActions.canRequestReturn);

  const reportOrReturnLabel =
    order.eligibleActions.canRequestReturn &&
    !order.eligibleActions.canReportIssue
      ? 'Request return'
      : 'Report issue / Request return';

  const handleCancelTap = () => {
    if (isOffline) {
      onConfirmCancel();
      return;
    }

    Alert.alert(
      'Cancel this order?',
      'You can only cancel before the outlet accepts your order.',
      [
        { text: 'Keep order', style: 'cancel' },
        {
          text: 'Cancel order',
          style: 'destructive',
          onPress: onConfirmCancel,
        },
      ],
    );
  };

  return (
    <View style={styles.section}>
      {showCancelOrder ? (
        <OutlinedActionButton
          label={isCancelling ? 'Cancelling order...' : 'Cancel order'}
          accessibilityHint="Cancels your order before outlet acceptance"
          textColorKey="error"
          disabled={isCancelling}
          loading={isCancelling}
          onPress={handleCancelTap}
        />
      ) : null}

      {showReportOrReturn ? (
        <OutlinedActionButton
          label={reportOrReturnLabel}
          iconName="flag-outline"
          iconColor={colors.onSurfaceVariant}
          textColorKey="onSurface"
          onPress={onReportOrReturnPress}
        />
      ) : null}

      <OutlinedActionButton
        label="Get help with this order"
        iconName="headset-outline"
        iconColor={colors.primary}
        textColorKey="onSurface"
        onPress={onGetHelpPress}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: 10,
  },
  actionButton: {
    width: '100%',
    minHeight: layout.minTouchTarget,
    borderRadius: radii.default,
    paddingHorizontal: 16,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.gutterSm,
  },
});
