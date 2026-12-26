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

export type PastOrderRowProps = {
  order: CustomerOrderListItem;
  isFirst: boolean;
  onPress: (order: CustomerOrderListItem) => void;
};

function PastOrderRowComponent({ order, isFirst, onPress }: PastOrderRowProps) {
  const { colors } = useLahmTheme();
  const [pressed, setPressed] = useState(false);

  const statusDisplay = mapOrderStatusDisplay(order.status, order.cancelledBy);
  const categoryLabel = formatOrderCategory(order.category);
  const dateLabel = formatOrderTimestamp(order.createdAt, 'past');
  const orderRef = formatOrderReference(order.orderNumber);
  const itemCountLabel = formatOrderItemCount(order.itemCount);
  const paymentShort = formatOrderPaymentMethodShort(order.paymentMethod);
  const totalLabel = formatInrPrice(order.grandTotal);
  const middleSummaryText = itemCountLabel
    ? `${categoryLabel} • ${dateLabel} • ${itemCountLabel}`
    : `${categoryLabel} • ${dateLabel}`;
  const accessibilityParts = [
    order.outletName,
    statusDisplay.label,
    categoryLabel,
    dateLabel,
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
        styles.row,
        {
          borderTopWidth: isFirst ? layout.hairlineWidth : 0,
          borderTopColor: colors.outlineVariant,
          borderBottomWidth: layout.hairlineWidth,
          borderBottomColor: colors.outlineVariant,
          backgroundColor: pressed ? colors.surfaceContainerLow : colors.surface,
        },
      ]}
    >
      <View style={styles.leftColumn}>
        <View style={styles.topSubRow}>
          <LahmText
            variant="titleMd"
            color="onSurface"
            numberOfLines={1}
            maxFontSizeMultiplier={1.35}
            style={styles.outletName}
          >
            {order.outletName}
          </LahmText>
          <LahmStatusPill
            label={statusDisplay.label}
            tone={statusDisplay.tone}
            style={styles.compactPill}
          />
        </View>

        <LahmText
          variant="bodySm"
          color="onSurfaceVariant"
          numberOfLines={1}
          maxFontSizeMultiplier={1.35}
        >
          {middleSummaryText}
        </LahmText>

        <View style={styles.footerSubRow}>
          <LahmText
            variant="monoMd"
            color="onSurfaceVariant"
            tabularNums
            maxFontSizeMultiplier={1.35}
          >
            {orderRef}
          </LahmText>
          <LahmText
            variant="titleMd"
            color={statusDisplay.isCancelledVisual ? 'onSurfaceVariant' : 'onSurface'}
            tabularNums
            maxFontSizeMultiplier={1.35}
          >
            {`• ${totalLabel}`}
          </LahmText>
          <LahmText
            variant="bodySm"
            color="onSurfaceVariant"
            maxFontSizeMultiplier={1.35}
          >
            {paymentShort}
          </LahmText>
        </View>
      </View>

      <Ionicons
        name="chevron-forward"
        size={20}
        color={colors.onSurfaceVariant}
      />
    </Pressable>
  );
}

export const PastOrderRow = memo(PastOrderRowComponent);

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 14,
    paddingHorizontal: 4,
    minHeight: 48,
    borderRadius: radii.none,
  },
  leftColumn: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  topSubRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  outletName: {
    flex: 1,
  },
  compactPill: {
    paddingVertical: 2,
    paddingHorizontal: 8,
  },
  footerSubRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 2,
    flexWrap: 'wrap',
  },
});
