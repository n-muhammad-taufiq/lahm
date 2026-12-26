import { layout, radii, spacing } from '@lahm/tokens';
import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { LahmButton } from '../LahmButton';
import { LahmText } from '../LahmText';
import { useLahmTheme } from '../theme';

export type LahmErrorStateProps = {
  title: string;
  description: string;
  icon?: ReactNode;
  retryLabel?: string;
  onRetry: () => void;
  retrying?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function LahmErrorState({
  title,
  description,
  icon,
  retryLabel = 'Retry',
  onRetry,
  retrying = false,
  style,
}: LahmErrorStateProps) {
  const { colors } = useLahmTheme();

  return (
    <View
      accessibilityRole="alert"
      style={[
        styles.container,
        {
          backgroundColor: colors.surfaceContainerLow,
          borderColor: colors.outlineVariant,
        },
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
      <LahmButton
        variant="primary"
        label={retryLabel}
        loading={retrying}
        onPress={onRetry}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: radii.md,
    borderWidth: layout.hairlineWidth,
    paddingHorizontal: spacing.gutterMd,
    paddingVertical: spacing.gutterLg,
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
