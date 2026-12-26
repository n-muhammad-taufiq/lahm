import { radii, spacing } from '@lahm/tokens';
import { LahmText, useLahmTheme } from '@lahm/ui';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet } from 'react-native';

export type StorefrontSectionPillsProps = {
  sections: readonly string[];
  activeSection: string;
  onSelectSection: (section: string) => void;
};

type SectionPillItemProps = {
  label: string;
  isSelected: boolean;
  onPress: (label: string) => void;
};

function SectionPillItem({ label, isSelected, onPress }: SectionPillItemProps) {
  const { colors } = useLahmTheme();
  const [pressed, setPressed] = useState(false);

  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityState={{ selected: isSelected }}
      accessibilityLabel={label}
      hitSlop={4}
      onPress={() => onPress(label)}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      style={[
        styles.pill,
        {
          backgroundColor: isSelected
            ? pressed
              ? colors.primaryHover
              : colors.primary
            : pressed
              ? colors.surfaceContainer
              : colors.surfaceContainerLow,
        },
      ]}
    >
      <LahmText
        variant="labelSm"
        color={isSelected ? 'onPrimary' : 'onSurface'}
        numberOfLines={1}
      >
        {label}
      </LahmText>
    </Pressable>
  );
}

export function StorefrontSectionPills({
  sections,
  activeSection,
  onSelectSection,
}: StorefrontSectionPillsProps) {
  if (sections.length === 0) {
    return null;
  }

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      accessibilityRole="tablist"
      contentContainerStyle={styles.row}
    >
      {sections.map((section) => (
        <SectionPillItem
          key={section}
          label={section}
          isSelected={section === activeSection}
          onPress={onSelectSection}
        />
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: {
    gap: spacing.gutterSm,
    paddingVertical: 2,
  },
  pill: {
    minHeight: 36,
    paddingHorizontal: 14,
    borderRadius: radii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
