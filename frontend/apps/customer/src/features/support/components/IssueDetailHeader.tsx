import { Ionicons } from '@expo/vector-icons';
import { layout, radii, spacing } from '@lahm/tokens';
import { LahmStatusPill, LahmText, useLahmTheme } from '@lahm/ui';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import {
  formatOrderReference,
  formatTicketCategoryLabel,
  formatTicketReference,
  mapTicketStatusDisplay,
  type SupportTicketCategory,
  type SupportTicketStatus,
} from '../types/support.types';

export type IssueDetailHeaderProps = {
  ticketNumber: string;
  orderNumber: string | null;
  category: SupportTicketCategory;
  status: SupportTicketStatus;
  onBackPress: () => void;
};

export function IssueDetailHeader({
  ticketNumber,
  orderNumber,
  category,
  status,
  onBackPress,
}: IssueDetailHeaderProps) {
  const { colors } = useLahmTheme();
  const [backPressed, setBackPressed] = useState(false);

  const formattedTicketRef = formatTicketReference(ticketNumber);
  const categoryLabel = formatTicketCategoryLabel(category);
  const subtitle = orderNumber
    ? `Order ${formatOrderReference(orderNumber)} • ${categoryLabel}`
    : categoryLabel;
  const statusDisplay = mapTicketStatusDisplay(status);

  return (
    <View
      style={[
        styles.header,
        {
          backgroundColor: colors.surface,
          borderBottomColor: colors.outlineVariant,
        },
      ]}
    >
      <View style={styles.leftRow}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back to Support"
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

        <View style={styles.titleBlock}>
          <View style={styles.titleLine}>
            <LahmText variant="headlineSm" color="onSurface" numberOfLines={1}>
              Issue{' '}
            </LahmText>
            <LahmText
              variant="monoMd"
              color="onSurface"
              tabularNums
              numberOfLines={1}
              style={styles.refCode}
            >
              {formattedTicketRef}
            </LahmText>
          </View>
          <LahmText
            variant="bodySm"
            color="onSurfaceVariant"
            numberOfLines={1}
          >
            {subtitle}
          </LahmText>
        </View>
      </View>

      <LahmStatusPill
        label={statusDisplay.label}
        tone={statusDisplay.tone}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.gutterSm,
    paddingHorizontal: spacing.pageMargin,
    paddingVertical: 10,
    borderBottomWidth: layout.hairlineWidth,
  },
  leftRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.gutterSm,
    minWidth: 0,
  },
  backButton: {
    width: layout.minTouchTarget,
    height: layout.minTouchTarget,
    borderRadius: radii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleBlock: {
    flex: 1,
    minWidth: 0,
    gap: 1,
  },
  titleLine: {
    flexDirection: 'row',
    alignItems: 'baseline',
    minWidth: 0,
  },
  refCode: {
    flexShrink: 1,
  },
});
