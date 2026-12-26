import { Ionicons } from '@expo/vector-icons';
import { layout, radii, spacing } from '@lahm/tokens';
import { LahmStatusPill, LahmText, useLahmTheme } from '@lahm/ui';
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import {
  formatOrderReference,
  type DerivedTrackingVisualState,
} from '../types/tracking.types';

export type TrackingHeaderProps = {
  orderNumber: string;
  outletName: string;
  visualState: DerivedTrackingVisualState;
  isRefreshing: boolean;
  onBackPress: () => void;
  onRefreshPress: () => void;
};

export function TrackingHeader({
  orderNumber,
  outletName,
  visualState,
  isRefreshing,
  onBackPress,
  onRefreshPress,
}: TrackingHeaderProps) {
  const { colors } = useLahmTheme();
  const [backPressed, setBackPressed] = useState(false);
  const [refreshPressed, setRefreshPressed] = useState(false);

  const orderRef = formatOrderReference(orderNumber);

  return (
    <View
      style={[
        styles.header,
        {
          backgroundColor: colors.surface,
          borderBottomColor: colors.outlineVariant,
          borderBottomWidth: layout.hairlineWidth,
        },
      ]}
    >
      <View style={styles.row}>
        <View style={styles.leftGroup}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Back to Order Details"
            hitSlop={4}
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
            <Ionicons name="arrow-back" size={22} color={colors.onSurface} />
          </Pressable>

          <View style={styles.titleColumn}>
            <LahmText
              variant="headlineSm"
              color="onSurface"
              accessibilityRole="header"
              numberOfLines={1}
            >
              Track{' '}
              <LahmText variant="monoMd" color="onSurface" tabularNums>
                {orderRef}
              </LahmText>
            </LahmText>
            <LahmText
              variant="bodySm"
              color="onSurfaceVariant"
              numberOfLines={1}
            >
              {outletName}
            </LahmText>
          </View>
        </View>

        <View style={styles.rightGroup}>
          <LahmStatusPill
            label={visualState.badgeLabel}
            tone={visualState.badgeTone}
          />

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Refresh tracking state"
            accessibilityState={{ busy: isRefreshing }}
            hitSlop={4}
            disabled={isRefreshing}
            onPress={onRefreshPress}
            onPressIn={() => setRefreshPressed(true)}
            onPressOut={() => setRefreshPressed(false)}
            style={[
              styles.refreshButton,
              {
                backgroundColor: refreshPressed
                  ? colors.surfaceContainer
                  : colors.surfaceContainerLow,
              },
            ]}
          >
            {isRefreshing ? (
              <ActivityIndicator size="small" color={colors.primary} />
            ) : (
              <Ionicons name="refresh" size={18} color={colors.onSurface} />
            )}
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: spacing.pageMargin,
    paddingVertical: 10,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.gutterSm,
  },
  leftGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.gutterSm,
    flex: 1,
    minWidth: 0,
  },
  backButton: {
    width: layout.minTouchTarget,
    height: layout.minTouchTarget,
    borderRadius: radii.full,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  titleColumn: {
    flex: 1,
    minWidth: 0,
    gap: 1,
  },
  rightGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.gutterSm,
    flexShrink: 0,
  },
  refreshButton: {
    width: 36,
    height: 36,
    borderRadius: radii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
