import { spacing } from '@lahm/tokens';
import { LahmSkeleton } from '@lahm/ui';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { CAROUSEL_CARD_WIDTH_RATIO } from '../types/home.types';

export function HomeLoadingSkeleton() {
  const { width } = useWindowDimensions();
  const contentWidth = Math.max(0, width - spacing.pageMargin * 2);
  const carouselCardWidth = Math.round(
    (contentWidth - spacing.gutterCard) * CAROUSEL_CARD_WIDTH_RATIO,
  );
  const compactHeight = Math.round(((contentWidth - spacing.gutterCard) / 2) * (3 / 4));
  const portraitHeight = Math.round(((contentWidth - spacing.gutterCard) / 2) * (4 / 3));
  const merchantHeight = Math.round(carouselCardWidth * (10 / 16));

  return (
    <View style={styles.container} accessible accessibilityLabel="Loading home discovery">
      <View style={styles.sectionHeaderRow}>
        <LahmSkeleton height={22} width={170} radius="sm" />
        <LahmSkeleton height={16} width={52} radius="sm" />
      </View>
      <View style={styles.row2}>
        {[0, 1].map((index) => (
          <View key={index} style={styles.flexItem}>
            <LahmSkeleton height={compactHeight} radius="md" tone="low" />
            <LahmSkeleton height={16} width="80%" radius="sm" />
            <LahmSkeleton height={12} width="60%" radius="sm" tone="low" />
          </View>
        ))}
      </View>

      <View style={styles.sectionHeaderRow}>
        <LahmSkeleton height={22} width={165} radius="sm" />
        <LahmSkeleton height={16} width={88} radius="sm" />
      </View>
      <View style={styles.carouselRow}>
        <View style={{ width: carouselCardWidth, gap: spacing.gutterSm }}>
          <LahmSkeleton height={merchantHeight} radius="md" tone="low" />
          <LahmSkeleton height={16} width="72%" radius="sm" />
          <LahmSkeleton height={12} width="50%" radius="sm" tone="low" />
        </View>
        <View style={{ width: carouselCardWidth, gap: spacing.gutterSm }}>
          <LahmSkeleton height={merchantHeight} radius="md" tone="low" />
          <LahmSkeleton height={16} width="65%" radius="sm" />
        </View>
      </View>

      <View style={styles.sectionHeaderRow}>
        <LahmSkeleton height={22} width={180} radius="sm" />
        <LahmSkeleton height={16} width={64} radius="sm" />
      </View>
      <View style={styles.row2}>
        {[0, 1].map((index) => (
          <View key={index} style={styles.flexItem}>
            <LahmSkeleton height={portraitHeight} radius="md" tone="low" />
            <LahmSkeleton height={16} width="78%" radius="sm" />
            <LahmSkeleton height={12} width="56%" radius="sm" tone="low" />
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.gutterCard + 4,
  },
  row2: {
    flexDirection: 'row',
    gap: spacing.gutterCard,
    marginBottom: spacing.gutterSm,
  },
  carouselRow: {
    flexDirection: 'row',
    gap: spacing.gutterCard,
    overflow: 'hidden',
    marginBottom: spacing.gutterSm,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.gutterSm,
  },
  flexItem: {
    flex: 1,
    gap: spacing.gutterSm,
  },
});
