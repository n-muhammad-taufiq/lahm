import { Ionicons } from '@expo/vector-icons';
import { radii, spacing } from '@lahm/tokens';
import { LahmText, useLahmTheme } from '@lahm/ui';
import { Image } from 'expo-image';
import { memo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import type { CategoryOutletItem } from '../types/category.types';

export type CategoryOutletCardProps = {
  outlet: CategoryOutletItem;
  onPress: (outletId: string) => void;
};

function CategoryOutletCardComponent({ outlet, onPress }: CategoryOutletCardProps) {
  const { colors, isDark } = useLahmTheme();
  const [pressed, setPressed] = useState(false);

  const hasLocality = outlet.locality.trim().length > 0;
  const titleText = hasLocality ? `${outlet.name} · ${outlet.locality}` : outlet.name;

  const trimmedDescription = outlet.description?.trim() ?? '';
  const detailText =
    trimmedDescription.length > 0
      ? `${outlet.category} • ${trimmedDescription}`
      : outlet.category;

  const canOrder = outlet.isOpen && outlet.orderingEnabled;
  const statusText = !outlet.isOpen
    ? 'Closed'
    : outlet.orderingEnabled
      ? 'Open now'
      : 'Ordering paused';

  const timingText = canOrder
    ? outlet.deliveryWindow?.trim() || outlet.openingInfo?.trim() || null
    : outlet.openingInfo?.trim() || null;

  const imageUri = outlet.imageUrl?.trim() || null;

  const accessibilityLabelParts = [
    outlet.name,
    hasLocality ? outlet.locality : null,
    outlet.category,
    statusText,
    timingText,
  ].filter((part): part is string => Boolean(part));

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabelParts.join(', ')}
      onPress={() => onPress(outlet.id)}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      style={[styles.card, pressed ? styles.pressed : undefined]}
    >
      <View
        style={[
          styles.imageFrame,
          { backgroundColor: colors.surfaceContainerLow },
        ]}
      >
        {imageUri ? (
          <Image
            source={{ uri: imageUri }}
            contentFit="cover"
            transition={150}
            cachePolicy="memory-disk"
            style={styles.image}
          />
        ) : (
          <View style={styles.placeholder}>
            <Ionicons
              name="storefront-outline"
              size={28}
              color={colors.onSurfaceVariant}
            />
          </View>
        )}
      </View>

      <View style={styles.meta}>
        <View style={styles.titleRow}>
          <LahmText
            variant="titleMd"
            color="onSurface"
            numberOfLines={1}
            style={styles.title}
          >
            {titleText}
          </LahmText>
          <LahmText
            variant="labelSm"
            color={
              canOrder
                ? isDark
                  ? 'primary'
                  : 'primaryHover'
                : 'onSurfaceVariant'
            }
          >
            {statusText}
          </LahmText>
        </View>

        <LahmText variant="bodySm" color="onSurfaceVariant" numberOfLines={1}>
          {detailText}
        </LahmText>

        {timingText ? (
          <LahmText variant="bodySm" color="onSurfaceVariant" numberOfLines={1}>
            {timingText}
          </LahmText>
        ) : null}
      </View>
    </Pressable>
  );
}

export const CategoryOutletCard = memo(CategoryOutletCardComponent);

const styles = StyleSheet.create({
  card: {
    gap: 10,
  },
  pressed: {
    opacity: 0.88,
  },
  imageFrame: {
    width: '100%',
    aspectRatio: 16 / 9,
    borderRadius: radii.md,
    overflow: 'hidden',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  placeholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  meta: {
    gap: 2,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.gutterSm,
  },
  title: {
    flex: 1,
    minWidth: 0,
  },
});
