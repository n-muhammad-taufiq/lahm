import { spacing } from '@lahm/tokens';
import { LahmText, useLahmTheme } from '@lahm/ui';
import { StyleSheet, View } from 'react-native';

export function OrderResultHeader() {
  const { colors, isDark } = useLahmTheme();

  return (
    <View style={[styles.header, { backgroundColor: colors.surface }]}>
      <LahmText
        variant="brandWordmark"
        color={isDark ? 'primary' : 'primaryHover'}
      >
        Lahm
      </LahmText>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.pageMargin,
    paddingTop: spacing.gutterMd,
    paddingBottom: spacing.gutterSm,
  },
});
