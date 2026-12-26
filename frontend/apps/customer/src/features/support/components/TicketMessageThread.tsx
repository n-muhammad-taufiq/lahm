import { layout, radii, spacing, typography } from '@lahm/tokens';
import { LahmBanner, LahmButton, LahmText, useLahmTheme } from '@lahm/ui';
import { Image } from 'expo-image';
import { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import {
  formatTicketTimestamp,
  type SupportMessageItem,
} from '../types/issueDetail.types';
import type { SupportTicketStatus } from '../types/support.types';

export type TicketMessageThreadProps = {
  status: SupportTicketStatus;
  messages: SupportMessageItem[];
  messagesError: string | null;
  draftMessage: string;
  replyError: string | null;
  isSendingReply: boolean;
  onChangeDraft: (value: string) => void;
  onSendReply: () => void;
  onRetryMessages: () => void;
};

export function TicketMessageThread({
  status,
  messages,
  messagesError,
  draftMessage,
  replyError,
  isSendingReply,
  onChangeDraft,
  onSendReply,
  onRetryMessages,
}: TicketMessageThreadProps) {
  const { colors } = useLahmTheme();
  const [inputFocused, setInputFocused] = useState(false);
  const [sendPressed, setSendPressed] = useState(false);

  const allowReply = status !== 'closed';
  const bodyStyle = typography.bodySm;

  return (
    <View style={styles.section}>
      <LahmText variant="titleMd" color="onSurface">
        Updates & responses
      </LahmText>

      {messagesError ? (
        <LahmBanner
          tone="error"
          message={messagesError}
          action={
            <LahmButton
              variant="tertiary"
              label="Retry"
              onPress={onRetryMessages}
            />
          }
        />
      ) : null}

      {messages.length === 0 && !messagesError ? (
        <View
          style={[
            styles.emptyCard,
            { backgroundColor: colors.surfaceContainerLow },
          ]}
        >
          <LahmText variant="bodySm" color="onSurfaceVariant">
            No responses yet. Our support team will post updates to this thread.
          </LahmText>
        </View>
      ) : (
        <View style={styles.list}>
          {messages.map((item) => {
            const isCustomer = item.senderType === 'customer';
            const authorLabel = isCustomer
              ? 'You'
              : item.senderName?.trim() ||
                (item.senderType === 'system'
                  ? 'Support Update'
                  : 'Lahm Support');
            const timestampLabel = formatTicketTimestamp(item.createdAt);

            return (
              <View
                key={item.id}
                style={[
                  styles.messageCard,
                  isCustomer
                    ? { backgroundColor: colors.surfaceContainerLow }
                    : {
                        backgroundColor: colors.surface,
                        borderColor: colors.outlineVariant,
                        borderWidth: layout.hairlineWidth,
                      },
                ]}
              >
                <View style={styles.messageHeader}>
                  <LahmText
                    variant="labelSm"
                    color={isCustomer ? 'onSurface' : 'primaryHover'}
                    numberOfLines={1}
                    style={styles.authorLabel}
                  >
                    {authorLabel}
                  </LahmText>
                  {timestampLabel ? (
                    <LahmText
                      variant="bodySm"
                      color="onSurfaceVariant"
                      tabularNums
                    >
                      {timestampLabel}
                    </LahmText>
                  ) : null}
                </View>

                <LahmText
                  variant="bodySm"
                  color={isCustomer ? 'onSurfaceVariant' : 'onSurface'}
                >
                  {item.body}
                </LahmText>

                {item.attachments.length > 0 ? (
                  <View style={styles.attachmentsRow}>
                    {item.attachments.map((attachment, index) =>
                      attachment.url ? (
                        <Image
                          key={attachment.id || `msg-att-${index}`}
                          source={{ uri: attachment.url }}
                          style={[
                            styles.attachmentThumb,
                            { borderColor: colors.outlineVariant },
                          ]}
                          contentFit="cover"
                          accessibilityLabel="Message attachment"
                        />
                      ) : null,
                    )}
                  </View>
                ) : null}
              </View>
            );
          })}
        </View>
      )}

      {allowReply ? (
        <View style={styles.replyContainer}>
          <View style={styles.replyRow}>
            <View
              style={[
                styles.replyInputWrap,
                {
                  backgroundColor: colors.surface,
                  borderColor: replyError
                    ? colors.error
                    : inputFocused
                      ? colors.primary
                      : colors.outlineVariant,
                  borderWidth: inputFocused ? layout.focusRingWidth : layout.hairlineWidth,
                },
              ]}
            >
              <TextInput
                value={draftMessage}
                onChangeText={onChangeDraft}
                onFocus={() => setInputFocused(true)}
                onBlur={() => setInputFocused(false)}
                placeholder="Add a follow-up note or message..."
                placeholderTextColor={colors.onSurfaceVariant}
                accessibilityLabel="Add a follow-up note or message"
                editable={!isSendingReply}
                multiline
                maxLength={2000}
                returnKeyType="default"
                style={[
                  styles.replyInput,
                  {
                    color: colors.onSurface,
                    fontFamily: bodyStyle.fontFamily,
                    fontSize: bodyStyle.fontSize,
                    lineHeight: bodyStyle.lineHeight,
                  },
                ]}
              />
            </View>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Send reply"
              accessibilityState={{ disabled: isSendingReply }}
              disabled={isSendingReply}
              onPress={onSendReply}
              onPressIn={() => setSendPressed(true)}
              onPressOut={() => setSendPressed(false)}
              style={[
                styles.sendButton,
                {
                  backgroundColor: sendPressed
                    ? colors.surfaceContainer
                    : colors.surfaceContainerLow,
                  borderColor: colors.outlineVariant,
                  opacity: isSendingReply ? 0.65 : 1,
                },
              ]}
            >
              {isSendingReply ? (
                <ActivityIndicator size="small" color={colors.primaryHover} />
              ) : (
                <LahmText variant="labelSm" color="primaryHover">
                  Send
                </LahmText>
              )}
            </Pressable>
          </View>

          {replyError ? (
            <LahmText
              accessibilityLiveRegion="polite"
              variant="bodySm"
              color="error"
            >
              {replyError}
            </LahmText>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: 10,
  },
  list: {
    gap: 10,
  },
  emptyCard: {
    borderRadius: radii.md,
    padding: spacing.gutterCard,
  },
  messageCard: {
    borderRadius: radii.md,
    padding: spacing.gutterCard,
    gap: 4,
  },
  messageHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.gutterSm,
  },
  authorLabel: {
    flexShrink: 1,
  },
  attachmentsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.gutterSm,
    paddingTop: spacing.gutterXs,
  },
  attachmentThumb: {
    width: 56,
    height: 56,
    borderRadius: radii.sm,
    borderWidth: layout.hairlineWidth,
  },
  replyContainer: {
    gap: spacing.gutterXs,
    paddingTop: spacing.gutterXs,
  },
  replyRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.gutterSm,
  },
  replyInputWrap: {
    flex: 1,
    minHeight: layout.minTouchTarget,
    borderRadius: radii.sm,
    paddingHorizontal: spacing.gutterCard,
    justifyContent: 'center',
  },
  replyInput: {
    minHeight: 40,
    maxHeight: 112,
    paddingVertical: 10,
    textAlignVertical: 'center',
  },
  sendButton: {
    minHeight: layout.minTouchTarget,
    paddingHorizontal: 14,
    borderRadius: radii.sm,
    borderWidth: layout.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
