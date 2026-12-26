import { layout, spacing } from '@lahm/tokens';
import { LahmText, useLahmTheme } from '@lahm/ui';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { LAUNCH_CATEGORIES, type LaunchCategoryName } from '../types/category.types';

export type CategoryTabsProps = {
  activeCategory: LaunchCategoryName;
  onSelectCategory: (category: LaunchCategoryName) => void;
};

function CategoryTabItem({
  category,
  isSelected,
  onSelect,
}: {
  category: LaunchCategoryName;
  isSelected: boolean;
  onSelect: (category: LaunchCategoryName) => void;
}) {
  const { colors, isDark } = useLahmTheme();
  const [pressed, setPressed] = useState(false);

  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityState={{ selected: isSelected }}
      accessibilityLabel={category}
      onPress={() => onSelect(category)}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      style={[
        styles.tab,
        {
          borderBottomColor: isSelected ? colors.primary : 'transparent',
          opacity: pressed && !isSelected ? 0.72 : 1,
        },
      ]}
    >
      <LahmText
        variant="labelLg"
        maxFontSizeMultiplier={1.2}
        color={
          isSelected
            ? isDark
              ? 'primary'
              : 'primaryHover'
            : 'onSurfaceVariant'
        }
      >
        {category}
      </LahmText>
    </Pressable>
  );
}

export function CategoryTabs({ activeCategory, onSelectCategory }: CategoryTabsProps) {
  const { colors } = useLahmTheme();

  return (
    <View
      accessibilityRole="tablist"
      style={[
        styles.container,
        {
          backgroundColor: colors.surface,
          borderBottomColor: colors.outlineVariant,
        },
      ]}
    >
      {LAUNCH_CATEGORIES.map((category) => (
        <CategoryTabItem
          key={category}
          category={category}
          isSelected={category === activeCategory}
          onSelect={onSelectCategory}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.gutterLg,
    paddingHorizontal: spacing.pageMargin,
    borderBottomWidth: layout.hairlineWidth,
  },
  tab: {
    minHeight: layout.minTouchTarget,
    justifyContent: 'center',
    paddingHorizontal: 2,
    borderBottomWidth: 2,
  },
});
