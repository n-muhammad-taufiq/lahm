import { spacing } from '@lahm/tokens';
import { LahmSkeleton } from '@lahm/ui';
import { StyleSheet, View } from 'react-native';

const SKELETON_ROWS = [0, 1, 2, 3] as const;

export function SearchLoadingSkeleton() {
  return (
    <View style={styles.container}>
      {SKELETON_ROWS.map((row) => (
        <View key={row} style={styles.row}>
          <LahmSkeleton width={80} height={80} radius="default" tone="low" />
          <View style={styles.copy}>
            <LahmSkeleton width="68%" height={18} radius="sm" />
            <LahmSkeleton width="52%" height={14} radius="sm" />
            <LahmSkeleton width="38%" height={16} radius="sm" />
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.gutterMd,
    paddingTop: spacing.gutterSm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.gutterCard,
    paddingVertical: spacing.gutterSm,
  },
  copy: {
    flex: 1,
    minWidth: 0,
    gap: spacing.gutterSm,
  },
});
