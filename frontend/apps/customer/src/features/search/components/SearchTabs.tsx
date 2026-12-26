import { layout, spacing } from '@lahm/tokens';
import { LahmText, useLahmTheme } from '@lahm/ui';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import type { SearchResultTab } from '../types';

export type SearchTabsProps = {
  activeTab: SearchResultTab;
  onSelectTab: (tab: SearchResultTab) => void;
};

const TABS: readonly { id: SearchResultTab; label: string }[] = [
  { id: 'products', label: 'Products' },
  { id: 'outlets', label: 'Outlets' },
];

type SearchTabItemProps = {
  id: SearchResultTab;
  label: string;
  isSelected: boolean;
  onPress: (tab: SearchResultTab) => void;
};

function SearchTabItem({ id, label, isSelected, onPress }: SearchTabItemProps) {
  const { colors, isDark } = useLahmTheme();
  const [pressed, setPressed] = useState(false);

  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityState={{ selected: isSelected }}
      accessibilityLabel={label}
      onPress={() => onPress(id)}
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
        color={
          isSelected ? (isDark ? 'primary' : 'primaryHover') : 'onSurfaceVariant'
        }
      >
        {label}
      </LahmText>
    </Pressable>
  );
}

export function SearchTabs({ activeTab, onSelectTab }: SearchTabsProps) {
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
      {TABS.map((tab) => (
        <SearchTabItem
          key={tab.id}
          id={tab.id}
          label={tab.label}
          isSelected={tab.id === activeTab}
          onPress={onSelectTab}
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
