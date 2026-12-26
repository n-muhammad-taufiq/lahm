import { Ionicons } from '@expo/vector-icons';
import { radii, spacing } from '@lahm/tokens';
import { LahmBanner, LahmText, useLahmTheme } from '@lahm/ui';
import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';
import type { OutletDetail } from '../types/storefront.types';

export type OutletHeroSectionProps = {
  outlet: OutletDetail;
  isOrderingAllowed: boolean;
  serviceable: boolean | null;
};

export function OutletHeroSection({
  outlet,
  isOrderingAllowed,
  serviceable,
}: OutletHeroSectionProps) {
  const { colors, isDark } = useLahmTheme();

  const imageUri = outlet.imageUrl?.trim() || null;
  const tagline = outlet.tagline?.trim() ?? '';
  const categoryLine =
    tagline.length > 0 ? `${outlet.category} • ${tagline}` : outlet.category;

  const metaParts = [
    isOrderingAllowed ? outlet.deliveryWindow?.trim() : null,
    outlet.locality.trim(),
  ].filter((part): part is string => Boolean(part && part.length > 0));
  const metaLine = metaParts.join(' • ');

  const statusText = !outlet.isOpen
    ? 'Closed'
    : outlet.orderingEnabled
      ? 'Open now'
      : 'Ordering paused';
  const showUnavailableBanner = !isOrderingAllowed;

  return (
    <View style={styles.container}>
      <View
        style={[
          styles.heroFrame,
          { backgroundColor: colors.surfaceContainerLow },
        ]}
      >
        {imageUri ? (
          <Image
            source={{ uri: imageUri }}
            contentFit="cover"
            transition={150}
            cachePolicy="memory-disk"
            accessibilityLabel={outlet.name}
            style={styles.heroImage}
          />
        ) : (
          <View style={styles.heroPlaceholder}>
            <Ionicons
              name="storefront-outline"
              size={32}
              color={colors.onSurfaceVariant}
            />
          </View>
        )}
      </View>

      <View style={styles.infoBlock}>
        <View style={styles.titleRow}>
          <LahmText
            variant="headlineLg"
            color="onSurface"
            accessibilityRole="header"
            style={styles.title}
          >
            {outlet.name}
          </LahmText>
          <View
            style={[
              styles.statusPill,
              { backgroundColor: colors.surfaceContainerLow },
            ]}
          >
            <LahmText
              variant="labelSm"
              color={
                isOrderingAllowed
                  ? isDark
                    ? 'primary'
                    : 'primaryHover'
                  : 'onSurfaceVariant'
              }
            >
              {statusText}
            </LahmText>
          </View>
        </View>

        <LahmText variant="bodyMd" color="onSurfaceVariant">
          {categoryLine}
        </LahmText>

        {metaLine.length > 0 ? (
          <LahmText variant="bodySm" color="onSurfaceVariant">
            {metaLine}
          </LahmText>
        ) : null}
      </View>

      {showUnavailableBanner ? (
        <LahmBanner
          tone="warning"
          title="Outlet currently unavailable for ordering"
          message={
            outlet.statusMessage?.trim() ||
            'You can browse items below, but ordering is paused until the outlet reopens.'
          }
          icon={
            <Ionicons name="time-outline" size={18} color={colors.warning} />
          }
        />
      ) : null}

      {serviceable === false ? (
        <LahmBanner
          tone="warning"
          title="Delivery unavailable in this area"
          message="You can still browse items below, but checkout is disabled for this address. Use the location selector in the header to pick another area."
          icon={
            <Ionicons
              name="alert-circle-outline"
              size={18}
              color={colors.warning}
            />
          }
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.gutterCard,
  },
  heroFrame: {
    width: '100%',
    aspectRatio: 16 / 9,
    borderRadius: radii.md,
    overflow: 'hidden',
  },
  heroImage: {
    width: '100%',
    height: '100%',
  },
  heroPlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoBlock: {
    gap: spacing.gutterXs,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.gutterSm,
  },
  title: {
    flex: 1,
    minWidth: 0,
  },
  statusPill: {
    marginTop: spacing.gutterXs,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: radii.full,
  },
});
