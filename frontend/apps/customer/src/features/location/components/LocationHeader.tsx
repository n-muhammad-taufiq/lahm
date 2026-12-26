import { Ionicons } from '@expo/vector-icons';
import { layout, radii, spacing } from '@lahm/tokens';
import { LahmText, useLahmTheme } from '@lahm/ui';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

export type LocationHeaderProps = {
  onBack: () => void;
};

export function LocationHeader({ onBack }: LocationHeaderProps) {
  const { colors } = useLahmTheme();
  const [backPressed, setBackPressed] = useState(false);

  return (
    <View
      style={[
        styles.header,
        {
          backgroundColor: colors.surface,
          borderBottomColor: colors.outlineVariant,
        },
      ]}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Go back"
        onPress={onBack}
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

      <View style={styles.copy}>
        <LahmText variant="headlineSm" color="onSurface" accessibilityRole="header">
          Delivery Location
        </LahmText>
        <LahmText variant="bodySm" color="onSurfaceVariant" numberOfLines={1}>
          Outlet availability depends on your area
        </LahmText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: spacing.pageMargin,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.gutterSm,
    borderBottomWidth: layout.hairlineWidth,
  },
  backButton: {
    width: layout.minTouchTarget,
    height: layout.minTouchTarget,
    borderRadius: radii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  copy: {
    flex: 1,
    minWidth: 0,
    gap: 1,
  },
});
