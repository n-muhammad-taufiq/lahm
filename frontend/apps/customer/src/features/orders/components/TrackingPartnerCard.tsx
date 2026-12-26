import { Ionicons } from '@expo/vector-icons';
import { layout, radii, spacing } from '@lahm/tokens';
import { LahmText, useLahmTheme } from '@lahm/ui';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import type { TrackingPartnerInfo } from '../types/tracking.types';

export type TrackingPartnerCardProps = {
  partner: TrackingPartnerInfo;
  allowContact: boolean;
  onCallPress: () => void;
};

export function TrackingPartnerCard({
  partner,
  allowContact,
  onCallPress,
}: TrackingPartnerCardProps) {
  const { colors } = useLahmTheme();
  const [callPressed, setCallPressed] = useState(false);

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: colors.surfaceContainerLow },
      ]}
    >
      <View style={styles.leftGroup}>
        <View
          style={[
            styles.avatar,
            {
              backgroundColor: colors.surface,
              borderColor: colors.outlineVariant,
              borderWidth: layout.hairlineWidth,
            },
          ]}
        >
          <LahmText variant="titleMd" color="primaryHover">
            {partner.initials}
          </LahmText>
        </View>

        <View style={styles.partnerCopy}>
          <LahmText
            variant="titleMd"
            color="onSurface"
            accessibilityRole="header"
            numberOfLines={1}
          >
            {partner.displayName}
          </LahmText>
          <LahmText variant="bodySm" color="onSurfaceVariant" numberOfLines={1}>
            Verified delivery partner
          </LahmText>
        </View>
      </View>

      {allowContact ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Call ${partner.displayName}`}
          hitSlop={4}
          onPress={onCallPress}
          onPressIn={() => setCallPressed(true)}
          onPressOut={() => setCallPressed(false)}
          style={[
            styles.callButton,
            {
              backgroundColor: callPressed
                ? colors.surfaceContainer
                : colors.surface,
              borderColor: colors.outlineVariant,
              borderWidth: layout.hairlineWidth,
            },
          ]}
        >
          <Ionicons
            name="call-outline"
            size={18}
            color={colors.primaryHover}
          />
          <LahmText variant="labelSm" color="primaryHover">
            Call
          </LahmText>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radii.md,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  leftGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
    minWidth: 0,
  },
  avatar: {
    width: 44,
    height: 44,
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
  callButton: {
    minHeight: 40,
    paddingHorizontal: 12,
    borderRadius: radii.default,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.gutterXs + 2,
    flexShrink: 0,
  },
});
