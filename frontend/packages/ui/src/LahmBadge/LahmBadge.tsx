import { radii, spacing } from '@lahm/tokens';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { LahmText } from '../LahmText';
import { useLahmTheme } from '../theme';

export type LahmBadgeProps = {
  variant?: 'numeric' | 'dot';
  count?: number;
  maxCount?: number;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
};

export function LahmBadge({
  variant = 'numeric',
  count = 0,
  maxCount = 99,
  accessibilityLabel,
  style,
}: LahmBadgeProps) {
  const { colors } = useLahmTheme();

  if (variant === 'dot') {
    return (
      <View
        accessibilityRole="text"
        accessibilityLabel={accessibilityLabel ?? 'New activity'}
        style={[
          styles.dot,
          { backgroundColor: colors.primary },
          style,
        ]}
      />
    );
  }

  const label = count > maxCount ? `${maxCount}+` : String(count);

  return (
    <View
      accessibilityRole="text"
      accessibilityLabel={accessibilityLabel ?? `${count}`}
      style={[
        styles.numeric,
        { backgroundColor: colors.primary },
        style,
      ]}
    >
      <LahmText
        variant="labelSm"
        color="onPrimary"
        tabularNums
        maxFontSizeMultiplier={1.2}
      >
        {label}
      </LahmText>
    </View>
  );
}

const styles = StyleSheet.create({
  dot: {
    width: 10,
    height: 10,
    borderRadius: radii.full,
  },
  numeric: {
    minWidth: 20,
    height: 20,
    paddingHorizontal: 6,
    borderRadius: radii.full,
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: spacing.gutterXs / 2,
  },
});
