import { Ionicons } from '@expo/vector-icons';
import { layout, radii, spacing } from '@lahm/tokens';
import { LahmText, useLahmTheme } from '@lahm/ui';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import type { CartSyncStatus } from '../types/cart.types';

export type CartHeaderProps = {
  syncStatus: CartSyncStatus;
  onBackPress: () => void;
};

export function CartHeader({ syncStatus, onBackPress }: CartHeaderProps) {
  const { colors, isDark } = useLahmTheme();
  const [backPressed, setBackPressed] = useState(false);

  const syncMeta = (() => {
    switch (syncStatus) {
      case 'offline':
        return {
          icon: 'cloud-offline-outline' as const,
          color: colors.warning,
          label: 'Offline',
        };
      case 'syncing':
        return {
          icon: 'sync-outline' as const,
          color: isDark ? colors.primary : colors.primaryHover,
          label: 'Syncing...',
        };
      case 'local':
        return {
          icon: 'phone-portrait-outline' as const,
          color: colors.onSurfaceVariant,
          label: 'Saved on device',
        };
      case 'synced':
      default:
        return {
          icon: 'cloud-done-outline' as const,
          color: isDark ? colors.primary : colors.primaryHover,
          label: 'Synced',
        };
    }
  })();

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.surface,
          borderBottomColor: colors.outlineVariant,
        },
      ]}
    >
      <View style={styles.left}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Go back"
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
          variant="headlineSm"
          color="onSurface"
          accessibilityRole="header"
        >
          Cart
        </LahmText>
      </View>

      <View
        accessibilityRole="text"
        accessibilityLabel={`Cart status: ${syncMeta.label}`}
        style={[
          styles.syncPill,
          { backgroundColor: colors.surfaceContainerLow },
        ]}
      >
        <Ionicons name={syncMeta.icon} size={14} color={syncMeta.color} />
        <LahmText
          variant="labelSm"
          color="onSurfaceVariant"
          maxFontSizeMultiplier={1.35}
        >
          {syncMeta.label}
        </LahmText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.gutterSm,
    paddingHorizontal: spacing.pageMargin,
    paddingVertical: 10,
    borderBottomWidth: layout.hairlineWidth,
  },
  left: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.gutterSm,
    minWidth: 0,
  },
  backButton: {
    width: layout.minTouchTarget,
    height: layout.minTouchTarget,
    borderRadius: radii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  syncPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radii.full,
  },
});
