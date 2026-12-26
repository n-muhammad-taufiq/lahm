import { Ionicons } from '@expo/vector-icons';
import { layout, radii, spacing } from '@lahm/tokens';
import { LahmBadge, LahmText, useLahmTheme } from '@lahm/ui';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import type { HomeSelectedLocation } from '../../home/types/home.types';
import type { LaunchCategoryName } from '../types/category.types';

export type CategoryHeaderProps = {
  activeCategory: LaunchCategoryName;
  selectedLocation: HomeSelectedLocation | null;
  cartDistinctCount: number;
  onBackPress: () => void;
  onLocationPress: () => void;
  onBagPress: () => void;
};

export function CategoryHeader({
  activeCategory,
  selectedLocation,
  cartDistinctCount,
  onBackPress,
  onLocationPress,
  onBagPress,
}: CategoryHeaderProps) {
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

      <View style={styles.center}>
        <LahmText
          variant="headlineSm"
          color="onSurface"
          numberOfLines={1}
          maxFontSizeMultiplier={1.2}
          accessibilityRole="header"
        >
          {activeCategory}
        </LahmText>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Delivery location: ${locationLabel}. Change location`}
          hitSlop={{ top: 10, bottom: 10, left: 4, right: 8 }}
          onPress={onLocationPress}
          onPressIn={() => setLocationPressed(true)}
          onPressOut={() => setLocationPressed(false)}
          style={[
            styles.locationRow,
            locationPressed ? styles.pressed : undefined,
          ]}
        >
          <Ionicons name="location" size={14} color={colors.primary} />
          <LahmText
            variant="bodySm"
            color="onSurfaceVariant"
            numberOfLines={1}
            style={styles.locationText}
          >
            {locationLabel}
          </LahmText>
          <Ionicons
            name="chevron-down"
            size={14}
            color={colors.onSurfaceVariant}
          />
        </Pressable>
      </View>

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
              accessibilityLabel={`${cartDistinctCount} items in cart`}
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
    gap: spacing.gutterCard,
    paddingHorizontal: spacing.pageMargin,
    paddingVertical: spacing.gutterCard,
    borderBottomWidth: layout.hairlineWidth,
  },
  iconButton: {
    width: layout.minTouchTarget,
    height: layout.minTouchTarget,
    borderRadius: radii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.gutterXs,
    alignSelf: 'flex-start',
    maxWidth: '100%',
  },
  locationText: {
    flexShrink: 1,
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
