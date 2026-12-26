import { Ionicons } from '@expo/vector-icons';
import { layout, radii, spacing } from '@lahm/tokens';
import { LahmText, useLahmTheme } from '@lahm/ui';
import { Image } from 'expo-image';
import { memo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { formatInrPrice } from '../../home/types/home.types';
import type { SearchOutletRecord, SearchProductRecord } from '../types';

export type SearchProductRowProps = {
  item: SearchProductRecord;
  showBottomBorder: boolean;
  onPress: (outletId: string) => void;
};

function SearchProductRowComponent({
  item,
  showBottomBorder,
  onPress,
}: SearchProductRowProps) {
  const { colors, isDark } = useLahmTheme();
  const [pressed, setPressed] = useState(false);

  const imageUri = item.imageUrl?.trim() || null;
  const outletLabel = item.locality?.trim()
    ? `${item.outletName} · ${item.locality.trim()} • ${item.category}`
    : `${item.outletName} • ${item.category}`;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${item.name}, ${item.outletName}, ${formatInrPrice(item.price)}, ${item.isAvailable ? 'Available' : 'Unavailable'}`}
      onPress={() => onPress(item.outletId)}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      style={[
        styles.row,
        {
          backgroundColor: pressed ? colors.surfaceContainerLow : colors.surface,
          borderTopColor: colors.outlineVariant,
          borderBottomColor: colors.outlineVariant,
          borderBottomWidth: showBottomBorder ? layout.hairlineWidth : 0,
        },
      ]}
    >
      <View
        style={[
          styles.thumbnailFrame,
          {
            backgroundColor: colors.surfaceContainerLow,
            opacity: item.isAvailable ? 1 : 0.6,
          },
        ]}
      >
        {imageUri ? (
          <Image
            source={{ uri: imageUri }}
            recyclingKey={item.id}
            contentFit="cover"
            transition={150}
            cachePolicy="memory-disk"
            style={styles.thumbnail}
          />
        ) : (
          <View style={styles.placeholder}>
            <Ionicons
              name="image-outline"
              size={22}
              color={colors.onSurfaceVariant}
            />
          </View>
        )}
      </View>

      <View style={styles.copy}>
        <LahmText
          variant="titleMd"
          color={item.isAvailable ? 'onSurface' : 'onSurfaceVariant'}
          numberOfLines={1}
        >
          {item.name}
        </LahmText>
        <LahmText variant="bodySm" color="onSurfaceVariant" numberOfLines={1}>
          {outletLabel}
        </LahmText>
        <View style={styles.priceRow}>
          <LahmText
            variant="titleMd"
            color={item.isAvailable ? 'onSurface' : 'onSurfaceVariant'}
            tabularNums
          >
            {formatInrPrice(item.price)}
          </LahmText>
          <LahmText
            variant="labelSm"
            color={
              item.isAvailable
                ? isDark
                  ? 'primary'
                  : 'primaryHover'
                : 'onSurfaceVariant'
            }
          >
            {item.isAvailable ? 'Available' : 'Unavailable'}
          </LahmText>
        </View>
      </View>
    </Pressable>
  );
}

export const SearchProductRow = memo(SearchProductRowComponent);

export type SearchOutletRowProps = {
  item: SearchOutletRecord;
  showBottomBorder: boolean;
  onPress: (outletId: string) => void;
};

function SearchOutletRowComponent({
  item,
  showBottomBorder,
  onPress,
}: SearchOutletRowProps) {
  const { colors, isDark } = useLahmTheme();
  const [pressed, setPressed] = useState(false);

  const canOrder = item.isOpen && item.orderingEnabled;
  const statusText = !item.isOpen
    ? 'Closed'
    : item.orderingEnabled
      ? 'Open now'
      : 'Ordering paused';

  const trimmedDescription = item.description?.trim() ?? '';
  const categoryLine =
    trimmedDescription.length > 0
      ? `${item.category} • ${trimmedDescription}`
      : item.category;

  const timingText = canOrder
    ? item.deliveryWindow?.trim() || item.openingInfo?.trim() || null
    : item.openingInfo?.trim() || null;

  const imageUri = item.imageUrl?.trim() || null;
  const titleText = item.locality.trim()
    ? `${item.name} · ${item.locality.trim()}`
    : item.name;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${titleText}, ${item.category}, ${statusText}${timingText ? `, ${timingText}` : ''}`}
      onPress={() => onPress(item.id)}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      style={[
        styles.row,
        {
          backgroundColor: pressed ? colors.surfaceContainerLow : colors.surface,
          borderTopColor: colors.outlineVariant,
          borderBottomColor: colors.outlineVariant,
          borderBottomWidth: showBottomBorder ? layout.hairlineWidth : 0,
        },
      ]}
    >
      <View
        style={[
          styles.thumbnailFrame,
          { backgroundColor: colors.surfaceContainerLow },
        ]}
      >
        {imageUri ? (
          <Image
            source={{ uri: imageUri }}
            recyclingKey={item.id}
            contentFit="cover"
            transition={150}
            cachePolicy="memory-disk"
            style={styles.thumbnail}
          />
        ) : (
          <View style={styles.placeholder}>
            <Ionicons
              name="storefront-outline"
              size={24}
              color={colors.onSurfaceVariant}
            />
          </View>
        )}
      </View>

      <View style={styles.copy}>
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
              canOrder ? (isDark ? 'primary' : 'primaryHover') : 'onSurfaceVariant'
            }
          >
            {statusText}
          </LahmText>
        </View>

        <LahmText variant="bodySm" color="onSurfaceVariant" numberOfLines={1}>
          {categoryLine}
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

export const SearchOutletRow = memo(SearchOutletRowComponent);

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.gutterCard,
    paddingVertical: 14,
    borderTopWidth: layout.hairlineWidth,
  },
  thumbnailFrame: {
    width: 80,
    height: 80,
    borderRadius: radii.default,
    overflow: 'hidden',
  },
  thumbnail: {
    width: '100%',
    height: '100%',
  },
  placeholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  copy: {
    flex: 1,
    minWidth: 0,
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
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.gutterSm,
    marginTop: spacing.gutterXs,
  },
});
