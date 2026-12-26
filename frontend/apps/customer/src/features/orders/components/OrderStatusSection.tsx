import { Ionicons } from '@expo/vector-icons';
import { radii, spacing } from '@lahm/tokens';
import { LahmStatusPill, LahmText, useLahmTheme } from '@lahm/ui';
import { StyleSheet, View } from 'react-native';
import {
  formatDetailDateTime,
  formatOrderStageSummary,
  isCancelledOrderStatus,
  isDeliveredOrderStatus,
  mapOrderStatusDisplay,
  type CustomerOrderDetail,
} from '../types/orderDetail.types';

export type OrderStatusSectionProps = {
  order: CustomerOrderDetail;
};

/**
 * Isolated per SRS CUS-F08 Entry 028 (Option A default): displays the authoritative
 * current order status, exact delivery completion timestamp when Delivered, or
 * cancellation reason without rendering a historical status-change timeline.
 */
export function OrderStatusSection({ order }: OrderStatusSectionProps) {
  const { colors, isDark } = useLahmTheme();

  const statusDisplay = mapOrderStatusDisplay(order.status, order.cancelledBy);
  const stageSummary = formatOrderStageSummary(order.status, order.cancelledBy);
  const delivered = isDeliveredOrderStatus(order.status);
  const cancelled = isCancelledOrderStatus(order.status, order.cancelledBy);

  return (
    <View style={styles.section}>
      <View style={styles.headerRow}>
        <LahmText variant="titleMd" color="onSurface" accessibilityRole="header">
          Order status
        </LahmText>
        <LahmText
          variant="bodySm"
          color={isDark ? 'primary' : 'primaryHover'}
          numberOfLines={1}
        >
          {stageSummary}
        </LahmText>
      </View>

      <View
        style={[
          styles.card,
          { backgroundColor: colors.surfaceContainerLow },
        ]}
      >
        <View style={styles.statusRow}>
          <LahmStatusPill label={statusDisplay.label} tone={statusDisplay.tone} />
          <LahmText
            variant="bodySm"
            color="onSurfaceVariant"
            numberOfLines={2}
            style={styles.statusText}
          >
            {stageSummary}
          </LahmText>
        </View>

        {delivered && order.deliveredAt ? (
          <View style={styles.metaRow}>
            <Ionicons
              name="checkmark-circle-outline"
              size={16}
              color={colors.success}
            />
            <LahmText variant="bodySm" color="onSurfaceVariant">
              {`Delivered on ${formatDetailDateTime(order.deliveredAt)}`}
            </LahmText>
          </View>
        ) : null}

        {cancelled ? (
          <View style={styles.metaColumn}>
            {order.cancelledAt ? (
              <LahmText variant="bodySm" color="onSurfaceVariant">
                {`Updated on ${formatDetailDateTime(order.cancelledAt)}`}
              </LahmText>
            ) : null}
            {order.cancellationReason ? (
              <LahmText variant="bodySm" color="onSurface">
                {`Reason: ${order.cancellationReason}`}
              </LahmText>
            ) : null}
          </View>
        ) : null}

        {order.isDelayed && order.delayMessage ? (
          <View
            style={[
              styles.delayRow,
              { backgroundColor: colors.surfaceContainer },
            ]}
          >
            <Ionicons name="time-outline" size={16} color={colors.warning} />
            <LahmText
              variant="bodySm"
              color="onSurface"
              style={styles.delayText}
            >
              {order.delayMessage}
            </LahmText>
          </View>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: 10,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.gutterSm,
  },
  card: {
    borderRadius: radii.md,
    padding: 14,
    gap: 10,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  statusText: {
    flex: 1,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  metaColumn: {
    gap: 4,
  },
  delayRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    padding: 10,
    borderRadius: radii.default,
  },
  delayText: {
    flex: 1,
  },
});
