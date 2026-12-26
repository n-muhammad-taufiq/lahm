import { radii, spacing } from '@lahm/tokens';
import { LahmSkeleton, useLahmTheme } from '@lahm/ui';
import { StyleSheet, View } from 'react-native';

const ITEM_PLACEHOLDERS = [0, 1] as const;

export function CartLoadingSkeleton() {
  const { colors } = useLahmTheme();

  return (
    <View style={styles.container}>
      <View
        style={[
          styles.card,
          { backgroundColor: colors.surfaceContainerLow },
        ]}
      >
        <LahmSkeleton width="58%" height={18} radius="sm" />
        <LahmSkeleton width="42%" height={14} radius="sm" />
      </View>

      <View style={styles.rows}>
        {ITEM_PLACEHOLDERS.map((row) => (
          <View key={row} style={styles.row}>
            <LahmSkeleton width={64} height={64} radius="default" tone="low" />
            <View style={styles.rowCopy}>
              <LahmSkeleton width="66%" height={18} radius="sm" />
              <LahmSkeleton width="48%" height={14} radius="sm" />
              <View style={styles.bottomRow}>
                <LahmSkeleton width={60} height={18} radius="sm" />
                <LahmSkeleton width={96} height={36} radius="default" />
              </View>
            </View>
          </View>
        ))}
      </View>

      <View
        style={[
          styles.card,
          { backgroundColor: colors.surfaceContainerLow },
        ]}
      >
        <LahmSkeleton width="50%" height={16} radius="sm" />
        <LahmSkeleton width="84%" height={14} radius="sm" />
      </View>

      <View
        style={[
          styles.card,
          { backgroundColor: colors.surfaceContainerLow },
        ]}
      >
        <LahmSkeleton width="100%" height={16} radius="sm" />
        <LahmSkeleton width="100%" height={16} radius="sm" />
        <LahmSkeleton width="100%" height={22} radius="sm" />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.gutterCard,
    paddingHorizontal: spacing.pageMargin,
    paddingTop: spacing.gutterCard,
  },
  card: {
    borderRadius: radii.md,
    padding: 14,
    gap: spacing.gutterSm,
  },
  rows: {
    gap: spacing.gutterCard,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.gutterCard,
    paddingVertical: spacing.gutterSm,
  },
  rowCopy: {
    flex: 1,
    minWidth: 0,
    gap: 6,
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
});
