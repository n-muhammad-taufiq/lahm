import { spacing } from '@lahm/tokens';
import { LahmSkeleton } from '@lahm/ui';
import { StyleSheet, View, useWindowDimensions } from 'react-native';

const SKELETON_ROWS = [0, 1, 2, 3] as const;

export function StorefrontLoadingSkeleton() {
  const { width } = useWindowDimensions();
  const contentWidth = Math.max(0, width - spacing.pageMargin * 2);
  const heroHeight = Math.round(contentWidth * (9 / 16));

  return (
    <View style={styles.container}>
      <View style={styles.heroBlock}>
        <LahmSkeleton
          width="100%"
          height={heroHeight}
          radius="md"
          tone="low"
        />
        <View style={styles.titleRow}>
          <LahmSkeleton width="66%" height={26} radius="sm" />
          <LahmSkeleton width={70} height={22} radius="full" />
        </View>
        <LahmSkeleton width="52%" height={16} radius="sm" />
        <LahmSkeleton width="42%" height={14} radius="sm" />
      </View>

      <LahmSkeleton width="100%" height={48} radius="md" tone="low" />

      <View style={styles.rows}>
        {SKELETON_ROWS.map((row) => (
          <View key={row} style={styles.row}>
            <View style={styles.rowCopy}>
              <LahmSkeleton width="68%" height={18} radius="sm" />
              <LahmSkeleton width="92%" height={14} radius="sm" />
              <LahmSkeleton width="44%" height={16} radius="sm" />
            </View>
            <View style={styles.rowAction}>
              <LahmSkeleton width={80} height={80} radius="default" tone="low" />
              <LahmSkeleton width={80} height={36} radius="default" />
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.gutterMd,
    paddingHorizontal: spacing.pageMargin,
    paddingTop: spacing.gutterMd,
  },
  heroBlock: {
    gap: spacing.gutterSm,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.gutterSm,
  },
  rows: {
    gap: spacing.gutterMd,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.gutterCard,
    paddingVertical: spacing.gutterSm,
  },
  rowCopy: {
    flex: 1,
    minWidth: 0,
    gap: spacing.gutterSm,
  },
  rowAction: {
    width: 84,
    alignItems: 'center',
    gap: spacing.gutterSm,
  },
});
