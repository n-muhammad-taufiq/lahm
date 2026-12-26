import { Ionicons } from '@expo/vector-icons';
import { layout, radii, spacing } from '@lahm/tokens';
import { LahmText, useLahmTheme } from '@lahm/ui';
import { Image } from 'expo-image';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import type { HomeCategoryItem, LaunchCategoryName } from '../types/home.types';

export type CategoryTileRowProps = {
  categories: readonly HomeCategoryItem[];
  onSelectCategory: (category: LaunchCategoryName) => void;
};

function getCategoryIconName(
  category: LaunchCategoryName,
): 'restaurant-outline' | 'leaf-outline' | 'shirt-outline' {
  switch (category) {
    case 'Food':
      return 'restaurant-outline';
    case 'Meat':
      // Respectful non-animal culinary herb icon aligned to Design System §1.1.4.
      return 'leaf-outline';
    case 'Clothing':
      return 'shirt-outline';
  }
}

function CategoryTile({
  category,
  onSelectCategory,
}: {
  category: HomeCategoryItem;
  onSelectCategory: (category: LaunchCategoryName) => void;
}) {
  const { colors } = useLahmTheme();
  const [pressed, setPressed] = useState(false);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Browse ${category.name}`}
      onPress={() => onSelectCategory(category.name)}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      style={[
        styles.tile,
        pressed ? styles.tilePressed : undefined,
      ]}
    >
      <View
        style={[
          styles.imageBox,
          { backgroundColor: colors.surfaceContainerLow },
        ]}
      >
        {category.imageUrl ? (
          <Image
            source={{ uri: category.imageUrl }}
            recyclingKey={category.id}
            contentFit="cover"
            transition={120}
            accessibilityLabel={`${category.name} category`}
            style={styles.image}
          />
        ) : (
          <Ionicons
            name={getCategoryIconName(category.name)}
            size={24}
            color={colors.primary}
          />
        )}
      </View>
      <LahmText
        variant="labelSm"
        color="onSurface"
        numberOfLines={1}
        maxFontSizeMultiplier={1.3}
        style={styles.label}
      >
        {category.name}
      </LahmText>
    </Pressable>
  );
}

export function CategoryTileRow({
  categories,
  onSelectCategory,
}: CategoryTileRowProps) {
  return (
    <View style={styles.row}>
      {categories.map((category) => (
        <CategoryTile
          key={category.id}
          category={category}
          onSelectCategory={onSelectCategory}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: spacing.gutterCard,
  },
  tile: {
    flex: 1,
    minWidth: 0,
    minHeight: layout.minTouchTarget,
    alignItems: 'center',
    gap: spacing.gutterSm,
  },
  tilePressed: {
    opacity: 0.78,
  },
  imageBox: {
    width: '100%',
    aspectRatio: 1,
    borderRadius: radii.md,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  label: {
    textAlign: 'center',
  },
});
