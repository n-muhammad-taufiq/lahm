import { radii, spacing } from '@lahm/tokens';
import { LahmText, useLahmTheme } from '@lahm/ui';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { formatOutletCount } from '../types/category.types';

export type CategoryFilterBarProps = {
  openOnly: boolean;
  totalCount: number;
  onChangeOpenOnly: (openOnly: boolean) => void;
};

export function CategoryFilterBar({
  openOnly,
  totalCount,
  onChangeOpenOnly,
}: CategoryFilterBarProps) {
  const { colors } = useLahmTheme();
  const [allPressed, setAllPressed] = useState(false);
  const [openPressed, setOpenPressed] = useState(false);

  return (
    <View style={styles.row}>
      <View style={styles.pills}>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ selected: !openOnly }}
          accessibilityLabel="Show all outlets"
          hitSlop={4}
          onPress={() => onChangeOpenOnly(false)}
          onPressIn={() => setAllPressed(true)}
          onPressOut={() => setAllPressed(false)}
          style={[
            styles.pill,
            {
              backgroundColor: !openOnly
                ? allPressed
                  ? colors.primaryHover
                  : colors.primary
                : allPressed
                  ? colors.surfaceContainer
                  : colors.surfaceContainerLow,
            },
          ]}
        >
          <LahmText
            variant="labelSm"
            color={!openOnly ? 'onPrimary' : 'onSurface'}
          >
            All outlets
          </LahmText>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityState={{ selected: openOnly }}
          accessibilityLabel="Show open outlets only"
          hitSlop={4}
          onPress={() => onChangeOpenOnly(true)}
          onPressIn={() => setOpenPressed(true)}
          onPressOut={() => setOpenPressed(false)}
          style={[
            styles.pill,
            {
              backgroundColor: openOnly
                ? openPressed
                  ? colors.primaryHover
                  : colors.primary
                : openPressed
                  ? colors.surfaceContainer
                  : colors.surfaceContainerLow,
            },
          ]}
        >
          <LahmText
            variant="labelSm"
            color={openOnly ? 'onPrimary' : 'onSurface'}
          >
            Open now
          </LahmText>
        </Pressable>
      </View>

      <LahmText
        variant="bodySm"
        color="onSurfaceVariant"
        tabularNums
        accessibilityLiveRegion="polite"
      >
        {formatOutletCount(totalCount)}
      </LahmText>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.gutterSm,
  },
  pills: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.gutterSm,
  },
  pill: {
    minHeight: 36,
    paddingHorizontal: spacing.gutterMd,
    borderRadius: radii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
