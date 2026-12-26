import { Ionicons } from '@expo/vector-icons';
import { layout, radii } from '@lahm/tokens';
import { LahmStatusPill, LahmText, useLahmTheme } from '@lahm/ui';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import {
  formatOrderReference,
  formatSupportRelativeTime,
  formatTicketCategoryLabel,
  formatTicketReference,
  mapTicketStatusDisplay,
  type SupportTicketSummary,
} from '../types/support.types';

export type SupportTicketCardProps = {
  ticket: SupportTicketSummary;
  onPress: (ticket: SupportTicketSummary) => void;
};

export function SupportTicketCard({
  ticket,
  onPress,
}: SupportTicketCardProps) {
  const { colors } = useLahmTheme();
  const [pressed, setPressed] = useState(false);

  const ticketRef = formatTicketReference(ticket.ticketNumber);
  const statusDisplay = mapTicketStatusDisplay(ticket.status);
  const categoryLabel = formatTicketCategoryLabel(ticket.category);

  const metaParts: string[] = [];
  if (ticket.orderNumber) {
    metaParts.push(`Order ${formatOrderReference(ticket.orderNumber)}`);
  } else {
    metaParts.push(categoryLabel);
  }
  if (ticket.outletName) {
    metaParts.push(ticket.outletName);
  }
  if (ticket.summaryLine) {
    metaParts.push(ticket.summaryLine);
  } else if (statusDisplay.isClosedVisual) {
    metaParts.push('Confirmed closed');
  } else {
    metaParts.push(formatSupportRelativeTime(ticket.updatedAt));
  }
  const metaLine = metaParts.join(' • ');

  const cardBackground = statusDisplay.isClosedVisual
    ? pressed
      ? colors.surfaceContainerLow
      : colors.surface
    : pressed
      ? colors.surfaceContainer
      : colors.surfaceContainerLow;

  const showOutline =
    statusDisplay.requiresConfirmation || statusDisplay.isClosedVisual;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Ticket ${ticketRef}, ${statusDisplay.label}${
        statusDisplay.requiresConfirmation ? ', Confirmation required to close' : ''
      }, ${ticket.subject}, ${metaLine}`}
      accessibilityHint="Opens support request details"
      onPress={() => onPress(ticket)}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      style={[
        styles.card,
        {
          backgroundColor: cardBackground,
          borderColor: colors.outlineVariant,
          borderWidth: showOutline ? layout.hairlineWidth : 0,
        },
      ]}
    >
      <View style={styles.topRow}>
        <LahmText
          variant="monoMd"
          color={statusDisplay.isClosedVisual ? 'onSurfaceVariant' : 'onSurface'}
          tabularNums
        >
          {ticketRef}
        </LahmText>
        <LahmStatusPill
          label={statusDisplay.label}
          tone={statusDisplay.tone}
          style={styles.pill}
        />
      </View>

      <View style={styles.copyBlock}>
        <LahmText variant="titleMd" color="onSurface">
          {ticket.subject}
        </LahmText>
        <LahmText variant="bodySm" color="onSurfaceVariant">
          {metaLine}
        </LahmText>
      </View>

      {statusDisplay.requiresConfirmation ? (
        <View
          style={[
            styles.confirmFooter,
            {
              borderTopColor: colors.outlineVariant,
              borderTopWidth: layout.hairlineWidth,
            },
          ]}
        >
          <LahmText variant="labelSm" color="primaryHover">
            Confirmation required to close
          </LahmText>
          <Ionicons
            name="chevron-forward"
            size={18}
            color={colors.primaryHover}
          />
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radii.md,
    padding: 14,
    gap: 8,
    minHeight: 48,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  pill: {
    paddingVertical: 2,
    paddingHorizontal: 10,
  },
  copyBlock: {
    gap: 2,
  },
  confirmFooter: {
    paddingTop: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
});
