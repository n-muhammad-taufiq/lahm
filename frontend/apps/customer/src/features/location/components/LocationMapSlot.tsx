import { Ionicons } from '@expo/vector-icons';
import { layout, radii, spacing } from '@lahm/tokens';
import { LahmText, useLahmTheme } from '@lahm/ui';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { formatCoordinates, type LocationCoordinates } from '../types/location.types';

export type LocationMapSlotProps = {
  coordinates: LocationCoordinates | null;
  onRecenter?: () => void;
};

/**
 * Provider-neutral map selector slot.
 * Maps/geocoding vendor is TBD in API Design §8 — never draw a fake street grid.
 */
export function LocationMapSlot({ coordinates, onRecenter }: LocationMapSlotProps) {
  const { colors } = useLahmTheme();
  const [recenterPressed, setRecenterPressed] = useState(false);
  const hasCoordinates = coordinates !== null;

  return (
    <View
      accessible
      accessibilityLabel={
        hasCoordinates
          ? `Interactive map unavailable. GPS coordinates detected: ${formatCoordinates(coordinates)}`
          : 'Interactive map preview unavailable until the map provider is configured.'
      }
      style={[
        styles.container,
        {
          backgroundColor: colors.surfaceContainerLow,
          borderColor: colors.outlineVariant,
        },
      ]}
    >
      <View
        style={[
          styles.pill,
          {
            backgroundColor: colors.surface,
            borderColor: colors.outlineVariant,
          },
        ]}
      >
        <Ionicons
          name={hasCoordinates ? 'location' : 'map-outline'}
          size={14}
          color={colors.primary}
        />
        <LahmText variant="labelSm" color="onSurface" maxFontSizeMultiplier={1.2}>
          {hasCoordinates ? 'GPS coordinates captured' : 'Map preview unavailable'}
        </LahmText>
      </View>

      <View style={styles.centerContent}>
        <Ionicons
          name={hasCoordinates ? 'location' : 'map-outline'}
          size={hasCoordinates ? 34 : 28}
          color={hasCoordinates ? colors.primary : colors.secondaryText}
        />
        {hasCoordinates ? (
          <View style={styles.coordsBlock}>
            <LahmText variant="monoMd" color="onSurface" tabularNums style={styles.centered}>
              {formatCoordinates(coordinates)}
            </LahmText>
            <LahmText variant="bodySm" color="onSurfaceVariant" style={styles.centered}>
              Interactive pin dragging arrives once the map provider is connected.
            </LahmText>
          </View>
        ) : (
          <LahmText variant="bodySm" color="onSurfaceVariant" style={styles.emptyNote}>
            Use your current GPS location above or pick a saved address below.
          </LahmText>
        )}
      </View>

      {hasCoordinates && onRecenter ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Refresh current GPS location"
          onPress={onRecenter}
          onPressIn={() => setRecenterPressed(true)}
          onPressOut={() => setRecenterPressed(false)}
          style={[
            styles.recenterButton,
            {
              backgroundColor: recenterPressed
                ? colors.surfaceContainerLow
                : colors.surface,
              borderColor: colors.outlineVariant,
            },
          ]}
        >
          <Ionicons name="locate" size={18} color={colors.primary} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    height: 224,
    borderRadius: radii.md,
    borderWidth: layout.hairlineWidth,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.gutterLg,
  },
  pill: {
    position: 'absolute',
    top: 10,
    left: 10,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radii.full,
    borderWidth: layout.hairlineWidth,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  centerContent: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.gutterSm,
  },
  coordsBlock: {
    alignItems: 'center',
    gap: spacing.gutterXs,
    maxWidth: 260,
  },
  centered: {
    textAlign: 'center',
  },
  emptyNote: {
    textAlign: 'center',
    maxWidth: 240,
  },
  recenterButton: {
    position: 'absolute',
    right: 10,
    bottom: 10,
    width: layout.minTouchTarget,
    height: layout.minTouchTarget,
    borderRadius: radii.full,
    borderWidth: layout.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
