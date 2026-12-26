import { Ionicons } from '@expo/vector-icons';
import { layout, radii, spacing } from '@lahm/tokens';
import { LahmText, useLahmTheme } from '@lahm/ui';
import { StyleSheet, View } from 'react-native';
import type { PaymentMethod } from '../../cart/types/cart.types';
import { formatInrPrice } from '../../home/types/home.types';
import {
  formatOrderReference,
  formatOrderStatusLabel,
  formatPaymentMethodDisplay,
  type OrderPlacementOutcome,
} from '../types/orderResult.types';

export type OrderSummaryCardProps = {
  outcome: OrderPlacementOutcome;
  orderNumber?: string | null;
  orderId?: string | null;
  outletName: string;
  payableTotal: number;
  paymentMethod: PaymentMethod;
  status?: string;
};

export function OrderSummaryCard({
  outcome,
  orderNumber,
  orderId,
  outletName,
  payableTotal,
  paymentMethod,
  status,
}: OrderSummaryCardProps) {
  const { colors, isDark } = useLahmTheme();

  if (outcome === 'uncertain') {
    return (
      <View
        style={[
          styles.card,
          styles.assuranceRow,
          {
            backgroundColor: colors.surfaceContainerLow,
            borderColor: colors.outlineVariant,
          },
        ]}
      >
        <Ionicons
          name="shield-checkmark-outline"
          size={18}
          color={colors.primary}
          style={styles.assuranceIcon}
        />
        <LahmText
          variant="bodySm"
          color="onSurfaceVariant"
          style={styles.assuranceCopy}
        >
          Your idempotent checkout request prevents duplicate charges or duplicate orders while we verify the result.
        </LahmText>
      </View>
    );
  }

  if (outcome === 'failed') {
    return (
      <View
        style={[
          styles.card,
          styles.summaryStack,
          {
            backgroundColor: colors.surfaceContainerLow,
            borderColor: colors.outlineVariant,
          },
        ]}
      >
        <View style={styles.row}>
          <LahmText
            variant="bodySm"
            color="onSurfaceVariant"
            maxFontSizeMultiplier={1.35}
          >
            Outlet
          </LahmText>
          <LahmText
            variant="labelSm"
            color="onSurface"
            numberOfLines={2}
            maxFontSizeMultiplier={1.35}
            style={styles.rightValue}
          >
            {outletName}
          </LahmText>
        </View>

        <View
          style={[
            styles.row,
            styles.dividedRow,
            { borderTopColor: colors.outlineVariant },
          ]}
        >
          <LahmText
            variant="bodySm"
            color="onSurfaceVariant"
            maxFontSizeMultiplier={1.35}
          >
            Saved cart total
          </LahmText>
          <LahmText
            variant="titleMd"
            color="onSurface"
            tabularNums
            maxFontSizeMultiplier={1.35}
          >
            {formatInrPrice(payableTotal)}
          </LahmText>
        </View>
      </View>
    );
  }

  const formattedReference = formatOrderReference(orderNumber, orderId);
  const formattedPayment = formatPaymentMethodDisplay(paymentMethod);
  const formattedStatus = formatOrderStatusLabel(
    status ?? 'PENDING_MERCHANT_CONFIRMATION',
  );

  return (
    <View
      style={[
        styles.card,
        styles.summaryStack,
        {
          backgroundColor: colors.surfaceContainerLow,
          borderColor: colors.outlineVariant,
        },
      ]}
    >
      <View style={styles.row}>
        <LahmText
          variant="bodySm"
          color="onSurfaceVariant"
          maxFontSizeMultiplier={1.35}
        >
          Order reference
        </LahmText>
        <LahmText
          variant="monoMd"
          color="onSurface"
          tabularNums
          selectable
          numberOfLines={1}
          ellipsizeMode="middle"
          maxFontSizeMultiplier={1.35}
          accessibilityLabel={`Order reference ${formattedReference}`}
          style={styles.rightValue}
        >
          {formattedReference}
        </LahmText>
      </View>

      <View
        style={[
          styles.row,
          styles.dividedRow,
          { borderTopColor: colors.outlineVariant },
        ]}
      >
        <LahmText
          variant="bodySm"
          color="onSurfaceVariant"
          maxFontSizeMultiplier={1.35}
        >
          Outlet
        </LahmText>
        <LahmText
          variant="labelSm"
          color="onSurface"
          numberOfLines={2}
          maxFontSizeMultiplier={1.35}
          style={styles.rightValue}
        >
          {outletName}
        </LahmText>
      </View>

      <View
        style={[
          styles.row,
          styles.dividedRow,
          { borderTopColor: colors.outlineVariant },
        ]}
      >
        <LahmText
          variant="bodySm"
          color="onSurfaceVariant"
          maxFontSizeMultiplier={1.35}
        >
          Order total
        </LahmText>
        <LahmText
          variant="titleMd"
          color="onSurface"
          tabularNums
          maxFontSizeMultiplier={1.35}
        >
          {formatInrPrice(payableTotal)}
        </LahmText>
      </View>

      <View
        style={[
          styles.row,
          styles.dividedRow,
          { borderTopColor: colors.outlineVariant },
        ]}
      >
        <LahmText
          variant="bodySm"
          color="onSurfaceVariant"
          maxFontSizeMultiplier={1.35}
        >
          Payment method
        </LahmText>
        <LahmText
          variant="labelSm"
          color="onSurface"
          maxFontSizeMultiplier={1.35}
          style={styles.rightValue}
        >
          {formattedPayment}
        </LahmText>
      </View>

      <View
        style={[
          styles.row,
          styles.dividedRow,
          { borderTopColor: colors.outlineVariant },
        ]}
      >
        <LahmText
          variant="bodySm"
          color="onSurfaceVariant"
          maxFontSizeMultiplier={1.35}
        >
          Status
        </LahmText>
        <LahmText
          variant="labelSm"
          color={isDark ? 'primary' : 'primaryHover'}
          maxFontSizeMultiplier={1.35}
          style={styles.rightValue}
        >
          {formattedStatus}
        </LahmText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radii.md,
    borderWidth: layout.hairlineWidth,
    padding: spacing.gutterMd,
  },
  summaryStack: {
    gap: 10,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.gutterCard,
  },
  dividedRow: {
    paddingTop: 10,
    borderTopWidth: layout.hairlineWidth,
  },
  rightValue: {
    flexShrink: 1,
    textAlign: 'right',
  },
  assuranceRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.gutterCard,
  },
  assuranceIcon: {
    marginTop: 2,
  },
  assuranceCopy: {
    flex: 1,
    minWidth: 0,
  },
});
