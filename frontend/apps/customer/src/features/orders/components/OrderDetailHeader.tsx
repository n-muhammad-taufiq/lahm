import { Ionicons } from '@expo/vector-icons';
import { layout, radii, spacing } from '@lahm/tokens';
import { LahmStatusPill, LahmText, useLahmTheme } from '@lahm/ui';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import {
  formatDetailDateTime,
  formatOrderReference,
  mapOrderStatusDisplay,
} from '../types/orderDetail.types';

export type OrderDetailHeaderProps = {
  orderNumber: string;
  placedAt: string;
  status: string;
  cancelledBy?: string | null;
  onBackPress: () => void;
};

export function OrderDetailHeader({
  orderNumber,
  placedAt,
  status,
  cancelledBy,
  onBackPress,
}: OrderDetailHeaderProps) {
  const { colors } = useLahmTheme();
  const [backPressed, setBackPressed] = useState(false);

  const orderRef = formatOrderReference(orderNumber);
  const placedLabel = formatDetailDateTime(placedAt);
  const statusDisplay = mapOrderStatusDisplay(status, cancelledBy);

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
            accessibilityLabel="Back to My Orders"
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

          <View style={styles.titleBlock}>
            <LahmText
              variant="headlineSm"
              color="onSurface"
              accessibilityRole="header"
              numberOfLines={1}
              maxFontSizeMultiplier={1.35}
            >
              Order{' '}
              <LahmText
                variant="monoMd"
                color="onSurface"
                tabularNums
                maxFontSizeMultiplier={1.35}
              >
                {orderRef}
              </LahmText>
            </LahmText>
            <LahmText
              variant="bodySm"
              color="onSurfaceVariant"
              numberOfLines={1}
              maxFontSizeMultiplier={1.35}
            >
              {placedLabel}
            </LahmText>
          </View>
        </View>

        <LahmStatusPill label={statusDisplay.label} tone={statusDisplay.tone} />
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
  titleBlock: {
    flex: 1,
    minWidth: 0,
    gap: 1,
  },
});
