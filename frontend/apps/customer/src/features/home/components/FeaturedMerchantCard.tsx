import { Ionicons } from '@expo/vector-icons';
import { radii, spacing } from '@lahm/tokens';
import { LahmText, useLahmTheme } from '@lahm/ui';
import { Image } from 'expo-image';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import type { HomeOutletSummary } from '../types/home.types';

export type FeaturedMerchantCardProps = {
  outlet: HomeOutletSummary;
  cardWidth: number;
  onPress: (outlet: HomeOutletSummary) => void;
};

export function FeaturedMerchantCard({
  outlet,
  cardWidth,
  onPress,
}: FeaturedMerchantCardProps) {
  const { colors } = useLahmTheme();
  const [pressed, setPressed] = useState(false);
  const canOrder = outlet.isOpen && outlet.orderingEnabled;
  const statusLabel = !outlet.isOpen
    ? 'Closed'
    : outlet.orderingEnabled
      ? 'Open now'
      : 'Ordering paused';
  const metaLabel = canOrder ? (outlet.deliveryWindow ?? statusLabel) : statusLabel;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${outlet.name}, ${outlet.locality}, ${outlet.category}, ${statusLabel}`}
      onPress={() => onPress(outlet)}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      style={[
        styles.card,
        { width: cardWidth },
        !canOrder ? styles.unavailable : undefined,
        pressed ? styles.pressed : undefined,
      ]}
    >
      <View
        style={[
          styles.imageFrame,
          { backgroundColor: colors.surfaceContainerLow },
        ]}
      >
        {outlet.imageUrl ? (
          <Image
            source={{ uri: outlet.imageUrl }}
            recyclingKey={outlet.id}
            contentFit="cover"
            transition={120}
            accessibilityLabel={`${outlet.name} storefront`}
            style={styles.image}
          />
        ) : (
          <Ionicons name="storefront-outline" size={26} color={colors.secondaryText} />
        )}
      </View>

      <View style={styles.metaBlock}>
        <LahmText
          variant="titleMd"
          color={canOrder ? 'onSurface' : 'onSurfaceVariant'}
          numberOfLines={1}
        >
          {outlet.name} · {outlet.locality}
        </LahmText>
        <LahmText variant="bodySm" color="onSurfaceVariant" numberOfLines={1}>
          {outlet.category} · {metaLabel}
        </LahmText>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: spacing.gutterSm,
  },
  pressed: {
    opacity: 0.78,
  },
  unavailable: {
    opacity: 0.72,
  },
  imageFrame: {
    width: '100%',
    aspectRatio: 16 / 10,
    borderRadius: radii.md,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  metaBlock: {
    gap: 2,
  },
});
