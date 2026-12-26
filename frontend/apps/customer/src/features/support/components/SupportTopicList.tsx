import { Ionicons } from '@expo/vector-icons';
import { layout, radii, spacing } from '@lahm/tokens';
import { LahmText, useLahmTheme } from '@lahm/ui';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import {
  SUPPORT_TOPICS,
  type SupportTicketCategory,
  type SupportTopicItem,
} from '../types/support.types';

export type SupportTopicListProps = {
  onSelectTopic: (category: SupportTicketCategory) => void;
};

type SupportTopicRowProps = {
  topic: SupportTopicItem;
  isLast: boolean;
  onPress: () => void;
};

function SupportTopicRow({ topic, isLast, onPress }: SupportTopicRowProps) {
  const { colors } = useLahmTheme();
  const [pressed, setPressed] = useState(false);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${topic.title}. ${topic.description}`}
      onPress={onPress}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      style={[
        styles.topicRow,
        {
          backgroundColor: pressed ? colors.surfaceContainerLow : colors.surface,
          borderBottomColor: colors.outlineVariant,
          borderBottomWidth: isLast ? 0 : layout.hairlineWidth,
        },
      ]}
    >
      <View style={styles.topicLeft}>
        <Ionicons
          name={topic.iconName}
          size={20}
          color={colors.primaryHover}
          style={styles.topicIcon}
        />
        <View style={styles.topicCopy}>
          <LahmText variant="labelLg" color="onSurface">
            {topic.title}
          </LahmText>
          <LahmText variant="bodySm" color="onSurfaceVariant">
            {topic.description}
          </LahmText>
        </View>
      </View>

      <Ionicons
        name="chevron-forward"
        size={20}
        color={colors.onSurfaceVariant}
      />
    </Pressable>
  );
}

export function SupportTopicList({ onSelectTopic }: SupportTopicListProps) {
  const { colors } = useLahmTheme();

  return (
    <View style={styles.section}>
      <LahmText variant="titleMd" color="onSurface" accessibilityRole="header">
        Start a request by topic
      </LahmText>

      <View
        style={[
          styles.listBox,
          {
            borderTopColor: colors.outlineVariant,
            borderBottomColor: colors.outlineVariant,
            borderTopWidth: layout.hairlineWidth,
            borderBottomWidth: layout.hairlineWidth,
          },
        ]}
      >
        {SUPPORT_TOPICS.map((topic, index) => (
          <SupportTopicRow
            key={topic.key}
            topic={topic}
            isLast={index === SUPPORT_TOPICS.length - 1}
            onPress={() => onSelectTopic(topic.category)}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: spacing.gutterSm,
  },
  listBox: {
    flexDirection: 'column',
  },
  topicRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 4,
    minHeight: 48,
    borderRadius: radii.none,
  },
  topicLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
    minWidth: 0,
  },
  topicIcon: {
    flexShrink: 0,
  },
  topicCopy: {
    flex: 1,
    minWidth: 0,
    gap: 1,
  },
});
