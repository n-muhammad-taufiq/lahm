import { Ionicons } from '@expo/vector-icons';
import { BottomSheet, Host, RNHostView } from '@expo/ui';
import { layout, radii, spacing } from '@lahm/tokens';
import { LahmButton, LahmText, useLahmTheme } from '@lahm/ui';
import * as Haptics from 'expo-haptics';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  SEARCH_CATEGORY_FILTERS,
  SEARCH_SORT_LABELS,
  type SearchAvailabilityFilter,
  type SearchCategoryFilter,
  type SearchResultTab,
  type SearchSortOption,
} from '../types';

export type FilterSortSheetProps = {
  visible: boolean;
  activeTab: SearchResultTab;
  category: SearchCategoryFilter;
  availability: SearchAvailabilityFilter;
  sortBy: SearchSortOption;
  onDismiss: () => void;
  onApply: (next: {
    category: SearchCategoryFilter;
    availability: SearchAvailabilityFilter;
    sortBy: SearchSortOption;
  }) => void;
};

const AVAILABILITY_OPTIONS: readonly {
  value: SearchAvailabilityFilter;
  label: string;
}[] = [
  { value: 'all', label: 'Show all' },
  { value: 'available', label: 'Available / Open now' },
];

const PRODUCT_SORT_OPTIONS: readonly SearchSortOption[] = [
  'relevance',
  'price-asc',
  'price-desc',
];

const OUTLET_SORT_OPTIONS: readonly SearchSortOption[] = ['relevance'];

type SheetChipProps = {
  label: string;
  active: boolean;
  onPress: () => void;
};

function SheetChip({ label, active, onPress }: SheetChipProps) {
  const { colors } = useLahmTheme();
  const [pressed, setPressed] = useState(false);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      accessibilityLabel={label}
      hitSlop={4}
      onPress={onPress}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      style={[
        styles.chip,
        {
          backgroundColor: active
            ? pressed
              ? colors.primaryHover
              : colors.primary
            : pressed
              ? colors.surfaceContainer
              : colors.surfaceContainerLow,
        },
      ]}
    >
      <LahmText variant="labelSm" color={active ? 'onPrimary' : 'onSurface'}>
        {label}
      </LahmText>
    </Pressable>
  );
}

export function FilterSortSheet({
  visible,
  activeTab,
  category,
  availability,
  sortBy,
  onDismiss,
  onApply,
}: FilterSortSheetProps) {
  const { colors, resolvedScheme } = useLahmTheme();

  return (
    <Host seedColor={colors.primary} colorScheme={resolvedScheme}>
      <BottomSheet isPresented={visible} onDismiss={onDismiss} showDragIndicator>
        <RNHostView matchContents>
          <FilterSortSheetContent
            key={
              visible
                ? `${activeTab}-${category}-${availability}-${sortBy}`
                : 'closed'
            }
            activeTab={activeTab}
            category={category}
            availability={availability}
            sortBy={sortBy}
            onDismiss={onDismiss}
            onApply={onApply}
          />
        </RNHostView>
      </BottomSheet>
    </Host>
  );
}

type FilterSortSheetContentProps = Omit<FilterSortSheetProps, 'visible'>;

function FilterSortSheetContent({
  activeTab,
  category,
  availability,
  sortBy,
  onDismiss,
  onApply,
}: FilterSortSheetContentProps) {
  const { colors } = useLahmTheme();
  const insets = useSafeAreaInsets();
  const [closePressed, setClosePressed] = useState(false);

  const initialSort: SearchSortOption =
    activeTab === 'products' ? sortBy : 'relevance';

  const [draftCategory, setDraftCategory] =
    useState<SearchCategoryFilter>(category);
  const [draftAvailability, setDraftAvailability] =
    useState<SearchAvailabilityFilter>(availability);
  const [draftSort, setDraftSort] = useState<SearchSortOption>(initialSort);

  const sortOptions =
    activeTab === 'products' ? PRODUCT_SORT_OPTIONS : OUTLET_SORT_OPTIONS;

  const handleSelectChip = (updater: () => void) => {
    void Haptics.selectionAsync();
    updater();
  };

  const handleReset = () => {
    void Haptics.selectionAsync();
    setDraftCategory('All');
    setDraftAvailability('all');
    setDraftSort('relevance');
  };

  const handleApply = () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onApply({
      category: draftCategory,
      availability: draftAvailability,
      sortBy: activeTab === 'products' ? draftSort : 'relevance',
    });
  };

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.surface,
          paddingBottom: Math.max(insets.bottom, spacing.gutterMd) + spacing.gutterMd,
        },
      ]}
    >
      <View style={styles.header}>
        <LahmText variant="headlineSm" color="onSurface" accessibilityRole="header">
          Filters & Sort
        </LahmText>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close filters"
          onPress={onDismiss}
          onPressIn={() => setClosePressed(true)}
          onPressOut={() => setClosePressed(false)}
          style={[
            styles.closeButton,
            {
              backgroundColor: closePressed
                ? colors.surfaceContainerLow
                : 'transparent',
            },
          ]}
        >
          <Ionicons name="close" size={20} color={colors.onSurface} />
        </Pressable>
      </View>

      <View style={styles.group}>
        <LahmText variant="labelSm" color="onSurfaceVariant">
          Category
        </LahmText>
        <View style={styles.chipWrap}>
          {SEARCH_CATEGORY_FILTERS.map((item) => (
            <SheetChip
              key={item}
              label={item}
              active={draftCategory === item}
              onPress={() => handleSelectChip(() => setDraftCategory(item))}
            />
          ))}
        </View>
      </View>

      <View style={styles.group}>
        <LahmText variant="labelSm" color="onSurfaceVariant">
          Availability
        </LahmText>
        <View style={styles.chipWrap}>
          {AVAILABILITY_OPTIONS.map((item) => (
            <SheetChip
              key={item.value}
              label={item.label}
              active={draftAvailability === item.value}
              onPress={() =>
                handleSelectChip(() => setDraftAvailability(item.value))
              }
            />
          ))}
        </View>
      </View>

      <View style={styles.group}>
        <LahmText variant="labelSm" color="onSurfaceVariant">
          Sort by
        </LahmText>
        <View style={styles.chipWrap}>
          {sortOptions.map((option) => (
            <SheetChip
              key={option}
              label={SEARCH_SORT_LABELS[option]}
              active={draftSort === option}
              onPress={() => handleSelectChip(() => setDraftSort(option))}
            />
          ))}
        </View>
        {activeTab === 'outlets' ? (
          <LahmText variant="bodySm" color="onSurfaceVariant">
            Price sorting applies to Products only.
          </LahmText>
        ) : null}
      </View>

      <View
        style={[
          styles.footer,
          { borderTopColor: colors.outlineVariant },
        ]}
      >
        <LahmButton
          variant="secondary"
          label="Reset"
          accessibilityLabel="Reset filters"
          onPress={handleReset}
          style={styles.footerButton}
        />
        <LahmButton
          variant="primary"
          label="Apply"
          accessibilityLabel="Apply filters"
          onPress={handleApply}
          style={styles.footerButton}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: spacing.pageMargin,
    paddingTop: spacing.gutterSm,
    gap: 18,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  closeButton: {
    width: layout.minTouchTarget,
    height: layout.minTouchTarget,
    borderRadius: radii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  group: {
    gap: spacing.gutterSm,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.gutterSm,
  },
  chip: {
    minHeight: 36,
    paddingHorizontal: 14,
    borderRadius: radii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footer: {
    flexDirection: 'row',
    gap: spacing.gutterMd,
    paddingTop: spacing.gutterMd,
    borderTopWidth: layout.hairlineWidth,
  },
  footerButton: {
    flex: 1,
  },
});
