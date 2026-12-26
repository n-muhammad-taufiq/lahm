import { Ionicons } from '@expo/vector-icons';
import { layout, radii, spacing } from '@lahm/tokens';
import { LahmText, useLahmTheme } from '@lahm/ui';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

export type SupportHeaderProps = {
  onBackPress: () => void;
  onNewIssuePress: () => void;
};

export function SupportHeader({
  onBackPress,
  onNewIssuePress,
}: SupportHeaderProps) {
  const { colors } = useLahmTheme();
  const [backPressed, setBackPressed] = useState(false);
  const [newPressed, setNewPressed] = useState(false);

  return (
    <View
      style={[
        styles.header,
        {
          backgroundColor: colors.surface,
          borderBottomColor: colors.outlineVariant,
          borderBottomWidth: layout.hairlineWidth,
        },
      ]}
    >
      <View style={styles.row}>
        <View style={styles.leftGroup}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Back"
            hitSlop={4}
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
            <Ionicons name="arrow-back" size={22} color={colors.onSurface} />
          </Pressable>

          <View style={styles.titleBlock}>
            <LahmText
              variant="headlineSm"
              color="onSurface"
              accessibilityRole="header"
              numberOfLines={1}
            >
              Support &amp; Help
            </LahmText>
            <LahmText
              variant="bodySm"
              color="onSurfaceVariant"
              numberOfLines={1}
            >
              Order issues, returns &amp; tickets
            </LahmText>
          </View>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Create new support issue"
          hitSlop={4}
          onPress={onNewIssuePress}
          onPressIn={() => setNewPressed(true)}
          onPressOut={() => setNewPressed(false)}
          style={[
            styles.newIssueBtn,
            {
              backgroundColor: newPressed
                ? colors.primaryHover
                : colors.primary,
            },
          ]}
        >
          <Ionicons name="add" size={18} color={colors.onPrimary} />
          <LahmText variant="labelSm" color="onPrimary">
            New issue
          </LahmText>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: spacing.pageMargin,
    paddingVertical: 10,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.gutterSm,
  },
  leftGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.gutterSm,
    flex: 1,
    minWidth: 0,
  },
  backButton: {
    width: layout.minTouchTarget,
    height: layout.minTouchTarget,
    borderRadius: radii.full,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  titleBlock: {
    flex: 1,
    minWidth: 0,
    gap: 1,
  },
  newIssueBtn: {
    minHeight: 40,
    paddingHorizontal: 12,
    borderRadius: radii.default,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.gutterXs,
    flexShrink: 0,
  },
});
