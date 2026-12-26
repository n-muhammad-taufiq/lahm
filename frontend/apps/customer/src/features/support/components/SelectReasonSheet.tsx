import { Ionicons } from '@expo/vector-icons';
import { layout, radii, spacing } from '@lahm/tokens';
import { LahmText, useLahmTheme } from '@lahm/ui';
import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { ReportReasonOption } from '../types/reportIssue.types';

export type SelectReasonSheetProps = {
  visible: boolean;
  title: string;
  options: readonly ReportReasonOption[];
  selectedCode: string;
  onSelect: (code: string) => void;
  onClose: () => void;
};

type ReasonRowProps = {
  option: ReportReasonOption;
  selected: boolean;
  onPress: () => void;
};

function ReasonOptionRow({ option, selected, onPress }: ReasonRowProps) {
  const { colors } = useLahmTheme();
  const [pressed, setPressed] = useState(false);

  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      accessibilityLabel={option.label}
      onPress={onPress}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      style={[
        styles.optionRow,
        {
          backgroundColor: selected || pressed
            ? colors.surfaceContainerLow
            : colors.surface,
          borderColor: selected ? colors.primary : colors.outlineVariant,
          borderWidth: layout.hairlineWidth,
        },
      ]}
    >
      <LahmText
        variant="bodyMd"
        color={selected ? 'primaryHover' : 'onSurface'}
        style={styles.optionLabel}
      >
        {option.label}
      </LahmText>
      {selected ? (
        <Ionicons name="checkmark-circle" size={20} color={colors.primary} />
      ) : (
        <Ionicons
          name="ellipse-outline"
          size={20}
          color={colors.outlineVariant}
        />
      )}
    </Pressable>
  );
}

export function SelectReasonSheet({
  visible,
  title,
  options,
  selectedCode,
  onSelect,
  onClose,
}: SelectReasonSheetProps) {
  const { colors } = useLahmTheme();
  const insets = useSafeAreaInsets();

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <View
          style={[
            styles.scrim,
            { backgroundColor: colors.onSurface },
          ]}
        />
        <Pressable
          accessibilityLabel="Close selection sheet"
          onPress={onClose}
          style={styles.dismissArea}
        />
        <View
          style={[
            styles.sheet,
            {
              backgroundColor: colors.surface,
              borderTopColor: colors.outlineVariant,
              borderTopWidth: layout.hairlineWidth,
              paddingBottom: Math.max(insets.bottom, spacing.gutterLg),
            },
          ]}
        >
          <View style={styles.sheetHeader}>
            <LahmText variant="headlineSm" color="onSurface" accessibilityRole="header">
              {title}
            </LahmText>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close"
              hitSlop={4}
              onPress={onClose}
              style={[
                styles.closeButton,
                { backgroundColor: colors.surfaceContainerLow },
              ]}
            >
              <Ionicons name="close" size={20} color={colors.onSurface} />
            </Pressable>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.optionsList}
          >
            {options.map((option) => (
              <ReasonOptionRow
                key={option.code}
                option={option}
                selected={option.code === selectedCode}
                onPress={() => {
                  onSelect(option.code);
                  onClose();
                }}
              />
            ))}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  scrim: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    opacity: 0.45,
  },
  dismissArea: {
    flex: 1,
  },
  sheet: {
    borderTopLeftRadius: radii.lg,
    borderTopRightRadius: radii.lg,
    paddingTop: spacing.gutterMd,
    maxHeight: '70%',
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.gutterSm,
    paddingHorizontal: spacing.pageMargin,
    paddingBottom: spacing.gutterCard,
  },
  closeButton: {
    width: layout.minTouchTarget,
    height: layout.minTouchTarget,
    borderRadius: radii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionsList: {
    paddingHorizontal: spacing.pageMargin,
    gap: spacing.gutterSm,
  },
  optionRow: {
    minHeight: 48,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: radii.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  optionLabel: {
    flex: 1,
  },
});
