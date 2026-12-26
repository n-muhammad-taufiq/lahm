import { Ionicons } from '@expo/vector-icons';
import { layout, radii, spacing } from '@lahm/tokens';
import { LahmText, useLahmTheme } from '@lahm/ui';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { formatOrderReference } from '../../orders/types/myOrders.types';
import type { ReportFlowMode } from '../types/reportIssue.types';

export type ReportIssueHeaderProps = {
  flow: ReportFlowMode;
  orderNumber: string | null;
  outletName: string | null;
  onBackPress: () => void;
};

export function ReportIssueHeader({
  flow,
  orderNumber,
  outletName,
  onBackPress,
}: ReportIssueHeaderProps) {
  const { colors } = useLahmTheme();
  const [backPressed, setBackPressed] = useState(false);

  const title =
    flow === 'clothing'
      ? 'Clothing Return Request'
      : flow === 'general'
        ? 'General Support'
        : 'Report Order Issue';

  const subtitle =
    flow === 'general' || !orderNumber
      ? 'Account, payments & general help'
      : outletName
        ? `Order ${formatOrderReference(orderNumber)} • ${outletName}`
        : `Order ${formatOrderReference(orderNumber)}`;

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
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back to Support"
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
          >
            {title}
          </LahmText>
          <LahmText
            variant="bodySm"
            color="onSurfaceVariant"
            numberOfLines={1}
          >
            {subtitle}
          </LahmText>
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
    gap: spacing.gutterSm,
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
