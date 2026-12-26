import { Ionicons } from '@expo/vector-icons';
import { layout, radii, spacing } from '@lahm/tokens';
import { LahmText, useLahmTheme } from '@lahm/ui';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

export type AuthHeaderProps = {
  backAccessibilityLabel: string;
  onBackPress: () => void;
};

export function AuthHeader({
  backAccessibilityLabel,
  onBackPress,
}: AuthHeaderProps) {
  const { colors, isDark } = useLahmTheme();
  const [backPressed, setBackPressed] = useState(false);

  return (
    <View style={styles.header}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={backAccessibilityLabel}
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
        <Ionicons name="arrow-back" size={20} color={colors.onSurface} />
      </Pressable>

      <LahmText
        variant="brandWordmark"
        color={isDark ? 'primary' : 'primaryHover'}
      >
        Lahm
      </LahmText>

      <View style={styles.spacer} accessible={false} />
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.gutterSm,
    paddingHorizontal: spacing.pageMargin,
    paddingTop: 12,
    paddingBottom: spacing.gutterSm,
  },
  backButton: {
    width: layout.minTouchTarget,
    height: layout.minTouchTarget,
    borderRadius: radii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  spacer: {
    width: layout.minTouchTarget,
    height: layout.minTouchTarget,
  },
});
