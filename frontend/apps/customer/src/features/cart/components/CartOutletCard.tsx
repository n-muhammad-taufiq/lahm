import { radii, spacing } from '@lahm/tokens';
import { LahmText, useLahmTheme } from '@lahm/ui';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import type { CartOutletInfo } from '../types/cart.types';

export type CartOutletCardProps = {
  outlet: CartOutletInfo;
  isClearing: boolean;
  onAddItems: (outletId: string) => void;
  onClearCart: () => void;
};

export function CartOutletCard({
  outlet,
  isClearing,
  onAddItems,
  onClearCart,
}: CartOutletCardProps) {
  const { colors, isDark } = useLahmTheme();
  const [addPressed, setAddPressed] = useState(false);
  const [clearPressed, setClearPressed] = useState(false);

  const canOrder = outlet.isOpen && outlet.orderingEnabled;
  const statusText = !outlet.statusKnown
    ? 'Status unavailable'
    : !outlet.isOpen
      ? 'Closed'
      : outlet.orderingEnabled
        ? 'Open now'
        : 'Ordering paused';

  const subtitle = outlet.category
    ? `${outlet.category} • Single-outlet cart`
    : 'Single-outlet cart';

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: colors.surfaceContainerLow },
      ]}
    >
      <View style={styles.info}>
        <View style={styles.titleRow}>
          <LahmText
            variant="titleMd"
            color="onSurface"
            numberOfLines={1}
            style={styles.outletName}
          >
            {outlet.name}
          </LahmText>
          <LahmText
            variant="labelSm"
            maxFontSizeMultiplier={1.35}
            color={
              outlet.statusKnown && canOrder
                ? isDark
                  ? 'primary'
                  : 'primaryHover'
                : 'onSurfaceVariant'
            }
          >
            {statusText}
          </LahmText>
        </View>
        <LahmText variant="bodySm" color="onSurfaceVariant">
          {subtitle}
        </LahmText>
      </View>

      <View style={styles.actions}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Add more items from ${outlet.name}`}
          hitSlop={4}
          onPress={() => onAddItems(outlet.id)}
          onPressIn={() => setAddPressed(true)}
          onPressOut={() => setAddPressed(false)}
          style={[
            styles.textAction,
            {
              backgroundColor: addPressed
                ? colors.surfaceContainer
                : 'transparent',
            },
          ]}
        >
          <LahmText
            variant="labelSm"
            color={isDark ? 'primary' : 'primaryHover'}
            maxFontSizeMultiplier={1.35}
          >
            Add items
          </LahmText>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Clear cart"
          accessibilityState={{ disabled: isClearing }}
          disabled={isClearing}
          hitSlop={4}
          onPress={onClearCart}
          onPressIn={() => setClearPressed(true)}
          onPressOut={() => setClearPressed(false)}
          style={[
            styles.textAction,
            {
              backgroundColor: clearPressed
                ? colors.surfaceContainer
                : 'transparent',
              opacity: isClearing ? 0.5 : 1,
            },
          ]}
        >
          <LahmText
            variant="labelSm"
            color="error"
            maxFontSizeMultiplier={1.35}
          >
            Clear
          </LahmText>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radii.md,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.gutterCard,
  },
  info: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.gutterSm,
  },
  outletName: {
    flexShrink: 1,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.gutterXs,
  },
  textAction: {
    minHeight: 36,
    paddingHorizontal: spacing.gutterSm,
    borderRadius: radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
