import { Ionicons } from '@expo/vector-icons';
import { coreColors, layout, spacing } from '@lahm/tokens';
import { LahmBadge, LahmText, useLahmTheme } from '@lahm/ui';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

export type HomeHeaderProps = {
  locationLabel: string | null;
  cartDistinctCount: number;
  onLocationPress: () => void;
  onBagPress: () => void;
};

export function HomeHeader({
  locationLabel,
  cartDistinctCount,
  onLocationPress,
  onBagPress,
}: HomeHeaderProps) {
  const { colors, isDark } = useLahmTheme();
  const [locationPressed, setLocationPressed] = useState(false);
  const [bagPressed, setBagPressed] = useState(false);
  const displayLocation = locationLabel?.trim() || 'Select location';
  const wordmarkColor = isDark ? colors.primary : coreColors.deepTeal;

  return (
    <View
      style={[
        styles.header,
        {
          backgroundColor: colors.surface,
          borderBottomColor: colors.outlineVariant,
        },
      ]}
    >
      <LahmText
        variant="brandWordmark"
        maxFontSizeMultiplier={1.2}
        style={{ color: wordmarkColor }}
        accessibilityRole="header"
      >
        Lahm
      </LahmText>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Deliver to ${displayLocation}. Double tap to change location.`}
        onPress={onLocationPress}
        onPressIn={() => setLocationPressed(true)}
        onPressOut={() => setLocationPressed(false)}
        style={[
          styles.locationButton,
          locationPressed ? styles.pressed : undefined,
        ]}
      >
        <Ionicons name="location" size={16} color={colors.primary} />
        <View style={styles.locationTextWrap}>
          <LahmText variant="bodySm" color="onSurfaceVariant" maxFontSizeMultiplier={1.2}>
            Deliver to
          </LahmText>
          <View style={styles.locationValueRow}>
            <LahmText
              variant="labelSm"
              color="onSurface"
              numberOfLines={1}
              maxFontSizeMultiplier={1.2}
              style={styles.locationValue}
            >
              {displayLocation}
            </LahmText>
            <Ionicons name="chevron-down" size={14} color={colors.onSurfaceVariant} />
          </View>
        </View>
      </Pressable>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={
          cartDistinctCount > 0
            ? `Shopping bag, ${cartDistinctCount} distinct items`
            : 'Shopping bag, empty'
        }
        onPress={onBagPress}
        onPressIn={() => setBagPressed(true)}
        onPressOut={() => setBagPressed(false)}
        hitSlop={4}
        style={[
          styles.bagButton,
          bagPressed ? { backgroundColor: colors.surfaceContainerLow } : undefined,
        ]}
      >
        <Ionicons name="bag-outline" size={22} color={colors.onSurface} />
        {cartDistinctCount > 0 ? (
          <View style={styles.badgeWrap}>
            <LahmBadge
              variant="numeric"
              count={cartDistinctCount}
              accessibilityLabel={`${cartDistinctCount} items in bag`}
            />
          </View>
        ) : null}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    minHeight: 56,
    paddingHorizontal: spacing.pageMargin,
    paddingVertical: spacing.gutterSm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.gutterCard,
    borderBottomWidth: layout.hairlineWidth,
  },
  locationButton: {
    flex: 1,
    minWidth: 0,
    minHeight: layout.minTouchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.gutterXs + 2,
  },
  locationTextWrap: {
    flex: 1,
    minWidth: 0,
  },
  locationValueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.gutterXs,
  },
  locationValue: {
    flexShrink: 1,
  },
  pressed: {
    opacity: 0.7,
  },
  bagButton: {
    minWidth: layout.minTouchTarget,
    minHeight: layout.minTouchTarget,
    borderRadius: layout.minTouchTarget / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeWrap: {
    position: 'absolute',
    top: 2,
    right: 0,
  },
});
