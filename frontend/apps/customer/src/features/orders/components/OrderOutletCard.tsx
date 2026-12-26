import { radii, spacing } from '@lahm/tokens';
import { LahmText, useLahmTheme } from '@lahm/ui';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import {
  formatOrderCategory,
  type OrderDetailOutletSnapshot,
} from '../types/orderDetail.types';

export type OrderOutletCardProps = {
  outlet: OrderDetailOutletSnapshot;
  onViewOutletPress: (outletId: string) => void;
};

export function OrderOutletCard({
  outlet,
  onViewOutletPress,
}: OrderOutletCardProps) {
  const { colors, isDark } = useLahmTheme();
  const [pressed, setPressed] = useState(false);

  const outletId = outlet.id;
  const categoryLabel = formatOrderCategory(outlet.category);
  const locationParts = [outlet.locality, outlet.city].filter(
    (part): part is string => typeof part === 'string' && part.trim().length > 0,
  );
  const subtitle =
    locationParts.length > 0
      ? `${categoryLabel} • ${locationParts.join(', ')}`
      : categoryLabel;

  return (
    <View style={styles.section}>
      <LahmText variant="titleMd" color="onSurface" accessibilityRole="header">
        Outlet
      </LahmText>

      <View
        style={[
          styles.card,
          { backgroundColor: colors.surfaceContainerLow },
        ]}
      >
        <View style={styles.infoColumn}>
          <LahmText variant="titleMd" color="onSurface" numberOfLines={1}>
            {outlet.name}
          </LahmText>
          <LahmText variant="bodySm" color="onSurfaceVariant" numberOfLines={1}>
            {subtitle}
          </LahmText>
        </View>

        {outletId ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`View outlet ${outlet.name}`}
            hitSlop={4}
            onPress={() => onViewOutletPress(outletId)}
            onPressIn={() => setPressed(true)}
            onPressOut={() => setPressed(false)}
            style={[
              styles.viewOutletBtn,
              {
                backgroundColor: pressed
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
              View outlet
            </LahmText>
          </Pressable>
        ) : null}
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  infoColumn: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  viewOutletBtn: {
    minHeight: 36,
    paddingHorizontal: 10,
    borderRadius: radii.default,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
});
