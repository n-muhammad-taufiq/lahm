import {
  fontFamilies,
  layout,
  radii,
  spacing,
  tabularNumsStyle,
  typography,
} from '@lahm/tokens';
import { useLahmTheme } from '@lahm/ui';
import { useRef, useState } from 'react';
import {
  StyleSheet,
  TextInput,
  View,
  type TextInputInstance,
  type TextInputKeyPressEvent,
} from 'react-native';

export type OtpCodeInputProps = {
  digits: readonly string[];
  hasError: boolean;
  disabled?: boolean;
  onChangeDigits: (nextDigits: string[]) => void;
};

const BOX_INDICES = [0, 1, 2, 3, 4, 5] as const;

export function OtpCodeInput({
  digits,
  hasError,
  disabled = false,
  onChangeDigits,
}: OtpCodeInputProps) {
  const { colors } = useLahmTheme();
  const [focusedIndex, setFocusedIndex] = useState<number | null>(null);
  const inputRefs = useRef<(TextInputInstance | null)[]>([]);

  const handleChangeText = (index: number, raw: string) => {
    const clean = raw.replace(/\D/g, '');
    if (clean.length === 0) {
      const next = [...digits];
      next[index] = '';
      onChangeDigits(next);
      return;
    }

    // If box already had a single digit and OS/IME appends a new digit, replace current box and advance.
    const next = [...digits];
    const existingDigit = digits[index] ?? '';
    if (existingDigit.length === 1 && clean.length === 2) {
      const typedDigit =
        clean[0] === existingDigit ? clean[1] : clean[0];
      next[index] = typedDigit ?? '';
      onChangeDigits(next);
      if (index < 5) {
        inputRefs.current[index + 1]?.focus();
      }
      return;
    }

    // Handle full 6-digit SMS autofill / paste or multi-digit paste from any box.
    if (clean.length >= 6) {
      const pasted = clean.slice(0, 6).split('');
      for (let i = 0; i < 6; i += 1) {
        next[i] = pasted[i] ?? '';
      }
      onChangeDigits(next);
      inputRefs.current[5]?.focus();
      return;
    }

    let cursor = index;
    for (let i = 0; i < clean.length && cursor < 6; i += 1) {
      next[cursor] = clean[i] ?? '';
      cursor += 1;
    }
    onChangeDigits(next);

    if (cursor < 6) {
      inputRefs.current[cursor]?.focus();
    } else {
      inputRefs.current[5]?.focus();
    }
  };

  const handleKeyPress = (
    index: number,
    event: TextInputKeyPressEvent,
  ) => {
    if (event.nativeEvent.key !== 'Backspace') {
      return;
    }

    if ((digits[index] ?? '').length === 0 && index > 0) {
      const next = [...digits];
      next[index - 1] = '';
      onChangeDigits(next);
      inputRefs.current[index - 1]?.focus();
    }
  };

  return (
    <View
      accessibilityLabel="6-digit OTP"
      style={styles.grid}
    >
      {BOX_INDICES.map((index) => {
        const isFocused = focusedIndex === index;
        const borderColor = hasError
          ? colors.error
          : isFocused
            ? colors.primary
            : colors.outlineVariant;

        return (
          <TextInput
            key={index}
            ref={(node) => {
              inputRefs.current[index] = node;
            }}
            value={digits[index] ?? ''}
            onChangeText={(text) => handleChangeText(index, text)}
            onKeyPress={(event) => handleKeyPress(index, event)}
            onFocus={() => setFocusedIndex(index)}
            onBlur={() =>
              setFocusedIndex((prev) => (prev === index ? null : prev))
            }
            editable={!disabled}
            keyboardType="number-pad"
            maxLength={6}
            maxFontSizeMultiplier={1.35}
            selectTextOnFocus
            textContentType={index === 0 ? 'oneTimeCode' : 'none'}
            autoComplete={index === 0 ? 'sms-otp' : 'off'}
            accessibilityLabel={`Digit ${index + 1} of 6`}
            returnKeyType={index === 5 ? 'done' : 'next'}
            style={[
              styles.box,
              tabularNumsStyle,
              {
                backgroundColor: colors.surfaceContainerLow,
                borderColor,
                borderWidth: isFocused
                  ? layout.focusRingWidth
                  : layout.hairlineWidth,
                color: colors.onSurface,
                fontFamily: fontFamilies.mono,
                fontSize: typography.titleMd.fontSize,
                lineHeight: typography.titleMd.lineHeight,
              },
            ]}
          />
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.gutterSm,
  },
  box: {
    flex: 1,
    height: 52,
    borderRadius: radii.default,
    textAlign: 'center',
    paddingHorizontal: 0,
    paddingVertical: 0,
    includeFontPadding: false,
  },
});
