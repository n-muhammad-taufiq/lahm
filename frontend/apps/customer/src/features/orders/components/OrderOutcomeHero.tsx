import { Ionicons } from '@expo/vector-icons';
import { radii, spacing } from '@lahm/tokens';
import { LahmText, useLahmTheme } from '@lahm/ui';
import { StyleSheet, View } from 'react-native';
import type { OrderPlacementOutcome } from '../types/orderResult.types';

export type OrderOutcomeHeroProps = {
  outcome: OrderPlacementOutcome;
  outletName: string;
};

export function OrderOutcomeHero({
  outcome,
  outletName,
}: OrderOutcomeHeroProps) {
  const { colors } = useLahmTheme();

  const meta = (() => {
    switch (outcome) {
      case 'placed':
        return {
          icon: 'checkmark-circle' as const,
          iconColor: colors.primary,
          title: 'Order placed successfully',
          subtitle: `Your order has been submitted to ${outletName} and is awaiting merchant confirmation.`,
        };
      case 'failed':
        return {
          icon: 'alert-circle' as const,
          iconColor: colors.error,
          title: 'Order could not be placed',
          subtitle:
            'Your cart items and delivery address remain saved so you can try again without re-adding your order.',
        };
      case 'uncertain':
      default:
        return {
          icon: 'warning-outline' as const,
          iconColor: colors.warning,
          title: 'Checking order status',
          subtitle:
            'We could not confirm whether your order was received due to a connection timeout. Check your recent orders before retrying to avoid duplicate orders.',
        };
    }
  })();

  return (
    <View style={styles.container} accessibilityLiveRegion="polite">
      <View
        style={[
          styles.iconCircle,
          { backgroundColor: colors.surfaceContainerLow },
        ]}
      >
        <Ionicons name={meta.icon} size={32} color={meta.iconColor} />
      </View>

      <LahmText
        variant="headlineLg"
        color="onSurface"
        accessibilityRole="header"
        style={styles.title}
      >
        {meta.title}
      </LahmText>

      <LahmText
        variant="bodyMd"
        color="onSurfaceVariant"
        style={styles.subtitle}
      >
        {meta.subtitle}
      </LahmText>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    paddingTop: spacing.gutterSm,
    gap: 10,
  },
  iconCircle: {
    width: 56,
    height: 56,
    borderRadius: radii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    textAlign: 'center',
  },
  subtitle: {
    textAlign: 'center',
    maxWidth: 320,
  },
});
