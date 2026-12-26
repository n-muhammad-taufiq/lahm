import { layout, spacing } from '@lahm/tokens';
import { LahmButton, LahmText, useLahmTheme } from '@lahm/ui';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { formatInrPrice } from '../../home/types/home.types';
import type { PaymentMethod } from '../types/cart.types';

export type CartFooterBarProps = {
  isAuthenticated: boolean;
  displayPayableTotal: number;
  paymentMethod: PaymentMethod;
  isSubmitting: boolean;
  disabled: boolean;
  onPlaceOrder: () => void;
};

export function CartFooterBar({
  isAuthenticated,
  displayPayableTotal,
  paymentMethod,
  isSubmitting,
  disabled,
  onPlaceOrder,
}: CartFooterBarProps) {
  const { colors } = useLahmTheme();
  const insets = useSafeAreaInsets();

  const totalText = isAuthenticated
    ? formatInrPrice(displayPayableTotal)
    : `Est. ${formatInrPrice(displayPayableTotal)}`;

  const paymentLabel =
    paymentMethod === 'UPI' ? 'UPI' : 'Cash on Delivery';

  return (
    <View
      style={[
        styles.footer,
        {
          backgroundColor: colors.surface,
          borderTopColor: colors.outlineVariant,
          paddingBottom: Math.max(insets.bottom, 12),
        },
      ]}
    >
      <View style={styles.summary}>
        <LahmText
          variant="headlineSm"
          color="onSurface"
          tabularNums
          maxFontSizeMultiplier={1.35}
        >
          {totalText}
        </LahmText>
        <LahmText
          variant="bodySm"
          color="onSurfaceVariant"
          numberOfLines={1}
          maxFontSizeMultiplier={1.35}
        >
          {paymentLabel}
        </LahmText>
      </View>

      <LahmButton
        variant="primary"
        label={isSubmitting ? 'Placing order...' : 'Place Order'}
        accessibilityLabel={
          isSubmitting
            ? 'Placing order'
            : `Place Order, ${totalText}, ${paymentLabel}`
        }
        loading={isSubmitting}
        disabled={disabled}
        onPress={onPlaceOrder}
        style={styles.cta}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.gutterCard,
    paddingHorizontal: spacing.pageMargin,
    paddingTop: 12,
    borderTopWidth: layout.hairlineWidth,
  },
  summary: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  cta: {
    minWidth: 164,
    minHeight: 48,
  },
});
