import { Ionicons } from '@expo/vector-icons';
import { layout, radii, spacing } from '@lahm/tokens';
import { LahmText, useLahmTheme } from '@lahm/ui';
import { useState } from 'react';
import { Alert, Linking, Pressable, StyleSheet, View } from 'react-native';
import {
  resolveSupportContact,
  type SupportContactInfo,
} from '../types/issueDetail.types';
import { formatTicketReference } from '../types/support.types';

export type SupportContactCardProps = {
  ticketNumber: string;
  supportContact: SupportContactInfo | null;
};

export function SupportContactCard({
  ticketNumber,
  supportContact,
}: SupportContactCardProps) {
  const { colors } = useLahmTheme();
  const [phonePressed, setPhonePressed] = useState(false);
  const [emailPressed, setEmailPressed] = useState(false);

  const resolved = resolveSupportContact(supportContact);
  const formattedRef = formatTicketReference(ticketNumber);
  const hasPhone = Boolean(resolved.phone);
  const hasEmail = Boolean(resolved.email);

  const handleCallSupport = async () => {
    if (!resolved.phone) {
      return;
    }
    const url = `tel:${resolved.phone.replace(/\s+/g, '')}`;
    try {
      const supported = await Linking.canOpenURL(url);
      if (!supported) {
        Alert.alert(
          'Unable to place call',
          `Dial ${resolved.phone} and quote reference ${formattedRef}.`,
        );
        return;
      }
      await Linking.openURL(url);
    } catch {
      Alert.alert(
        'Unable to open dialer',
        `Dial ${resolved.phone} and quote reference ${formattedRef}.`,
      );
    }
  };

  const handleEmailSupport = async () => {
    if (!resolved.email) {
      return;
    }
    const subject = encodeURIComponent(`Support inquiry ${formattedRef}`);
    const url = `mailto:${resolved.email}?subject=${subject}`;
    try {
      const supported = await Linking.canOpenURL(url);
      if (!supported) {
        Alert.alert(
          'Unable to open email app',
          `Send an email to ${resolved.email} with reference ${formattedRef}.`,
        );
        return;
      }
      await Linking.openURL(url);
    } catch {
      Alert.alert(
        'Unable to open email app',
        `Send an email to ${resolved.email} with reference ${formattedRef}.`,
      );
    }
  };

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: colors.surfaceContainerLow },
      ]}
    >
      <LahmText variant="titleMd" color="onSurface">
        Need clarification?
      </LahmText>

      <LahmText variant="bodySm" color="onSurfaceVariant">
        Contact Lahm Support by phone or email with your reference{' '}
        <LahmText variant="monoMd" color="onSurface" tabularNums>
          {formattedRef}
        </LahmText>
        .
      </LahmText>

      {hasPhone || hasEmail ? (
        <View style={styles.actionsRow}>
          {hasPhone ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Call support ${resolved.phone ?? ''}`.trim()}
              onPress={() => {
                void handleCallSupport();
              }}
              onPressIn={() => setPhonePressed(true)}
              onPressOut={() => setPhonePressed(false)}
              style={[
                styles.actionBtn,
                {
                  backgroundColor: phonePressed
                    ? colors.surfaceContainer
                    : colors.surface,
                  borderColor: colors.outlineVariant,
                },
              ]}
            >
              <Ionicons
                name="call-outline"
                size={18}
                color={colors.primaryHover}
              />
              <LahmText variant="labelSm" color="primaryHover">
                Call support
              </LahmText>
            </Pressable>
          ) : null}

          {hasEmail ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Email support ${resolved.email ?? ''}`.trim()}
              onPress={() => {
                void handleEmailSupport();
              }}
              onPressIn={() => setEmailPressed(true)}
              onPressOut={() => setEmailPressed(false)}
              style={[
                styles.actionBtn,
                {
                  backgroundColor: emailPressed
                    ? colors.surfaceContainer
                    : colors.surface,
                  borderColor: colors.outlineVariant,
                },
              ]}
            >
              <Ionicons
                name="mail-outline"
                size={18}
                color={colors.primaryHover}
              />
              <LahmText variant="labelSm" color="primaryHover">
                Email support
              </LahmText>
            </Pressable>
          ) : null}
        </View>
      ) : (
        <View
          style={[
            styles.unavailableNotice,
            {
              backgroundColor: colors.surface,
              borderColor: colors.outlineVariant,
            },
          ]}
        >
          <LahmText variant="bodySm" color="onSurfaceVariant">
            Direct phone and email channels are not configured for this build. Reply above to contact Lahm Support on your ticket.
          </LahmText>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radii.md,
    padding: 14,
    gap: spacing.gutterSm,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: spacing.gutterSm,
    paddingTop: spacing.gutterXs,
  },
  actionBtn: {
    flex: 1,
    minHeight: layout.minTouchTarget,
    borderRadius: radii.sm,
    borderWidth: layout.hairlineWidth,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: spacing.gutterCard,
  },
  unavailableNotice: {
    borderRadius: radii.sm,
    borderWidth: layout.hairlineWidth,
    padding: 10,
  },
});
