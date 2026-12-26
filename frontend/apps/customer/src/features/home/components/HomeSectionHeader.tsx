import { layout, spacing } from '@lahm/tokens';
import { LahmText } from '@lahm/ui';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

export type HomeSectionHeaderProps = {
  title: string;
  actionLabel?: string;
  onActionPress?: () => void;
};

export function HomeSectionHeader({
  title,
  actionLabel,
  onActionPress,
}: HomeSectionHeaderProps) {
  const [actionPressed, setActionPressed] = useState(false);

  return (
    <View style={styles.row}>
      <LahmText
        variant="headlineSm"
        color="onSurface"
        accessibilityRole="header"
        style={styles.title}
      >
        {title}
      </LahmText>

      {actionLabel && onActionPress ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${actionLabel} ${title}`}
          onPress={onActionPress}
          onPressIn={() => setActionPressed(true)}
          onPressOut={() => setActionPressed(false)}
          hitSlop={4}
          style={[
            styles.action,
            actionPressed ? styles.actionPressed : undefined,
          ]}
        >
          <LahmText
            variant="labelSm"
            color="primary"
            maxFontSizeMultiplier={1.3}
          >
            {actionLabel}
          </LahmText>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.gutterSm,
  },
  title: {
    flex: 1,
    minWidth: 0,
  },
  action: {
    minHeight: layout.minTouchTarget,
    paddingLeft: spacing.gutterSm,
    justifyContent: 'center',
    alignItems: 'flex-end',
  },
  actionPressed: {
    opacity: 0.7,
  },
});
