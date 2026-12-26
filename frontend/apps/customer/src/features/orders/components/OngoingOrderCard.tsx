import { Ionicons } from '@expo/vector-icons';
import { layout, radii } from '@lahm/tokens';
import { LahmStatusPill, LahmText, useLahmTheme } from '@lahm/ui';
import { memo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { formatInrPrice } from '../../home/types/home.types';
import {
  formatOrderCategory,
  formatOrderItemCount,
  formatOrderPaymentMethodShort,
  formatOrderReference,
  formatOrderTimestamp,
  mapOrderStatusDisplay,
  type CustomerOrderListItem,
} from '../types/myOrders.types';

export type OngoingOrderCardProps = {
  order: CustomerOrderListItem;
  onPress: (order: CustomerOrderListItem) => void;
};

export function OngoingOrderCardComponent({
  order,
  onPress,
}: OngoingOrderCardProps) {
  const { colors } = useLahmTheme();
  const [pressed, setPressed] = useState(false);

  const statusDisplay = mapOrderStatusDisplay(order.status, order.cancelledBy);
  const categoryLabel = formatOrderCategory(order.category);
  const dateTimeLabel = formatOrderTimestamp(order.createdAt, 'ongoing');
  const orderRef = formatOrderReference(order.orderNumber);
  const itemCountLabel = formatOrderItemCount(order.itemCount);
  const paymentShort = formatOrderPaymentMethodShort(order.paymentMethod);
  const totalLabel = formatInrPrice(order.grandTotal);
  const metaSummaryText = itemCountLabel
    ? `• ${itemCountLabel} • ${paymentShort}`
    : `• ${paymentShort}`;
  const accessibilityParts = [
    order.outletName,
    statusDisplay.label,
    categoryLabel,
    dateTimeLabel,
    ...(itemCountLabel ? [itemCountLabel] : []),
    orderRef,
    totalLabel,
    paymentShort,
  ];

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityParts.join(', ')}
      accessibilityHint="Opens order details"
      onPress={() => onPress(order)}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      style={[
        styles.card,
        {
          backgroundColor: pressed
            ? colors.surfaceContainer
            : colors.surfaceContainerLow,
        },
      ]}
    >
      <View style={styles.topRow}>
        <View style={styles.outletColumn}>
          <LahmText
            variant="titleMd"
            color="onSurface"
            numberOfLines={1}
            maxFontSizeMultiplier={1.35}
          >
            {order.outletName}
          </LahmText>
          <LahmText
            variant="bodySm"
            color="onSurfaceVariant"
            numberOfLines={1}
            maxFontSizeMultiplier={1.35}
          >
            {`${categoryLabel} • ${dateTimeLabel}`}
          </LahmText>
        </View>

        <LahmStatusPill label={statusDisplay.label} tone={statusDisplay.tone} />
      </View>

      <View
        style={[
          styles.bottomRow,
          {
            borderTopColor: colors.outlineVariant,
            borderTopWidth: layout.hairlineWidth,
          },
        ]}
      >
        <View style={styles.metaLeft}>
          <LahmText
            variant="monoMd"
            color="onSurfaceVariant"
            tabularNums
            maxFontSizeMultiplier={1.35}
          >
            {orderRef}
          </LahmText>
          <LahmText
            variant="bodySm"
            color="onSurfaceVariant"
            numberOfLines={1}
            maxFontSizeMultiplier={1.35}
            style={styles.metaSummary}
          >
            {metaSummaryText}
          </LahmText>
        </View>

        <View style={styles.totalRight}>
          <LahmText
            variant="titleMd"
            color="onSurface"
            tabularNums
            maxFontSizeMultiplier={1.35}
          >
            {totalLabel}
          </LahmText>
          <Ionicons
            name="chevron-forward"
            size={18}
            color={colors.onSurfaceVariant}
          />
        </View>
      </View>
    </Pressable>
  );
}

export const OngoingOrderCard = memo(OngoingOrderCardComponent);

const styles = StyleSheet.create({
  card: {
    borderRadius: radii.md,
    padding: 14,
    minHeight: layout.minTouchTarget,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 8,
  },
  outletColumn: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingTop: 10,
  },
  metaLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
    minWidth: 0,
  },
  metaSummary: {
    flexShrink: 1,
  },
  totalRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    flexShrink: 0,
  },
});
