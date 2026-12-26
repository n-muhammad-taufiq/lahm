import { layout, radii, spacing, type LahmSemanticColorKey } from '@lahm/tokens';
import { useState, type ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  View,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { LahmText } from '../LahmText';
import { useLahmTheme } from '../theme';

export type LahmButtonVariant =
  | 'primary'
  | 'secondary'
  | 'tertiary'
  | 'destructive'
  | 'icon'
  | 'withIcon';

export type LahmButtonProps = Omit<PressableProps, 'style' | 'children'> & {
  variant?: LahmButtonVariant;
  label?: string;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  loading?: boolean;
  fullWidth?: boolean;
  style?: StyleProp<ViewStyle>;
};

const MAX_BUTTON_FONT_SCALE = 1.35;

export function LahmButton({
  variant = 'primary',
  label,
  leftIcon,
  rightIcon,
  loading = false,
  disabled = false,
  fullWidth = false,
  accessibilityLabel,
  onFocus,
  onBlur,
  onPress,
  onPressIn,
  onPressOut,
  style,
  ...rest
}: LahmButtonProps) {
  const { colors } = useLahmTheme();
  const [isFocused, setIsFocused] = useState(false);
  const [isPressed, setIsPressed] = useState(false);
  const isBlocked = disabled || loading;

  const textColorKey: LahmSemanticColorKey = (() => {
    if (disabled) {
      return 'onSurfaceVariant';
    }
    switch (variant) {
      case 'primary':
        return 'onPrimary';
      case 'destructive':
        return 'onError';
      case 'tertiary':
        return 'primary';
      case 'secondary':
      case 'icon':
      case 'withIcon':
      default:
        return 'onSurface';
    }
  })();

  const getContainerStyle = (pressed: boolean): ViewStyle => {
    const isIconOnly = variant === 'icon';
    const base: ViewStyle = {
      minHeight: layout.minTouchTarget,
      minWidth: layout.minTouchTarget,
      borderRadius: isIconOnly ? radii.full : radii.default,
      paddingHorizontal: isIconOnly ? 0 : variant === 'withIcon' ? spacing.gutterMd : 20,
      paddingVertical: isIconOnly ? 0 : 10,
      borderWidth: isFocused ? layout.focusRingWidth : 0,
      borderColor: isFocused ? colors.primary : 'transparent',
      alignSelf: fullWidth ? 'stretch' : 'auto',
    };

    if (disabled) {
      return {
        ...base,
        backgroundColor: variant === 'tertiary' ? 'transparent' : colors.surfaceContainer,
        borderWidth: isFocused ? layout.focusRingWidth : 0,
      };
    }

    switch (variant) {
      case 'primary':
        return {
          ...base,
          backgroundColor: pressed ? colors.primaryHover : colors.primary,
        };
      case 'destructive':
        return {
          ...base,
          backgroundColor: colors.error,
          opacity: pressed ? 0.9 : 1,
        };
      case 'secondary':
        return {
          ...base,
          backgroundColor: pressed ? colors.surfaceContainerHigh : colors.surface,
          borderWidth: isFocused ? layout.focusRingWidth : layout.hairlineWidth,
          borderColor: isFocused ? colors.primary : colors.outlineVariant,
        };
      case 'tertiary':
        return {
          ...base,
          backgroundColor: pressed ? colors.surfaceContainerLow : 'transparent',
        };
      case 'icon':
        return {
          ...base,
          width: layout.minTouchTarget,
          height: layout.minTouchTarget,
          backgroundColor: pressed ? colors.surfaceContainer : colors.surfaceContainerLow,
        };
      case 'withIcon':
      default:
        return {
          ...base,
          backgroundColor: pressed ? colors.surfaceContainerHigh : colors.surfaceContainerLow,
        };
    }
  };

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: isBlocked, busy: loading }}
      disabled={isBlocked}
      onPress={isBlocked ? undefined : onPress}
      onFocus={(event) => {
        setIsFocused(true);
        onFocus?.(event);
      }}
      onBlur={(event) => {
        setIsFocused(false);
        onBlur?.(event);
      }}
      onPressIn={(event) => {
        setIsPressed(true);
        onPressIn?.(event);
      }}
      onPressOut={(event) => {
        setIsPressed(false);
        onPressOut?.(event);
      }}
      style={[styles.base, getContainerStyle(isPressed), style]}
      {...rest}
    >
      {loading ? (
        <ActivityIndicator size="small" color={colors[textColorKey]} />
      ) : (
        <View style={styles.content}>
          {leftIcon}
          {variant !== 'icon' && label ? (
            <LahmText
              variant="labelLg"
              color={textColorKey}
              numberOfLines={1}
              maxFontSizeMultiplier={MAX_BUTTON_FONT_SCALE}
            >
              {label}
            </LahmText>
          ) : null}
          {rightIcon}
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.gutterSm,
  },
});
