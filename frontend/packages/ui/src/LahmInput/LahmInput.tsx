import { layout, radii, spacing, tabularNumsStyle, typography } from '@lahm/tokens';
import { useState, type ReactNode } from 'react';
import {
  StyleSheet,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { LahmText } from '../LahmText';
import { useLahmTheme } from '../theme';

export type LahmInputKind = 'text' | 'password' | 'tel' | 'numeric' | 'otp';

export type LahmInputProps = Omit<TextInputProps, 'style'> & {
  label?: string;
  hint?: string;
  error?: string;
  kind?: LahmInputKind;
  disabled?: boolean;
  leading?: ReactNode;
  trailing?: ReactNode;
  containerStyle?: StyleProp<ViewStyle>;
  inputStyle?: StyleProp<TextStyle>;
};

export function LahmInput({
  label,
  hint,
  error,
  kind = 'text',
  disabled = false,
  editable = true,
  leading,
  trailing,
  secureTextEntry,
  keyboardType,
  autoComplete,
  textContentType,
  onFocus,
  onBlur,
  accessibilityLabel,
  containerStyle,
  inputStyle,
  ...rest
}: LahmInputProps) {
  const { colors } = useLahmTheme();
  const [isFocused, setIsFocused] = useState(false);

  const isInteractive = !disabled && editable;
  const hasError = Boolean(error);
  const isMono = kind === 'otp';

  const resolvedKeyboardType =
    keyboardType ??
    (kind === 'tel'
      ? 'phone-pad'
      : kind === 'numeric' || kind === 'otp'
        ? 'number-pad'
        : 'default');

  const resolvedAutoComplete =
    autoComplete ??
    (kind === 'tel'
      ? 'tel'
      : kind === 'password'
        ? 'current-password'
        : kind === 'otp'
          ? 'one-time-code'
          : undefined);

  const resolvedTextContentType =
    textContentType ??
    (kind === 'tel'
      ? 'telephoneNumber'
      : kind === 'password'
        ? 'password'
        : kind === 'otp'
          ? 'oneTimeCode'
          : undefined);

  const borderColor = hasError
    ? colors.error
    : isFocused
      ? colors.primary
      : colors.outlineVariant;

  const fontToken = isMono ? typography.monoMd : typography.bodyMd;

  return (
    <View style={[styles.wrapper, containerStyle]}>
      {label ? (
        <LahmText variant="labelSm" color={isInteractive ? 'onSurface' : 'onSurfaceVariant'}>
          {label}
        </LahmText>
      ) : null}

      <View
        style={[
          styles.field,
          {
            backgroundColor: isInteractive ? colors.surface : colors.surfaceContainerLow,
            borderColor,
            borderWidth: isFocused ? layout.focusRingWidth : layout.hairlineWidth,
          },
        ]}
      >
        {leading ? <View style={styles.adornment}>{leading}</View> : null}

        <TextInput
          editable={isInteractive}
          secureTextEntry={secureTextEntry ?? kind === 'password'}
          keyboardType={resolvedKeyboardType}
          autoComplete={resolvedAutoComplete}
          textContentType={resolvedTextContentType}
          placeholderTextColor={colors.secondaryText}
          accessibilityLabel={accessibilityLabel ?? label}
          accessibilityState={{ disabled: !isInteractive }}
          onFocus={(event) => {
            setIsFocused(true);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setIsFocused(false);
            onBlur?.(event);
          }}
          style={[
            styles.input,
            {
              fontFamily: fontToken.fontFamily,
              fontSize: fontToken.fontSize,
              lineHeight: fontToken.lineHeight,
              color: isInteractive ? colors.onSurface : colors.onSurfaceVariant,
            },
            isMono && tabularNumsStyle,
            inputStyle,
          ]}
          {...rest}
        />

        {trailing ? <View style={styles.adornment}>{trailing}</View> : null}
      </View>

      {hasError ? (
        <LahmText variant="bodySm" color="error" accessibilityLiveRegion="polite">
          {error}
        </LahmText>
      ) : hint ? (
        <LahmText variant="bodySm" color="onSurfaceVariant">
          {hint}
        </LahmText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: 6,
  },
  field: {
    minHeight: layout.minTouchTarget,
    borderRadius: radii.default,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.gutterSm,
  },
  adornment: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  input: {
    flex: 1,
    minHeight: layout.minTouchTarget,
    paddingVertical: 0,
    includeFontPadding: false,
  },
});
