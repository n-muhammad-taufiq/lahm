import { Ionicons } from '@expo/vector-icons';
import { radii, spacing } from '@lahm/tokens';
import { LahmText, useLahmTheme } from '@lahm/ui';
import { Image } from 'expo-image';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { formatInrPrice, type HomeProductSummary } from '../types/home.types';

export type HomeProductCardProps = {
  item: HomeProductSummary;
  aspectVariant: 'compact' | 'portrait';
  onPress: (item: HomeProductSummary) => void;
};

export function HomeProductCard({
  item,
  aspectVariant,
  onPress,
}: HomeProductCardProps) {
  const { colors } = useLahmTheme();
  const [pressed, setPressed] = useState(false);
  const formattedPrice = formatInrPrice(item.price);
  const merchantLine = item.locality
    ? `${item.merchantName} · ${item.locality}`
    : item.merchantName;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${item.name}, ${formattedPrice}, ${merchantLine}${item.isAvailable ? '' : ', currently unavailable'}`}
      onPress={() => onPress(item)}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      style={[
        styles.card,
        !item.isAvailable ? styles.unavailable : undefined,
        pressed ? styles.pressed : undefined,
      ]}
    >
      <View
        style={[
          styles.imageFrame,
          aspectVariant === 'portrait' ? styles.portraitAspect : styles.compactAspect,
          { backgroundColor: colors.surfaceContainerLow },
        ]}
      >
        {item.imageUrl ? (
          <Image
            source={{ uri: item.imageUrl }}
            recyclingKey={item.id}
            contentFit="cover"
            transition={120}
            accessibilityLabel={item.name}
            style={styles.image}
          />
        ) : (
          <Ionicons name="image-outline" size={24} color={colors.secondaryText} />
        )}
      </View>

      <View style={styles.metaBlock}>
        <View style={styles.titleRow}>
          <LahmText
            variant="titleMd"
            color={item.isAvailable ? 'onSurface' : 'onSurfaceVariant'}
            numberOfLines={1}
            style={styles.title}
          >
            {item.name}
          </LahmText>
          <LahmText
            variant="titleMd"
            color={item.isAvailable ? 'onSurface' : 'onSurfaceVariant'}
            tabularNums
            style={styles.price}
          >
            {formattedPrice}
          </LahmText>
        </View>

        <LahmText variant="bodySm" color="onSurfaceVariant" numberOfLines={1}>
          {merchantLine}
        </LahmText>

        {item.deliveryWindow ? (
          <LahmText variant="bodySm" color="onSurfaceVariant" numberOfLines={1}>
            {item.deliveryWindow}
          </LahmText>
        ) : !item.isAvailable ? (
          <LahmText variant="bodySm" color="onSurfaceVariant" numberOfLines={1}>
            Currently unavailable
          </LahmText>
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    minWidth: 0,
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
    borderRadius: radii.md,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  compactAspect: {
    aspectRatio: 4 / 3,
  },
  portraitAspect: {
    aspectRatio: 3 / 4,
  },
  image: {
    width: '100%',
    height: '100%',
  },
  metaBlock: {
    gap: 2,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: spacing.gutterSm,
  },
  title: {
    flex: 1,
    minWidth: 0,
  },
  price: {
    flexShrink: 0,
  },
});
