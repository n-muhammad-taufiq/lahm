import { Ionicons } from '@expo/vector-icons';
import { layout, radii, spacing } from '@lahm/tokens';
import {
  LahmSearchBar,
  LahmText,
  useLahmTheme,
  type LahmSearchBarHandle,
} from '@lahm/ui';
import { useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import type { HomeSelectedLocation } from '../../home/types/home.types';
import { formatSearchResultCount, type SearchResultTab } from '../types';

export type SearchHeaderProps = {
  query: string;
  activeTab: SearchResultTab;
  resultCount: number;
  showResultCount?: boolean;
  selectedLocation: HomeSelectedLocation | null;
  onChangeQuery: (value: string) => void;
  onClearQuery: () => void;
  onBackPress: () => void;
  onLocationPress: () => void;
};

export function SearchHeader({
  query,
  activeTab,
  resultCount,
  showResultCount = true,
  selectedLocation,
  onChangeQuery,
  onClearQuery,
  onBackPress,
  onLocationPress,
}: SearchHeaderProps) {
  const { colors } = useLahmTheme();
  const searchBarRef = useRef<LahmSearchBarHandle | null>(null);
  const [backPressed, setBackPressed] = useState(false);
  const [clearPressed, setClearPressed] = useState(false);
  const [locationPressed, setLocationPressed] = useState(false);

  const trimmedAddress = selectedLocation?.addressLine?.trim() ?? '';
  const locationLabel = selectedLocation
    ? trimmedAddress.length > 0 && !trimmedAddress.startsWith('Coordinates:')
      ? trimmedAddress
      : selectedLocation.label
    : 'Select location';

  const handleClear = () => {
    onClearQuery();
    searchBarRef.current?.focus();
  };

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.surface,
          borderBottomColor: colors.outlineVariant,
        },
      ]}
    >
      <View style={styles.topRow}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back to Home"
          onPress={onBackPress}
          onPressIn={() => setBackPressed(true)}
          onPressOut={() => setBackPressed(false)}
          style={[
            styles.backButton,
            {
              backgroundColor: backPressed
                ? colors.surfaceContainer
                : colors.surfaceContainerLow,
            },
          ]}
        >
          <Ionicons name="arrow-back" size={20} color={colors.onSurface} />
        </Pressable>

        <LahmSearchBar
          handleRef={searchBarRef}
          value={query}
          onChangeText={onChangeQuery}
          placeholder="Search food, meat, clothing, or outlets"
          accessibilityLabel="Search food, meat, clothing, or outlets"
          containerStyle={styles.searchBar}
          leading={
            <Ionicons name="search" size={18} color={colors.onSurfaceVariant} />
          }
          trailing={
            query.length > 0 ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Clear search query"
                hitSlop={12}
                onPress={handleClear}
                onPressIn={() => setClearPressed(true)}
                onPressOut={() => setClearPressed(false)}
                style={[styles.clearButton, clearPressed ? styles.pressed : undefined]}
              >
                <Ionicons
                  name="close-circle"
                  size={18}
                  color={colors.onSurfaceVariant}
                />
              </Pressable>
            ) : null
          }
        />
      </View>

      <View style={styles.contextRow}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Delivery location: ${locationLabel}. Change location`}
          hitSlop={{ top: 4, bottom: 4, left: 4, right: 8 }}
          onPress={onLocationPress}
          onPressIn={() => setLocationPressed(true)}
          onPressOut={() => setLocationPressed(false)}
          style={[
            styles.locationLink,
            locationPressed ? styles.pressed : undefined,
          ]}
        >
          <Ionicons name="location" size={14} color={colors.primary} />
          <LahmText
            variant="bodySm"
            color="onSurfaceVariant"
            numberOfLines={1}
            style={styles.locationText}
          >
            {locationLabel}
          </LahmText>
        </Pressable>

        {showResultCount ? (
          <LahmText
            variant="bodySm"
            color="onSurfaceVariant"
            tabularNums
            accessibilityLiveRegion="polite"
          >
            {formatSearchResultCount(resultCount, activeTab)}
          </LahmText>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: spacing.pageMargin,
    paddingTop: 10,
    paddingBottom: 10,
    gap: spacing.gutterSm,
    borderBottomWidth: layout.hairlineWidth,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.gutterSm,
  },
  backButton: {
    width: layout.minTouchTarget,
    height: layout.minTouchTarget,
    borderRadius: radii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchBar: {
    flex: 1,
    minHeight: layout.minTouchTarget,
  },
  clearButton: {
    padding: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  contextRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.gutterSm,
    paddingHorizontal: spacing.gutterXs,
  },
  locationLink: {
    flex: 1,
    minWidth: 0,
    minHeight: 36,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.gutterXs,
  },
  locationText: {
    flexShrink: 1,
  },
  pressed: {
    opacity: 0.72,
  },
});
