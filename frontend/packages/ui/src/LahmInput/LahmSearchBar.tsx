import { layout, radii, spacing, typography } from '@lahm/tokens';
import {
  useImperativeHandle,
  useRef,
  useState,
  type ComponentRef,
  type ReactNode,
  type RefObject,
} from 'react';
import {
  StyleSheet,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { useLahmTheme } from '../theme';

export type LahmSearchBarHandle = {
  focus: () => void;
};

export type LahmSearchBarProps = Omit<TextInputProps, 'style'> & {
  leading?: ReactNode;
  trailing?: ReactNode;
  handleRef?: RefObject<LahmSearchBarHandle | null>;
  containerStyle?: StyleProp<ViewStyle>;
  inputStyle?: StyleProp<TextStyle>;
};

export function LahmSearchBar({
  leading,
  trailing,
  handleRef,
  onFocus,
  onBlur,
  accessibilityLabel = 'Search',
  placeholder = 'Search food, meat, clothing, or outlets',
  returnKeyType = 'search',
  autoComplete = 'off',
  containerStyle,
  inputStyle,
  ...rest
}: LahmSearchBarProps) {
  const { colors } = useLahmTheme();
  const [isFocused, setIsFocused] = useState(false);
  const inputRef = useRef<ComponentRef<typeof TextInput> | null>(null);

  useImperativeHandle(
    handleRef,
    () => ({
      focus: () => {
        inputRef.current?.focus();
      },
    }),
    [],
  );

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.surfaceContainerLow,
          borderColor: isFocused ? colors.primary : 'transparent',
          borderWidth: isFocused ? layout.focusRingWidth : 0,
        },
        containerStyle,
      ]}
    >
      {leading ? <View style={styles.adornment}>{leading}</View> : null}

      <TextInput
        ref={inputRef}
        accessibilityLabel={accessibilityLabel}
        placeholder={placeholder}
        placeholderTextColor={colors.onSurfaceVariant}
        returnKeyType={returnKeyType}
        autoComplete={autoComplete}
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
            fontFamily: typography.bodyMd.fontFamily,
            fontSize: typography.bodyMd.fontSize,
            lineHeight: typography.bodyMd.lineHeight,
            color: colors.onSurface,
          },
          inputStyle,
        ]}
        {...rest}
      />

      {trailing ? <View style={styles.adornment}>{trailing}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    minHeight: 48,
    borderRadius: radii.md,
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
