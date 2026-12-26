import { radii, spacing } from '@lahm/tokens';
import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { LahmButton } from '../LahmButton';
import { LahmText } from '../LahmText';
import { useLahmTheme } from '../theme';

export type LahmEmptyStateProps = {
  title: string;
  description: string;
  icon?: ReactNode;
  actionLabel?: string;
  onActionPress?: () => void;
  style?: StyleProp<ViewStyle>;
};

export function LahmEmptyState({
  title,
  description,
  icon,
  actionLabel,
  onActionPress,
  style,
}: LahmEmptyStateProps) {
  const { colors } = useLahmTheme();

  return (
    <View
      accessibilityLiveRegion="polite"
      style={[
        styles.container,
        { backgroundColor: colors.surfaceContainerLow },
        style,
      ]}
    >
      {icon ? <View style={styles.icon}>{icon}</View> : null}
      <View style={styles.copy}>
        <LahmText variant="titleMd" color="onSurface" style={styles.centered}>
          {title}
        </LahmText>
        <LahmText variant="bodySm" color="onSurfaceVariant" style={styles.centered}>
          {description}
        </LahmText>
      </View>
      {actionLabel && onActionPress ? (
        <LahmButton
          variant="secondary"
          label={actionLabel}
          onPress={onActionPress}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: radii.md,
    paddingHorizontal: spacing.gutterMd,
    paddingVertical: spacing.gutterXl,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.gutterCard,
  },
  icon: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  copy: {
    maxWidth: 280,
    gap: spacing.gutterXs,
    alignItems: 'center',
  },
  centered: {
    textAlign: 'center',
  },
});
