import { layout, spacing } from '@lahm/tokens';
import { LahmButton, LahmText, useLahmTheme } from '@lahm/ui';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { formatInrPrice } from '../../home/types/home.types';

export type StorefrontCartBarProps = {
  outletName: string;
  distinctCount: number;
  subtotal: number;
  isGuest?: boolean;
  onViewCart: () => void;
};

export function StorefrontCartBar({
  outletName,
  distinctCount,
  subtotal,
  isGuest = false,
  onViewCart,
}: StorefrontCartBarProps) {
  const { colors } = useLahmTheme();
  const insets = useSafeAreaInsets();

  const countLabel =
    distinctCount === 1 ? '1 item' : `${distinctCount} items`;
  const priceText = isGuest
    ? `Est. ${formatInrPrice(subtotal)}`
    : formatInrPrice(subtotal);

  return (
    <View
      style={[
        styles.bar,
        {
          backgroundColor: colors.surface,
          borderTopColor: colors.outlineVariant,
          paddingBottom: Math.max(insets.bottom, 10),
        },
      ]}
    >
      <View style={styles.summary}>
        <LahmText variant="titleMd" color="onSurface" tabularNums numberOfLines={1}>
          {`${countLabel} • ${priceText}`}
        </LahmText>
        <LahmText variant="bodySm" color="onSurfaceVariant" numberOfLines={1}>
          {`Cart for ${outletName} only`}
        </LahmText>
      </View>

      <LahmButton
        variant="primary"
        label="View Cart"
        accessibilityLabel={`View cart, ${countLabel}, ${priceText}`}
        onPress={onViewCart}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.gutterCard,
    paddingHorizontal: spacing.pageMargin,
    paddingTop: 10,
    borderTopWidth: layout.hairlineWidth,
  },
  summary: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
});
