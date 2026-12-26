import { Ionicons } from '@expo/vector-icons';
import { radii, spacing } from '@lahm/tokens';
import { LahmBanner, LahmButton, LahmText, useLahmTheme } from '@lahm/ui';
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import type { DeviceLocationStatus } from '../hooks/useDeviceLocation';

export type CurrentLocationRowProps = {
  status: DeviceLocationStatus;
  errorMessage: string | null;
  onPress: () => void;
  onOpenSettings: () => void;
};

export function CurrentLocationRow({
  status,
  errorMessage,
  onPress,
  onOpenSettings,
}: CurrentLocationRowProps) {
  const { colors, isDark } = useLahmTheme();
  const [pressed, setPressed] = useState(false);
  const isLocating = status === 'locating';
  const titleColor = isDark ? 'primary' : 'primaryHover';

  return (
    <View style={styles.container}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Use current location via device GPS"
        accessibilityState={{ busy: isLocating, disabled: isLocating }}
        disabled={isLocating}
        onPress={onPress}
        onPressIn={() => setPressed(true)}
        onPressOut={() => setPressed(false)}
        style={[
          styles.row,
          {
            backgroundColor: pressed
              ? colors.surfaceContainer
              : colors.surfaceContainerLow,
          },
        ]}
      >
        <View style={styles.leadingGroup}>
          {isLocating ? (
            <ActivityIndicator size="small" color={colors.primary} />
          ) : (
            <Ionicons name="locate" size={20} color={colors.primary} />
          )}
          <View style={styles.copy}>
            <LahmText variant="labelLg" color={titleColor}>
              {isLocating ? 'Detecting location...' : 'Use current location'}
            </LahmText>
            <LahmText variant="bodySm" color="onSurfaceVariant" numberOfLines={1}>
              Detect via device GPS
            </LahmText>
          </View>
        </View>
        <Ionicons name="chevron-forward" size={20} color={colors.onSurfaceVariant} />
      </Pressable>

      {errorMessage ? (
        <LahmBanner
          tone="error"
          title={
            status === 'permission_denied'
              ? 'Location permission denied'
              : status === 'gps_disabled'
                ? 'Location services disabled'
                : 'Could not detect location'
          }
          message={errorMessage}
          icon={<Ionicons name="location-outline" size={18} color={colors.error} />}
          action={
            status === 'permission_denied' ? (
              <LahmButton
                variant="secondary"
                label="Open Settings"
                onPress={onOpenSettings}
              />
            ) : undefined
          }
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.gutterSm,
  },
  row: {
    minHeight: 52,
    borderRadius: radii.md,
    paddingHorizontal: 14,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.gutterSm,
  },
  leadingGroup: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.gutterCard,
  },
  copy: {
    flex: 1,
    minWidth: 0,
    gap: 1,
  },
});
