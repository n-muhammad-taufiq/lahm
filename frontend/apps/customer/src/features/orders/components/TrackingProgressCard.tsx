import { Ionicons } from '@expo/vector-icons';
import { layout, radii, spacing } from '@lahm/tokens';
import { LahmText, useLahmTheme } from '@lahm/ui';
import { StyleSheet, View } from 'react-native';
import type { DerivedTrackingVisualState } from '../types/tracking.types';

export type TrackingProgressCardProps = {
  visualState: DerivedTrackingVisualState;
};

const DELIVERY_STEPS = [
  { step: 1, label: 'Assigned' },
  { step: 2, label: 'Picked up' },
  { step: 3, label: 'On the way' },
  { step: 4, label: 'Delivered' },
] as const;

export function TrackingProgressCard({
  visualState,
}: TrackingProgressCardProps) {
  const { colors } = useLahmTheme();

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: colors.surfaceContainerLow },
      ]}
    >
      <View style={styles.copyBlock}>
        <LahmText
          variant="titleMd"
          color="onSurface"
          accessibilityLiveRegion="polite"
        >
          {visualState.heading}
        </LahmText>
        <LahmText variant="bodySm" color="onSurfaceVariant">
          {visualState.subtext}
        </LahmText>
      </View>

      {visualState.etaWindowText ? (
        <View
          style={[
            styles.etaBox,
            {
              backgroundColor: colors.surface,
              borderColor: colors.outlineVariant,
              borderWidth: layout.hairlineWidth,
            },
          ]}
        >
          <View style={styles.etaLeft}>
            <Ionicons
              name="time-outline"
              size={18}
              color={colors.primaryHover}
            />
            <LahmText variant="bodySm" color="onSurfaceVariant">
              Estimated arrival
            </LahmText>
          </View>

          <View style={styles.etaRight}>
            <LahmText variant="labelSm" color="onSurface" tabularNums>
              {visualState.etaWindowText}
            </LahmText>
            <LahmText variant="bodySm" color="onSurfaceVariant">
              (estimate)
            </LahmText>
          </View>
        </View>
      ) : null}

      <View
        accessibilityLabel={`Delivery progress step ${visualState.activeStep} of 4`}
        style={styles.stepperRow}
      >
        {DELIVERY_STEPS.map((entry) => {
          const isReached = entry.step <= visualState.activeStep;
          const isCurrent = entry.step === visualState.activeStep;

          return (
            <View key={entry.step} style={styles.stepColumn}>
              <View
                style={[
                  styles.stepBar,
                  {
                    backgroundColor: isReached
                      ? colors.primary
                      : colors.surfaceContainerHigh,
                  },
                ]}
              />
              <LahmText
                variant="labelSm"
                color={
                  isCurrent
                    ? 'primaryHover'
                    : isReached
                      ? 'onSurface'
                      : 'onSurfaceVariant'
                }
                numberOfLines={1}
              >
                {entry.label}
              </LahmText>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radii.md,
    padding: 14,
    gap: 12,
  },
  copyBlock: {
    gap: 2,
  },
  etaBox: {
    borderRadius: radii.default,
    paddingHorizontal: 12,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.gutterSm,
  },
  etaLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.gutterSm,
    flex: 1,
    minWidth: 0,
  },
  etaRight: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 4,
    flexShrink: 0,
  },
  stepperRow: {
    flexDirection: 'row',
    gap: 6,
    paddingTop: 2,
  },
  stepColumn: {
    flex: 1,
    gap: 4,
  },
  stepBar: {
    height: 6,
    borderRadius: radii.full,
  },
});
