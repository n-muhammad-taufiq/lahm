import {
  tabularNumsStyle,
  typography,
  type LahmSemanticColorKey,
  type LahmTypographyVariant,
} from '@lahm/tokens';
import { Text, type TextProps, type TextStyle } from 'react-native';
import { useLahmTheme } from '../theme';

export type LahmTextProps = TextProps & {
  variant?: LahmTypographyVariant;
  color?: LahmSemanticColorKey;
  tabularNums?: boolean;
};

export function LahmText({
  variant = 'bodyMd',
  color = 'onSurface',
  tabularNums,
  maxFontSizeMultiplier,
  style,
  children,
  ...rest
}: LahmTextProps) {
  const { colors } = useLahmTheme();
  const token = typography[variant];
  const shouldUseTabularNums = tabularNums ?? variant === 'monoMd';

  const resolvedStyle: TextStyle = {
    fontFamily: token.fontFamily,
    fontSize: token.fontSize,
    lineHeight: token.lineHeight,
    fontWeight: token.fontWeight,
    letterSpacing: token.letterSpacing,
    color: colors[color],
    includeFontPadding: false,
  };

  return (
    <Text
      maxFontSizeMultiplier={maxFontSizeMultiplier}
      style={[resolvedStyle, shouldUseTabularNums && tabularNumsStyle, style]}
      {...rest}
    >
      {children}
    </Text>
  );
}
