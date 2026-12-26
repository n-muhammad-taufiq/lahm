import { Ionicons } from '@expo/vector-icons';
import { layout, radii, spacing } from '@lahm/tokens';
import { LahmText, useLahmTheme } from '@lahm/ui';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import {
  formatTrackingCoordinates,
  type DeliveryTrackingSnapshot,
  type DerivedTrackingVisualState,
  type TrackingCoordinates,
} from '../types/tracking.types';

export type TrackingMapAdapterProps = {
  partnerName: string | null;
  partnerCoordinates: TrackingCoordinates | null;
  destinationLabel: string | null;
  destinationCoordinates: TrackingCoordinates | null;
  showCustomerRoute: boolean;
  isStale: boolean;
};

export type TrackingMapSlotProps = {
  snapshot: DeliveryTrackingSnapshot;
  visualState: DerivedTrackingVisualState;
  renderMap?: (props: TrackingMapAdapterProps) => ReactNode;
};

/**
 * Provider-neutral tracking map canvas matching LocationMapSlot precedent.
 * Maps/routing vendor is unresolved in API Design §8 — never draw fake SVG streets.
 */
export function TrackingMapSlot({
  snapshot,
  visualState,
  renderMap,
}: TrackingMapSlotProps) {
  const { colors } = useLahmTheme();

  const partnerName = snapshot.partner?.displayName ?? null;
  const partnerCoords = snapshot.partnerLocation?.coordinates ?? null;

  const pillIconName = (() => {
    switch (visualState.freshnessIcon) {
      case 'radio':
        return 'radio-outline' as const;
      case 'sync':
        return 'sync-outline' as const;
      case 'time':
        return 'time-outline' as const;
      case 'checkmark-circle':
        return 'checkmark-circle' as const;
      case 'locate':
      default:
        return 'locate-outline' as const;
    }
  })();

  const pillIconColor = visualState.isStale
    ? colors.warning
    : visualState.freshnessIcon === 'locate'
      ? colors.onSurfaceVariant
      : colors.primaryHover;

  const mapAdapterBody = renderMap
    ? renderMap({
        partnerName,
        partnerCoordinates: visualState.isPrePickup ? null : partnerCoords,
        destinationLabel: snapshot.destinationLabel,
        destinationCoordinates: snapshot.destinationCoordinates,
        showCustomerRoute: visualState.showCustomerRoute,
        isStale: visualState.isStale,
      })
    : null;

  return (
    <View
      accessible
      accessibilityLabel={`Live delivery map frame. ${visualState.freshnessText}. Destination: ${snapshot.destinationFormattedAddress}`}
      style={[
        styles.container,
        {
          backgroundColor: colors.surfaceContainerLow,
          borderColor: colors.outlineVariant,
        },
      ]}
    >
      {mapAdapterBody ?? (
        <View style={styles.centerContent}>
          {visualState.stage === 'delivered' ? (
            <>
              <View
                style={[
                  styles.centerIconCircle,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.outlineVariant,
                  },
                ]}
              >
                <Ionicons
                  name="checkmark-circle"
                  size={28}
                  color={colors.success}
                />
              </View>
              <LahmText
                variant="titleMd"
                color="onSurface"
                style={styles.centeredText}
              >
                {`Delivered to ${snapshot.destinationLabel ?? 'customer address'}`}
              </LahmText>
            </>
          ) : visualState.stage === 'cancelled' ? (
            <>
              <View
                style={[
                  styles.centerIconCircle,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.outlineVariant,
                  },
                ]}
              >
                <Ionicons
                  name="close-circle-outline"
                  size={28}
                  color={colors.onSurfaceVariant}
                />
              </View>
              <LahmText
                variant="bodyMd"
                color="onSurfaceVariant"
                style={styles.centeredText}
              >
                Tracking stopped because this order is closed.
              </LahmText>
            </>
          ) : visualState.isPrePickup ? (
            <>
              <View
                style={[
                  styles.centerIconCircle,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.outlineVariant,
                  },
                ]}
              >
                <Ionicons
                  name={
                    visualState.stage === 'assigned'
                      ? 'bicycle-outline'
                      : 'storefront-outline'
                  }
                  size={24}
                  color={colors.primary}
                />
              </View>
              <LahmText
                variant="titleMd"
                color="onSurface"
                style={styles.centeredText}
              >
                {visualState.stage === 'assigned' && partnerName
                  ? `${partnerName} → ${snapshot.outletName}`
                  : snapshot.outletName}
              </LahmText>
              <LahmText
                variant="bodySm"
                color="onSurfaceVariant"
                style={styles.centeredText}
              >
                {visualState.stage === 'assigned'
                  ? 'Partner is travelling to the outlet for pickup.'
                  : 'Waiting for outlet dispatch and partner assignment.'}
              </LahmText>
            </>
          ) : (
            <>
              <View
                style={[
                  styles.centerIconCircle,
                  {
                    backgroundColor: visualState.isStale
                      ? colors.surfaceContainerHigh
                      : colors.primary,
                    borderColor: colors.surface,
                  },
                ]}
              >
                <Ionicons
                  name="bicycle-outline"
                  size={24}
                  color={
                    visualState.isStale
                      ? colors.onSurfaceVariant
                      : colors.onPrimary
                  }
                />
              </View>

              <LahmText
                variant="titleMd"
                color="onSurface"
                style={styles.centeredText}
              >
                {visualState.isStale
                  ? 'Last known position'
                  : partnerName ?? 'Delivery partner en route'}
              </LahmText>

              {partnerCoords && visualState.showPartnerPosition ? (
                <LahmText
                  variant="monoMd"
                  color="onSurfaceVariant"
                  tabularNums
                  style={styles.centeredText}
                >
                  {formatTrackingCoordinates(partnerCoords)}
                </LahmText>
              ) : null}

              <LahmText
                variant="bodySm"
                color="onSurfaceVariant"
                style={styles.centeredNote}
              >
                Interactive street map arrives once the map provider is connected.
              </LahmText>
            </>
          )}
        </View>
      )}

      {/* Top-left Freshness Pill */}
      <View
        accessibilityLiveRegion="polite"
        style={[
          styles.topPill,
          {
            backgroundColor: colors.surface,
            borderColor: colors.outlineVariant,
          },
        ]}
      >
        <Ionicons name={pillIconName} size={14} color={pillIconColor} />
        <LahmText
          variant="labelSm"
          color="onSurface"
          maxFontSizeMultiplier={1.2}
        >
          {visualState.freshnessText}
        </LahmText>
      </View>

      {/* Bottom Overlay for Pre-Pickup / Waiting GPS OR Bottom Destination Chip */}
      {visualState.showNoGpsOverlay && visualState.stage === 'assigned' ? (
        <View
          style={[
            styles.noGpsOverlay,
            {
              backgroundColor: colors.surface,
              borderColor: colors.outlineVariant,
            },
          ]}
        >
          <Ionicons
            name="locate-outline"
            size={18}
            color={colors.primaryHover}
          />
          <LahmText
            variant="bodySm"
            color="onSurfaceVariant"
            style={styles.overlayCopy}
          >
            Partner assigned. Live map pin will appear once location sharing starts.
          </LahmText>
        </View>
      ) : (
        <View
          style={[
            styles.destChip,
            {
              backgroundColor: colors.surface,
              borderColor: colors.outlineVariant,
            },
          ]}
        >
          <Ionicons
            name="location-sharp"
            size={14}
            color={colors.primaryHover}
          />
          <LahmText
            variant="bodySm"
            color="onSurface"
            numberOfLines={1}
            style={styles.destText}
          >
            {snapshot.destinationFormattedAddress}
          </LahmText>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    height: 300,
    borderRadius: radii.md,
    borderWidth: layout.hairlineWidth,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.gutterLg,
  },
  centerContent: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    maxWidth: 270,
  },
  centerIconCircle: {
    width: 48,
    height: 48,
    borderRadius: radii.full,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  centeredText: {
    textAlign: 'center',
  },
  centeredNote: {
    textAlign: 'center',
    marginTop: 2,
  },
  topPill: {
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
  noGpsOverlay: {
    position: 'absolute',
    left: 12,
    right: 12,
    bottom: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: radii.md,
    borderWidth: layout.hairlineWidth,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.gutterSm,
  },
  overlayCopy: {
    flex: 1,
  },
  destChip: {
    position: 'absolute',
    left: 10,
    bottom: 10,
    maxWidth: '88%',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radii.default,
    borderWidth: layout.hairlineWidth,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  destText: {
    flexShrink: 1,
  },
});
