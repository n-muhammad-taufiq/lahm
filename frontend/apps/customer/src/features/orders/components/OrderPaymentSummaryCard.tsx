import { layout, radii, spacing } from '@lahm/tokens';
import { LahmText, useLahmTheme } from '@lahm/ui';
import { StyleSheet, View } from 'react-native';
import { formatInrPrice } from '../../home/types/home.types';
import { parseNullableNumeric } from '../../storefront/types/storefront.types';
import type { CustomerOrderDetail } from '../types/orderDetail.types';

export type OrderPaymentSummaryCardProps = {
  order: CustomerOrderDetail;
};

function formatDetailPaymentMethod(method: string): string {
  const normalized = method.trim().toUpperCase();
  if (!normalized || normalized === 'COD' || normalized === 'CASH_ON_DELIVERY') {
    return 'Cash on Delivery (COD)';
  }
  if (normalized === 'UPI') {
    return 'UPI';
  }
  return method.trim();
}

export function OrderPaymentSummaryCard({
  order,
}: OrderPaymentSummaryCardProps) {
  const { colors } = useLahmTheme();

  const discountNumeric =
    order.discountTotal !== null ? parseNullableNumeric(order.discountTotal) : null;
  const hasDiscount = discountNumeric !== null && discountNumeric > 0;

  return (
    <View style={styles.section}>
      <LahmText variant="titleMd" color="onSurface" accessibilityRole="header">
        Payment &amp; summary
      </LahmText>

      <View
        style={[
          styles.card,
          { backgroundColor: colors.surfaceContainerLow },
        ]}
      >
        <View style={styles.row}>
          <LahmText
            variant="bodyMd"
            color="onSurfaceVariant"
            maxFontSizeMultiplier={1.35}
          >
            Items subtotal
          </LahmText>
          <LahmText
            variant="bodyMd"
            color="onSurface"
            tabularNums
            maxFontSizeMultiplier={1.35}
          >
            {formatInrPrice(order.itemSubtotal)}
          </LahmText>
        </View>

        {order.deliveryFee !== null ? (
          <View style={styles.row}>
            <LahmText
              variant="bodyMd"
              color="onSurfaceVariant"
              maxFontSizeMultiplier={1.35}
            >
              Delivery fee
            </LahmText>
            <LahmText
              variant="bodyMd"
              color="onSurface"
              tabularNums
              maxFontSizeMultiplier={1.35}
            >
              {formatInrPrice(order.deliveryFee)}
            </LahmText>
          </View>
        ) : null}

        {order.taxTotal !== null ? (
          <View style={styles.row}>
            <LahmText
              variant="bodyMd"
              color="onSurfaceVariant"
              maxFontSizeMultiplier={1.35}
            >
              Taxes &amp; charges
            </LahmText>
            <LahmText
              variant="bodyMd"
              color="onSurface"
              tabularNums
              maxFontSizeMultiplier={1.35}
            >
              {formatInrPrice(order.taxTotal)}
            </LahmText>
          </View>
        ) : null}

        {hasDiscount ? (
          <View style={styles.row}>
            <LahmText
              variant="bodyMd"
              color="onSurfaceVariant"
              maxFontSizeMultiplier={1.35}
            >
              Discount
            </LahmText>
            <LahmText
              variant="bodyMd"
              color="success"
              tabularNums
              maxFontSizeMultiplier={1.35}
            >
              {`-${formatInrPrice(discountNumeric)}`}
            </LahmText>
          </View>
        ) : null}

        <View style={styles.row}>
          <LahmText
            variant="bodyMd"
            color="onSurfaceVariant"
            maxFontSizeMultiplier={1.35}
          >
            Payment method
          </LahmText>
          <LahmText
            variant="labelSm"
            color="onSurface"
            maxFontSizeMultiplier={1.35}
          >
            {formatDetailPaymentMethod(order.paymentMethod)}
          </LahmText>
        </View>

        <View
          style={[
            styles.totalRow,
            {
              borderTopColor: colors.outlineVariant,
              borderTopWidth: layout.hairlineWidth,
            },
          ]}
        >
          <LahmText
            variant="titleMd"
            color="onSurface"
            maxFontSizeMultiplier={1.35}
          >
            Payable amount
          </LahmText>
          <LahmText
            variant="headlineSm"
            color="onSurface"
            tabularNums
            maxFontSizeMultiplier={1.35}
          >
            {formatInrPrice(order.grandTotal)}
          </LahmText>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: spacing.gutterSm,
  },
  card: {
    borderRadius: radii.md,
    padding: 14,
    gap: 8,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.gutterSm,
  },
  totalRow: {
    paddingTop: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.gutterSm,
  },
});
