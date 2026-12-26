import { spacing } from '@lahm/tokens';
import { LahmSkeleton } from '@lahm/ui';
import { StyleSheet, View, useWindowDimensions } from 'react-native';

const SKELETON_ITEMS = [0, 1, 2] as const;

export function CategoryLoadingSkeleton() {
  const { width } = useWindowDimensions();
  const contentWidth = Math.max(0, width - spacing.pageMargin * 2);
  const imageHeight = Math.round(contentWidth * (9 / 16));

  return (
    <View style={styles.container}>
      {SKELETON_ITEMS.map((item) => (
        <View key={item} style={styles.card}>
          <LahmSkeleton
            width="100%"
            height={imageHeight}
            radius="md"
            tone="low"
          />
          <View style={styles.meta}>
            <View style={styles.titleRow}>
              <LahmSkeleton width="62%" height={18} radius="sm" />
              <LahmSkeleton width={60} height={14} radius="sm" />
            </View>
            <LahmSkeleton width="48%" height={14} radius="sm" />
            <LahmSkeleton width="34%" height={14} radius="sm" />
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 20,
  },
  card: {
    gap: 10,
  },
  meta: {
    gap: 6,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.gutterSm,
  },
});
