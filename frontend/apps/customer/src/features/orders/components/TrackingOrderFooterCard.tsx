import { Ionicons } from '@expo/vector-icons';
import { layout, radii } from '@lahm/tokens';
import { LahmText, useLahmTheme } from '@lahm/ui';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { formatInrPrice } from '../../home/types/home.types';
import { formatOrderItemCount } from '../types/myOrders.types';
import { formatPaymentMethodDisplay } from '../types/orderResult.types';
import type { DeliveryTrackingSnapshot } from '../types/tracking.types';

export type TrackingOrderFooterCardProps = {
  snapshot: DeliveryTrackingSnapshot;
  onOrderDetailsPress: () => void;
};

export function TrackingOrderFooterCard({
  snapshot,
  onOrderDetailsPress,
}: TrackingOrderFooterCardProps) {
  const { colors } = useLahmTheme();
  const [pressed, setPressed] = useState(false);

  const itemCountLabel = formatOrderItemCount(snapshot.itemCount);
  const totalLabel = formatInrPrice(snapshot.grandTotal);
  const normalizedMethod = snapshot.paymentMethod.trim().toUpperCase();
  const paymentLabel =
    normalizedMethod === 'UPI'
      ? formatPaymentMethodDisplay('UPI')
      : normalizedMethod === 'COD' || normalizedMethod === 'CASH_ON_DELIVERY'
        ? formatPaymentMethodDisplay('COD')
        : snapshot.paymentMethod;

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: colors.surface,
          borderColor: colors.outlineVariant,
          borderWidth: layout.hairlineWidth,
        },
      ]}
    >
      <View style={styles.summaryColumn}>
        <LahmText
          variant="titleMd"
          color="onSurface"
          accessibilityRole="header"
          numberOfLines={1}
        >
          {snapshot.outletName}
        </LahmText>
        <LahmText
          variant="bodySm"
          color="onSurfaceVariant"
          tabularNums
          numberOfLines={1}
        >
          {`${itemCountLabel} • ${totalLabel} • ${paymentLabel}`}
        </LahmText>
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Open order details"
        hitSlop={4}
        onPress={onOrderDetailsPress}
        onPressIn={() => setPressed(true)}
        onPressOut={() => setPressed(false)}
        style={[
          styles.linkButton,
          {
            backgroundColor: pressed
              ? colors.surfaceContainerLow
              : 'transparent',
          },
        ]}
      >
        <LahmText variant="labelSm" color="primaryHover">
          Order details
        </LahmText>
        <Ionicons
          name="chevron-forward"
          size={16}
          color={colors.primaryHover}
        />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radii.md,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  summaryColumn: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  linkButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    minHeight: 36,
    paddingHorizontal: 10,
    borderRadius: radii.default,
    flexShrink: 0,
  },
});
