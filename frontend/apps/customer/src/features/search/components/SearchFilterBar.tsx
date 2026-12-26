import { Ionicons } from '@expo/vector-icons';
import { layout, radii, spacing } from '@lahm/tokens';
import { LahmBadge, LahmText, useLahmTheme } from '@lahm/ui';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet } from 'react-native';
import {
  SEARCH_SORT_LABELS,
  getActiveFilterCount,
  type SearchAvailabilityFilter,
  type SearchCategoryFilter,
  type SearchResultTab,
  type SearchSortOption,
} from '../types';

export type SearchFilterBarProps = {
  activeTab: SearchResultTab;
  category: SearchCategoryFilter;
  availability: SearchAvailabilityFilter;
  effectiveSortBy: SearchSortOption;
  onOpenSheet: () => void;
  onClearCategory: () => void;
  onClearAvailability: () => void;
};

type ActiveChipProps = {
  label: string;
  accessibilityLabel: string;
  onPress: () => void;
};

function ActiveFilterChip({
  label,
  accessibilityLabel,
  onPress,
}: ActiveChipProps) {
  const { colors } = useLahmTheme();
  const [pressed, setPressed] = useState(false);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      hitSlop={4}
      onPress={onPress}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      style={[
        styles.activeChip,
        {
          backgroundColor: pressed ? colors.primaryHover : colors.primary,
        },
      ]}
    >
      <LahmText variant="labelSm" color="onPrimary">
        {label}
      </LahmText>
      <Ionicons name="close" size={14} color={colors.onPrimary} />
    </Pressable>
  );
}

export function SearchFilterBar({
  activeTab,
  category,
  availability,
  effectiveSortBy,
  onOpenSheet,
  onClearCategory,
  onClearAvailability,
}: SearchFilterBarProps) {
  const { colors } = useLahmTheme();
  const [filtersPressed, setFiltersPressed] = useState(false);
  const [sortPressed, setSortPressed] = useState(false);

  const activeFilterCount = getActiveFilterCount(category, availability);
  const availabilityLabel =
    activeTab === 'products' ? 'Available now' : 'Open now';

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={
          activeFilterCount > 0
            ? `Open filters, ${activeFilterCount} active`
            : 'Open filters'
        }
        hitSlop={4}
        onPress={onOpenSheet}
        onPressIn={() => setFiltersPressed(true)}
        onPressOut={() => setFiltersPressed(false)}
        style={[
          styles.outlinedPill,
          {
            backgroundColor: filtersPressed
              ? colors.surfaceContainerLow
              : colors.surface,
            borderColor: colors.outlineVariant,
          },
        ]}
      >
        <Ionicons name="options-outline" size={16} color={colors.primary} />
        <LahmText variant="labelSm" color="onSurface">
          Filters
        </LahmText>
        {activeFilterCount > 0 ? (
          <LahmBadge
            variant="numeric"
            count={activeFilterCount}
            accessibilityLabel={`${activeFilterCount} active filters`}
          />
        ) : null}
      </Pressable>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Sort by ${SEARCH_SORT_LABELS[effectiveSortBy]}. Open sort options`}
        hitSlop={4}
        onPress={onOpenSheet}
        onPressIn={() => setSortPressed(true)}
        onPressOut={() => setSortPressed(false)}
        style={[
          styles.tonalPill,
          {
            backgroundColor: sortPressed
              ? colors.surfaceContainer
              : colors.surfaceContainerLow,
          },
        ]}
      >
        <Ionicons
          name="swap-vertical"
          size={16}
          color={colors.onSurfaceVariant}
        />
        <LahmText variant="labelSm" color="onSurface">
          {`Sort: ${SEARCH_SORT_LABELS[effectiveSortBy]}`}
        </LahmText>
      </Pressable>

      {category !== 'All' ? (
        <ActiveFilterChip
          label={category}
          accessibilityLabel={`Remove category filter ${category}`}
          onPress={onClearCategory}
        />
      ) : null}

      {availability === 'available' ? (
        <ActiveFilterChip
          label={availabilityLabel}
          accessibilityLabel={`Remove availability filter ${availabilityLabel}`}
          onPress={onClearAvailability}
        />
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.gutterSm,
    paddingVertical: 2,
  },
  outlinedPill: {
    minHeight: 36,
    paddingHorizontal: spacing.gutterCard,
    borderRadius: radii.full,
    borderWidth: layout.hairlineWidth,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  tonalPill: {
    minHeight: 36,
    paddingHorizontal: spacing.gutterCard,
    borderRadius: radii.full,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.gutterXs,
  },
  activeChip: {
    minHeight: 36,
    paddingHorizontal: spacing.gutterCard,
    borderRadius: radii.full,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.gutterXs,
  },
});
