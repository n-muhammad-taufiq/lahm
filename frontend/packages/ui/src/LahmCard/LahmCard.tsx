import { layout, radii, spacing } from '@lahm/tokens';
import { useState, type ReactNode } from 'react';
import {
  Pressable,
  View,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useLahmTheme } from '../theme';

export type LahmCardSurface = 'surface' | 'surfaceContainerLow' | 'surfaceContainer';

export type LahmCardProps = {
  children: ReactNode;
  surface?: LahmCardSurface;
  bordered?: boolean;
  padded?: boolean;
  onPress?: PressableProps['onPress'];
  accessibilityLabel?: string;
  accessibilityHint?: string;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function LahmCard({
  children,
  surface = 'surface',
  bordered = true,
  padded = true,
  onPress,
  accessibilityLabel,
  accessibilityHint,
  disabled = false,
  style,
}: LahmCardProps) {
  const { colors } = useLahmTheme();
  const [isPressed, setIsPressed] = useState(false);

  const cardStyle: ViewStyle = {
    backgroundColor: colors[surface],
    borderRadius: radii.md,
    borderWidth: bordered ? layout.hairlineWidth : 0,
    borderColor: bordered ? colors.outlineVariant : 'transparent',
    padding: padded ? spacing.gutterMd : 0,
  };

  if (onPress) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        accessibilityHint={accessibilityHint}
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={onPress}
        onPressIn={() => setIsPressed(true)}
        onPressOut={() => setIsPressed(false)}
        style={[
          cardStyle,
          isPressed && !disabled ? { backgroundColor: colors.surfaceContainerLow } : undefined,
          style,
        ]}
      >
        {children}
      </Pressable>
    );
  }

  return <View style={[cardStyle, style]}>{children}</View>;
}
