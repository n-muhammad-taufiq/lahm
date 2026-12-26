import { layout, radii, spacing, type LahmSemanticColorKey } from '@lahm/tokens';
import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { LahmText } from '../LahmText';
import { useLahmTheme } from '../theme';

export type LahmBannerTone = 'success' | 'warning' | 'error' | 'info';

export type LahmBannerProps = {
  tone?: LahmBannerTone;
  title?: string;
  message: string;
  icon?: ReactNode;
  action?: ReactNode;
  style?: StyleProp<ViewStyle>;
};

export function LahmBanner({
  tone = 'info',
  title,
  message,
  icon,
  action,
  style,
}: LahmBannerProps) {
  const { colors } = useLahmTheme();

  const accentColorKey: LahmSemanticColorKey = tone;

  return (
    <View
      accessibilityRole={tone === 'error' ? 'alert' : undefined}
      accessibilityLiveRegion={
        tone === 'error' || tone === 'warning' ? 'polite' : undefined
      }
      style={[
        styles.container,
        {
          backgroundColor: colors.surfaceContainerLow,
          borderColor: colors.outlineVariant,
          borderLeftColor: colors[accentColorKey],
        },
        style,
      ]}
    >
      {icon ? <View style={styles.icon}>{icon}</View> : null}
      <View style={styles.body}>
        {title ? (
          <LahmText variant="titleMd" color={accentColorKey}>
            {title}
          </LahmText>
        ) : null}
        <LahmText variant="bodySm" color="onSurface">
          {message}
        </LahmText>
        {action ? <View style={styles.action}>{action}</View> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: radii.md,
    borderWidth: layout.hairlineWidth,
    borderLeftWidth: 4,
    paddingHorizontal: spacing.gutterCard,
    paddingVertical: spacing.gutterCard,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.gutterSm,
  },
  icon: {
    paddingTop: 2,
  },
  body: {
    flex: 1,
    minWidth: 0,
    gap: spacing.gutterXs,
  },
  action: {
    marginTop: spacing.gutterXs,
    alignSelf: 'flex-start',
  },
});
