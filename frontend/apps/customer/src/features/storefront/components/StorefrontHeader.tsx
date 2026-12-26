import { Ionicons } from '@expo/vector-icons';
import { layout, radii, spacing } from '@lahm/tokens';
import { LahmBadge, LahmText, useLahmTheme } from '@lahm/ui';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import type { HomeSelectedLocation } from '../../home/types/home.types';

export type StorefrontHeaderProps = {
  selectedLocation: HomeSelectedLocation | null;
  cartDistinctCount: number;
  onBackPress: () => void;
  onLocationPress: () => void;
  onBagPress: () => void;
};

export function StorefrontHeader({
  selectedLocation,
  cartDistinctCount,
  onBackPress,
  onLocationPress,
  onBagPress,
}: StorefrontHeaderProps) {
  const { colors } = useLahmTheme();
  const [backPressed, setBackPressed] = useState(false);
  const [locationPressed, setLocationPressed] = useState(false);
  const [bagPressed, setBagPressed] = useState(false);

  const trimmedAddress = selectedLocation?.addressLine?.trim() ?? '';
  const locationLabel = selectedLocation
    ? trimmedAddress.length > 0 && !trimmedAddress.startsWith('Coordinates:')
      ? trimmedAddress
      : selectedLocation.label
    : 'Select location';

  const bagAccessibilityLabel =
    cartDistinctCount > 0
      ? `Open cart, ${cartDistinctCount} ${cartDistinctCount === 1 ? 'item' : 'items'}`
      : 'Open cart';

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.surface,
          borderBottomColor: colors.outlineVariant,
        },
      ]}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Go back"
        onPress={onBackPress}
        onPressIn={() => setBackPressed(true)}
        onPressOut={() => setBackPressed(false)}
        style={[
          styles.iconButton,
          {
            backgroundColor: backPressed
              ? colors.surfaceContainer
              : colors.surfaceContainerLow,
          },
        ]}
      >
        <Ionicons name="arrow-back" size={20} color={colors.onSurface} />
      </Pressable>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Change delivery location: ${locationLabel}`}
        onPress={onLocationPress}
        onPressIn={() => setLocationPressed(true)}
        onPressOut={() => setLocationPressed(false)}
        style={[
          styles.locationButton,
          locationPressed ? styles.pressed : undefined,
        ]}
      >
        <Ionicons name="location" size={16} color={colors.primary} />
        <View style={styles.locationCopy}>
          <LahmText variant="bodySm" color="onSurfaceVariant" numberOfLines={1}>
            Deliver to
          </LahmText>
          <LahmText variant="labelSm" color="onSurface" numberOfLines={1}>
            {locationLabel}
          </LahmText>
        </View>
        <Ionicons
          name="chevron-down"
          size={16}
          color={colors.onSurfaceVariant}
        />
      </Pressable>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={bagAccessibilityLabel}
        onPress={onBagPress}
        onPressIn={() => setBagPressed(true)}
        onPressOut={() => setBagPressed(false)}
        style={[
          styles.iconButton,
          {
            backgroundColor: bagPressed
              ? colors.surfaceContainer
              : colors.surfaceContainerLow,
          },
        ]}
      >
        <Ionicons name="bag-outline" size={20} color={colors.onSurface} />
        {cartDistinctCount > 0 ? (
          <View pointerEvents="none" style={styles.badgeWrapper}>
            <LahmBadge
              variant="numeric"
              count={cartDistinctCount}
              accessibilityLabel={`${cartDistinctCount} distinct items in cart`}
            />
          </View>
        ) : null}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.gutterSm,
    paddingHorizontal: spacing.pageMargin,
    paddingVertical: spacing.gutterSm,
    borderBottomWidth: layout.hairlineWidth,
  },
  iconButton: {
    width: layout.minTouchTarget,
    height: layout.minTouchTarget,
    borderRadius: radii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  locationButton: {
    flex: 1,
    minWidth: 0,
    minHeight: layout.minTouchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  locationCopy: {
    flex: 1,
    minWidth: 0,
    gap: 1,
  },
  badgeWrapper: {
    position: 'absolute',
    top: -4,
    right: -4,
  },
  pressed: {
    opacity: 0.72,
  },
});
