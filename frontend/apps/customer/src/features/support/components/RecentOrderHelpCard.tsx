import { Ionicons } from '@expo/vector-icons';
import { layout, radii, spacing } from '@lahm/tokens';
import { LahmText, useLahmTheme } from '@lahm/ui';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { formatInrPrice } from '../../home/types/home.types';
import {
  formatOrderCategory,
  formatOrderItemCount,
  formatOrderReference,
  isDeliveredOrderStatus,
  mapOrderStatusDisplay,
  type SupportContextualOrder,
} from '../types/support.types';

export type RecentOrderHelpCardProps = {
  order: SupportContextualOrder;
  onViewOrderPress: (orderId: string) => void;
  onReportOrderIssuePress: (order: SupportContextualOrder) => void;
  onGeneralSupportPress: (order: SupportContextualOrder) => void;
};

export function RecentOrderHelpCard({
  order,
  onViewOrderPress,
  onReportOrderIssuePress,
  onGeneralSupportPress,
}: RecentOrderHelpCardProps) {
  const { colors } = useLahmTheme();
  const [viewPressed, setViewPressed] = useState(false);
  const [reportPressed, setReportPressed] = useState(false);
  const [supportPressed, setSupportPressed] = useState(false);

  const orderRef = formatOrderReference(order.orderNumber);
  const categoryLabel = formatOrderCategory(order.category);
  const itemCountLabel = formatOrderItemCount(order.itemCount);
  const totalFormatted = formatInrPrice(order.grandTotal);
  const statusDisplay = mapOrderStatusDisplay(order.status, order.cancelledBy);
  const isDelivered = isDeliveredOrderStatus(order.status);

  return (
    <View style={styles.section}>
      <LahmText variant="titleMd" color="onSurface" accessibilityRole="header">
        Help with your recent order
      </LahmText>

      <View
        style={[
          styles.card,
          { backgroundColor: colors.surfaceContainerLow },
        ]}
      >
        <View style={styles.topRow}>
          <View style={styles.orderInfo}>
            <View style={styles.refLine}>
              <LahmText variant="monoMd" color="onSurface" tabularNums>
                {orderRef}
              </LahmText>
              <LahmText variant="bodySm" color="onSurfaceVariant">
                {`• ${categoryLabel}`}
              </LahmText>
            </View>
            <LahmText variant="titleMd" color="onSurface" numberOfLines={1}>
              {order.outletName}
            </LahmText>
            <LahmText
              variant="bodySm"
              color="onSurfaceVariant"
              tabularNums
              numberOfLines={1}
            >
              {`${itemCountLabel} • ${totalFormatted} • ${statusDisplay.label}`}
            </LahmText>
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`View order ${orderRef}`}
            hitSlop={6}
            onPress={() => onViewOrderPress(order.id)}
            onPressIn={() => setViewPressed(true)}
            onPressOut={() => setViewPressed(false)}
            style={[
              styles.viewOrderLink,
              {
                backgroundColor: viewPressed
                  ? colors.surfaceContainer
                  : 'transparent',
              },
            ]}
          >
            <LahmText variant="labelSm" color="primaryHover">
              View order
            </LahmText>
          </Pressable>
        </View>

        <View
          style={[
            styles.actionsSection,
            {
              borderTopColor: colors.outlineVariant,
              borderTopWidth: layout.hairlineWidth,
            },
          ]}
        >
          {isDelivered ? (
            <View style={styles.twoColRow}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Report order issue"
                hitSlop={4}
                onPress={() => onReportOrderIssuePress(order)}
                onPressIn={() => setReportPressed(true)}
                onPressOut={() => setReportPressed(false)}
                style={[
                  styles.actionButton,
                  {
                    backgroundColor: reportPressed
                      ? colors.surfaceContainer
                      : colors.surface,
                    borderColor: colors.outlineVariant,
                    borderWidth: layout.hairlineWidth,
                  },
                ]}
              >
                <Ionicons
                  name="warning-outline"
                  size={18}
                  color={colors.primaryHover}
                />
                <LahmText variant="labelSm" color="primaryHover" numberOfLines={1}>
                  Report order issue
                </LahmText>
              </Pressable>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Open general support for this order"
                hitSlop={4}
                onPress={() => onGeneralSupportPress(order)}
                onPressIn={() => setSupportPressed(true)}
                onPressOut={() => setSupportPressed(false)}
                style={[
                  styles.actionButton,
                  {
                    backgroundColor: supportPressed
                      ? colors.surfaceContainer
                      : colors.surface,
                    borderColor: colors.outlineVariant,
                    borderWidth: layout.hairlineWidth,
                  },
                ]}
              >
                <Ionicons
                  name="help-circle-outline"
                  size={18}
                  color={colors.onSurface}
                />
                <LahmText variant="labelSm" color="onSurface" numberOfLines={1}>
                  General support
                </LahmText>
              </Pressable>
            </View>
          ) : (
            <View style={styles.nonDeliveredActions}>
              <LahmText variant="bodySm" color="onSurfaceVariant">
                Order issue &amp; return reporting becomes available after delivery completion.
              </LahmText>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Open general support for this order"
                hitSlop={4}
                onPress={() => onGeneralSupportPress(order)}
                onPressIn={() => setSupportPressed(true)}
                onPressOut={() => setSupportPressed(false)}
                style={[
                  styles.actionButtonFull,
                  {
                    backgroundColor: supportPressed
                      ? colors.surfaceContainer
                      : colors.surface,
                    borderColor: colors.outlineVariant,
                    borderWidth: layout.hairlineWidth,
                  },
                ]}
              >
                <Ionicons
                  name="help-circle-outline"
                  size={18}
                  color={colors.onSurface}
                />
                <LahmText variant="labelSm" color="onSurface">
                  General support
                </LahmText>
              </Pressable>
            </View>
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: spacing.gutterSm,
  },
  card: {
    borderRadius: radii.md,
    padding: 14,
    gap: 12,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.gutterSm,
  },
  orderInfo: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  refLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.gutterSm,
  },
  viewOrderLink: {
    minHeight: 32,
    paddingHorizontal: 8,
    borderRadius: radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  actionsSection: {
    paddingTop: 10,
  },
  twoColRow: {
    flexDirection: 'row',
    gap: spacing.gutterSm,
  },
  nonDeliveredActions: {
    gap: spacing.gutterSm,
  },
  actionButton: {
    flex: 1,
    minHeight: 40,
    borderRadius: radii.default,
    paddingHorizontal: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  actionButtonFull: {
    width: '100%',
    minHeight: 40,
    borderRadius: radii.default,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
});
