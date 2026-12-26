import { radii, spacing, type LahmSemanticColorKey } from '@lahm/tokens';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { LahmText } from '../LahmText';
import { useLahmTheme } from '../theme';

export type LahmStatusTone = 'success' | 'warning' | 'error' | 'info' | 'neutral';

export type LahmStatusPillProps = {
  label: string;
  tone?: LahmStatusTone;
  style?: StyleProp<ViewStyle>;
};

export function LahmStatusPill({ label, tone = 'neutral', style }: LahmStatusPillProps) {
  const { colors } = useLahmTheme();

  const palette: { background: string; textColor: LahmSemanticColorKey } = (() => {
    switch (tone) {
      case 'success':
        return { background: colors.success, textColor: 'onSuccess' };
      case 'warning':
        return { background: colors.warning, textColor: 'onWarning' };
      case 'error':
        return { background: colors.error, textColor: 'onError' };
      case 'info':
        return { background: colors.info, textColor: 'onInfo' };
      case 'neutral':
      default:
        return { background: colors.surfaceContainer, textColor: 'onSurfaceVariant' };
    }
  })();

  return (
    <View style={[styles.pill, { backgroundColor: palette.background }, style]}>
      <LahmText
        variant="labelSm"
        color={palette.textColor}
        numberOfLines={1}
        maxFontSizeMultiplier={1.3}
      >
        {label}
      </LahmText>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.gutterSm + 2,
    paddingVertical: spacing.gutterXs,
    borderRadius: radii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
