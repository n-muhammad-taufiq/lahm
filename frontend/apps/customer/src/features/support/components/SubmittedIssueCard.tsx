import { Ionicons } from '@expo/vector-icons';
import { layout, radii, spacing } from '@lahm/tokens';
import { LahmText, useLahmTheme } from '@lahm/ui';
import { Image } from 'expo-image';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import {
  formatSubmittedEvidenceTimestamp,
  type SupportAttachment,
} from '../types/issueDetail.types';

export type SubmittedIssueCardProps = {
  orderId: string | null;
  outletName: string | null;
  affectedItemSummary: string | null;
  subject: string;
  description: string;
  createdAt: string;
  attachments: SupportAttachment[];
  onViewOrder?: (orderId: string) => void;
};

export function SubmittedIssueCard({
  orderId,
  outletName,
  affectedItemSummary,
  subject,
  description,
  createdAt,
  attachments,
  onViewOrder,
}: SubmittedIssueCardProps) {
  const { colors } = useLahmTheme();
  const [viewOrderPressed, setViewOrderPressed] = useState(false);

  const showContextHeader = Boolean(outletName || orderId || affectedItemSummary);
  const secondaryContext = affectedItemSummary ?? (subject || null);
  const showBodySeparately =
    description.trim().length > 0 && description.trim() !== subject.trim();

  return (
    <View style={styles.section}>
      <LahmText variant="titleMd" color="onSurface">
        Submitted details
      </LahmText>

      <View
        style={[
          styles.card,
          { backgroundColor: colors.surfaceContainerLow },
        ]}
      >
        {showContextHeader ? (
          <View
            style={[
              styles.cardTopRow,
              { borderBottomColor: colors.outlineVariant },
            ]}
          >
            <View style={styles.contextCopy}>
              {outletName ? (
                <LahmText variant="labelSm" color="onSurface" numberOfLines={1}>
                  {outletName}
                </LahmText>
              ) : null}
              {secondaryContext ? (
                <LahmText
                  variant="bodySm"
                  color="onSurfaceVariant"
                  numberOfLines={2}
                >
                  {secondaryContext}
                </LahmText>
              ) : null}
            </View>

            {orderId && onViewOrder ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="View order"
                hitSlop={8}
                onPress={() => onViewOrder(orderId)}
                onPressIn={() => setViewOrderPressed(true)}
                onPressOut={() => setViewOrderPressed(false)}
                style={[
                  styles.viewOrderBtn,
                  viewOrderPressed ? styles.viewOrderPressed : null,
                ]}
              >
                <LahmText variant="labelSm" color="primaryHover">
                  View order
                </LahmText>
              </Pressable>
            ) : null}
          </View>
        ) : subject ? (
          <LahmText variant="labelSm" color="onSurface">
            {subject}
          </LahmText>
        ) : null}

        <LahmText variant="bodyMd" color="onSurface">
          {showBodySeparately ? description : description || subject}
        </LahmText>

        {attachments.length > 0 ? (
          <View style={styles.attachmentsList}>
            {attachments.map((attachment, index) => (
              <View key={attachment.id || `att-${index}`} style={styles.attachmentRow}>
                <View
                  style={[
                    styles.thumbFrame,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.outlineVariant,
                    },
                  ]}
                >
                  {attachment.url ? (
                    <Image
                      source={{ uri: attachment.url }}
                      style={styles.thumbImage}
                      contentFit="cover"
                      accessibilityLabel="Submitted photo evidence"
                    />
                  ) : (
                    <Ionicons
                      name="image-outline"
                      size={22}
                      color={colors.onSurfaceVariant}
                    />
                  )}
                </View>

                <View style={styles.attachmentCopy}>
                  <LahmText variant="labelSm" color="onSurface" numberOfLines={1}>
                    {attachment.fileName || 'Photo evidence attached'}
                  </LahmText>
                  <LahmText
                    variant="bodySm"
                    color="onSurfaceVariant"
                    tabularNums
                  >
                    {formatSubmittedEvidenceTimestamp(
                      attachment.createdAt ?? createdAt,
                    )}
                  </LahmText>
                </View>
              </View>
            ))}
          </View>
        ) : null}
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
    gap: spacing.gutterCard,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.gutterSm,
    paddingBottom: spacing.gutterSm,
    borderBottomWidth: layout.hairlineWidth,
  },
  contextCopy: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  viewOrderBtn: {
    minHeight: layout.minTouchTarget,
    justifyContent: 'center',
    paddingLeft: spacing.gutterSm,
  },
  viewOrderPressed: {
    opacity: 0.72,
  },
  attachmentsList: {
    gap: spacing.gutterSm,
  },
  attachmentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  thumbFrame: {
    width: 64,
    height: 64,
    borderRadius: radii.sm,
    borderWidth: layout.hairlineWidth,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  thumbImage: {
    width: '100%',
    height: '100%',
  },
  attachmentCopy: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
});
