import { Ionicons } from '@expo/vector-icons';
import { layout, radii, spacing } from '@lahm/tokens';
import { LahmText, useLahmTheme } from '@lahm/ui';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import {
  formatAddressSnapshotLines,
  isOngoingOrderStatus,
  isPostPickupPreDeliveryStatus,
  type CustomerOrderDetail,
} from '../types/orderDetail.types';

export type DeliveryInfoSectionProps = {
  order: CustomerOrderDetail;
  onTrackPress: () => void;
};

export function DeliveryInfoSection({
  order,
  onTrackPress,
}: DeliveryInfoSectionProps) {
  const { colors } = useLahmTheme();
  const [trackPressed, setTrackPressed] = useState(false);

  const addressTitle = order.deliveryAddress.label ?? 'Delivery address';
  const addressLines = formatAddressSnapshotLines(order.deliveryAddress);
  const showDeliveryOtp =
    typeof order.deliveryOtp === 'string' &&
    order.deliveryOtp.trim().length > 0 &&
    isPostPickupPreDeliveryStatus(order.status);
  const ongoing = isOngoingOrderStatus(order.status, order.cancelledBy);

  return (
    <View style={styles.section}>
      <LahmText variant="titleMd" color="onSurface" accessibilityRole="header">
        Delivery information
      </LahmText>

      <View
        style={[
          styles.card,
          { backgroundColor: colors.surfaceContainerLow },
        ]}
      >
        <View style={styles.addressRow}>
          <Ionicons
            name="location-sharp"
            size={20}
            color={colors.primary}
            style={styles.pinIcon}
          />
          <View style={styles.addressCopy}>
            <LahmText variant="labelSm" color="onSurface">
              {addressTitle}
            </LahmText>
            <LahmText variant="bodySm" color="onSurfaceVariant">
              {addressLines}
            </LahmText>
          </View>
        </View>

        {showDeliveryOtp ? (
          <View
            accessibilityLiveRegion="polite"
            style={[
              styles.otpBlock,
              {
                borderTopColor: colors.outlineVariant,
                borderTopWidth: layout.hairlineWidth,
                backgroundColor: colors.surface,
              },
            ]}
          >
            <View style={styles.otpHeader}>
              <View style={styles.otpLabelWrap}>
                <Ionicons
                  name="shield-checkmark-outline"
                  size={16}
                  color={colors.primary}
                />
                <LahmText variant="labelSm" color="onSurface">
                  Delivery verification OTP
                </LahmText>
              </View>
              <LahmText variant="monoMd" color="primary" tabularNums>
                {order.deliveryOtp}
              </LahmText>
            </View>
            <LahmText variant="bodySm" color="onSurfaceVariant">
              Share this code with your delivery partner upon arrival.
            </LahmText>
          </View>
        ) : null}

        {order.assignedPartner ? (
          <View
            style={[
              styles.partnerRow,
              {
                borderTopColor: colors.outlineVariant,
                borderTopWidth: layout.hairlineWidth,
              },
            ]}
          >
            <View style={styles.partnerLeft}>
              <View
                style={[
                  styles.partnerIconCircle,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.outlineVariant,
                    borderWidth: layout.hairlineWidth,
                  },
                ]}
              >
                <Ionicons
                  name="bicycle-outline"
                  size={18}
                  color={colors.primary}
                />
              </View>

              <View style={styles.partnerCopy}>
                <LahmText variant="labelSm" color="onSurface">
                  Assigned delivery partner
                </LahmText>
                <LahmText
                  variant="bodySm"
                  color="onSurfaceVariant"
                  numberOfLines={1}
                >
                  {order.assignedPartner.verified
                    ? `${order.assignedPartner.name} • Verified partner`
                    : order.assignedPartner.name}
                </LahmText>
              </View>
            </View>

            {order.eligibleActions.canTrack ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Track live delivery"
                hitSlop={4}
                onPress={onTrackPress}
                onPressIn={() => setTrackPressed(true)}
                onPressOut={() => setTrackPressed(false)}
                style={[
                  styles.trackButton,
                  {
                    backgroundColor: trackPressed
                      ? colors.primaryHover
                      : colors.primary,
                  },
                ]}
              >
                <Ionicons
                  name="locate-outline"
                  size={16}
                  color={colors.onPrimary}
                />
                <LahmText variant="labelSm" color="onPrimary">
                  Track
                </LahmText>
              </Pressable>
            ) : null}
          </View>
        ) : ongoing ? (
          <View
            style={[
              styles.pendingNote,
              {
                borderTopColor: colors.outlineVariant,
                borderTopWidth: layout.hairlineWidth,
              },
            ]}
          >
            <LahmText variant="bodySm" color="onSurfaceVariant">
              A delivery partner will be assigned once the outlet prepares your order.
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
  card: {
    borderRadius: radii.md,
    padding: 14,
    gap: 12,
  },
  addressRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  pinIcon: {
    marginTop: 2,
  },
  addressCopy: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  otpBlock: {
    borderRadius: radii.default,
    padding: 12,
    gap: 4,
  },
  otpHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.gutterSm,
  },
  otpLabelWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  partnerRow: {
    paddingTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  partnerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    minWidth: 0,
  },
  partnerIconCircle: {
    width: 36,
    height: 36,
    borderRadius: radii.full,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  partnerCopy: {
    flex: 1,
    minWidth: 0,
    gap: 1,
  },
  trackButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    minHeight: 36,
    paddingHorizontal: 12,
    borderRadius: radii.default,
    flexShrink: 0,
  },
  pendingNote: {
    paddingTop: 10,
  },
});
