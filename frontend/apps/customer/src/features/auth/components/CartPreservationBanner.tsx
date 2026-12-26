import { Ionicons } from '@expo/vector-icons';
import { radii, spacing } from '@lahm/tokens';
import { LahmText, useLahmTheme } from '@lahm/ui';
import { StyleSheet, View } from 'react-native';
import {
  getGuestSubtotal,
  useGuestCartStore,
} from '../../cart/stores/useGuestCartStore';
import { formatInrPrice } from '../../home/types/home.types';

export type CartPreservationBannerProps = {
  variant: 'phone' | 'otp' | 'details';
};

export function CartPreservationBanner({
  variant,
}: CartPreservationBannerProps) {
  const { colors, isDark } = useLahmTheme();
  const outletName = useGuestCartStore((state) => state.outletName);
  const items = useGuestCartStore((state) => state.items);

  if (items.length === 0) {
    return null;
  }

  const label = outletName?.trim() || 'your selected outlet';
  const subtotalText = formatInrPrice(getGuestSubtotal(items));

  const message =
    variant === 'phone'
      ? `Your cart from ${label} (${subtotalText}) is preserved and will continue straight to order placement after verification.`
      : variant === 'details'
        ? `Your cart from ${label} (${subtotalText}) is preserved and will proceed straight to order placement.`
        : `After verification, your cart from ${label} (${subtotalText}) continues directly to checkout.`;

  return (
    <View
      style={[
        styles.banner,
        { backgroundColor: colors.surfaceContainerLow },
      ]}
    >
      <Ionicons
        name="bag-outline"
        size={18}
        color={isDark ? colors.primary : colors.primaryHover}
        style={styles.icon}
      />
      <LahmText variant="bodySm" color="onSurfaceVariant" style={styles.copy}>
        {message}
      </LahmText>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    borderRadius: radii.md,
    paddingHorizontal: 14,
    paddingVertical: spacing.gutterCard,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  icon: {
    marginTop: 2,
  },
  copy: {
    flex: 1,
    minWidth: 0,
  },
});
