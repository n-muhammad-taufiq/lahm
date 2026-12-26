import { Ionicons } from '@expo/vector-icons';
import { layout, radii, spacing } from '@lahm/tokens';
import { LahmButton, LahmText, useLahmTheme } from '@lahm/ui';
import { Image } from 'expo-image';
import { memo, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { formatInrPrice } from '../../home/types/home.types';
import { formatOrderQuantity } from '../../storefront/types/storefront.types';
import type { DisplayCartItem } from '../types/cart.types';

export type CartItemRowProps = {
  item: DisplayCartItem;
  isPending: boolean;
  isBusyGlobal: boolean;
  isOffline: boolean;
  showBottomBorder: boolean;
  onIncrement: (item: DisplayCartItem) => void;
  onDecrement: (item: DisplayCartItem) => void;
  onRemove: (item: DisplayCartItem) => void;
  onAcknowledgePrice: (item: DisplayCartItem) => void;
};

function CartItemRowComponent({
  item,
  isPending,
  isBusyGlobal,
  isOffline,
  showBottomBorder,
  onIncrement,
  onDecrement,
  onRemove,
  onAcknowledgePrice,
}: CartItemRowProps) {
  const { colors, isDark } = useLahmTheme();
  const [trashPressed, setTrashPressed] = useState(false);
  const [decPressed, setDecPressed] = useState(false);
  const [incPressed, setIncPressed] = useState(false);
  const [removePillPressed, setRemovePillPressed] = useState(false);

  const imageUri = item.imageUrl?.trim() || null;
  const accentTextColor = isDark ? 'primary' : 'primaryHover';

  // Revised SRS: controls remain interactive offline so taps show error & queue nothing.
  const isStepperDisabled = !isOffline && (isPending || isBusyGlobal);
  const isRemoveDisabled = !isOffline && isBusyGlobal;

  const variantMeta = item.variantLabel?.trim()
    ? `${item.variantLabel.trim()} • ${formatInrPrice(item.unitPrice)}`
    : `${formatInrPrice(item.unitPrice)} each`;

  return (
    <View
      style={[
        styles.row,
        {
          borderTopColor: colors.outlineVariant,
          borderBottomColor: colors.outlineVariant,
          borderBottomWidth: showBottomBorder ? layout.hairlineWidth : 0,
        },
      ]}
    >
      <View
        style={[
          styles.thumbnailFrame,
          {
            backgroundColor: colors.surfaceContainerLow,
            opacity: item.isAvailable ? 1 : 0.6,
          },
        ]}
      >
        {imageUri ? (
          <Image
            source={{ uri: imageUri }}
            recyclingKey={item.key}
            contentFit="cover"
            transition={120}
            cachePolicy="memory-disk"
            accessibilityLabel={item.name}
            style={styles.thumbnail}
          />
        ) : (
          <View style={styles.placeholder}>
            <Ionicons
              name="image-outline"
              size={20}
              color={colors.onSurfaceVariant}
            />
          </View>
        )}
      </View>

      <View style={styles.content}>
        <View style={styles.topRow}>
          <LahmText
            variant="titleMd"
            color={item.isAvailable ? 'onSurface' : 'onSurfaceVariant'}
            style={styles.title}
          >
            {item.name}
          </LahmText>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Remove ${item.name}`}
            accessibilityState={{ disabled: isRemoveDisabled }}
            disabled={isRemoveDisabled}
            hitSlop={6}
            onPress={() => onRemove(item)}
            onPressIn={() => setTrashPressed(true)}
            onPressOut={() => setTrashPressed(false)}
            style={[
              styles.trashButton,
              {
                backgroundColor: trashPressed
                  ? colors.surfaceContainerLow
                  : 'transparent',
              },
            ]}
          >
            <Ionicons
              name="trash-outline"
              size={18}
              color={trashPressed ? colors.error : colors.onSurfaceVariant}
            />
          </Pressable>
        </View>

        {item.isAvailable ? (
          <>
            <LahmText variant="bodySm" color="onSurfaceVariant" tabularNums>
              {variantMeta}
            </LahmText>

            <View style={styles.bottomRow}>
              <LahmText variant="titleMd" color="onSurface" tabularNums>
                {formatInrPrice(item.lineTotal)}
              </LahmText>

              <View
                accessibilityState={{ busy: isPending }}
                style={[
                  styles.stepper,
                  {
                    backgroundColor: colors.surfaceContainerLow,
                    borderColor: colors.outlineVariant,
                  },
                ]}
              >
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Decrease quantity of ${item.name}`}
                  accessibilityState={{
                    disabled: isStepperDisabled,
                    busy: isPending,
                  }}
                  disabled={isStepperDisabled}
                  hitSlop={{ top: 4, bottom: 4, left: 6, right: 2 }}
                  onPress={() => onDecrement(item)}
                  onPressIn={() => setDecPressed(true)}
                  onPressOut={() => setDecPressed(false)}
                  style={[
                    styles.stepperButton,
                    {
                      backgroundColor: decPressed
                        ? colors.surfaceContainer
                        : 'transparent',
                    },
                  ]}
                >
                  <Ionicons name="remove" size={16} color={colors.onSurface} />
                </Pressable>

                <View style={styles.qtyWrap}>
                  {isPending ? (
                    <ActivityIndicator
                      size="small"
                      color={colors[accentTextColor]}
                    />
                  ) : (
                    <LahmText
                      variant="labelSm"
                      color="onSurface"
                      tabularNums
                      maxFontSizeMultiplier={1.35}
                    >
                      {formatOrderQuantity(item.quantity)}
                    </LahmText>
                  )}
                </View>

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Increase quantity of ${item.name}`}
                  accessibilityState={{
                    disabled: isStepperDisabled,
                    busy: isPending,
                  }}
                  disabled={isStepperDisabled}
                  hitSlop={{ top: 4, bottom: 4, left: 2, right: 6 }}
                  onPress={() => onIncrement(item)}
                  onPressIn={() => setIncPressed(true)}
                  onPressOut={() => setIncPressed(false)}
                  style={[
                    styles.stepperButton,
                    {
                      backgroundColor: incPressed
                        ? colors.surfaceContainer
                        : 'transparent',
                    },
                  ]}
                >
                  <Ionicons
                    name="add"
                    size={16}
                    color={colors[accentTextColor]}
                  />
                </Pressable>
              </View>
            </View>

            {item.stockShortage && item.shortageMessage ? (
              <LahmText
                variant="labelSm"
                color="warning"
                accessibilityLiveRegion="polite"
                style={styles.inlineWarning}
              >
                {item.shortageMessage}
              </LahmText>
            ) : null}

            {item.requiresPriceAck && item.previousPrice !== null ? (
              <View
                style={[
                  styles.priceNotice,
                  {
                    backgroundColor: colors.surfaceContainerLow,
                    borderColor: colors.warning,
                  },
                ]}
              >
                <LahmText variant="bodySm" color="onSurface" tabularNums>
                  {`Price increased from ${formatInrPrice(item.previousPrice)} to ${formatInrPrice(item.unitPrice)}.`}
                </LahmText>
                <LahmButton
                  variant="secondary"
                  label="Acknowledge price change"
                  loading={isPending}
                  disabled={!isOffline && isBusyGlobal}
                  onPress={() => onAcknowledgePrice(item)}
                />
              </View>
            ) : null}
          </>
        ) : (
          <>
            <LahmText variant="labelSm" color="error">
              Currently unavailable • Excluded from total
            </LahmText>
            <View style={styles.bottomRow}>
              <LahmText
                variant="bodySm"
                color="onSurfaceVariant"
                tabularNums
                style={styles.strikethrough}
              >
                {formatInrPrice(item.unitPrice)}
              </LahmText>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Remove unavailable item ${item.name}`}
                accessibilityState={{ disabled: isRemoveDisabled }}
                disabled={isRemoveDisabled}
                hitSlop={4}
                onPress={() => onRemove(item)}
                onPressIn={() => setRemovePillPressed(true)}
                onPressOut={() => setRemovePillPressed(false)}
                style={[
                  styles.removePill,
                  {
                    backgroundColor: removePillPressed
                      ? colors.surfaceContainer
                      : colors.surfaceContainerLow,
                  },
                ]}
              >
                <LahmText
                  variant="labelSm"
                  color="onSurface"
                  maxFontSizeMultiplier={1.35}
                >
                  Remove
                </LahmText>
              </Pressable>
            </View>
          </>
        )}
      </View>
    </View>
  );
}

export const CartItemRow = memo(CartItemRowComponent);

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.gutterCard,
    paddingVertical: 12,
    borderTopWidth: layout.hairlineWidth,
  },
  thumbnailFrame: {
    width: 64,
    height: 64,
    borderRadius: radii.default,
    overflow: 'hidden',
  },
  thumbnail: {
    width: '100%',
    height: '100%',
  },
  placeholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.gutterSm,
  },
  title: {
    flex: 1,
    minWidth: 0,
  },
  trashButton: {
    width: 34,
    height: 34,
    marginTop: -4,
    marginRight: -4,
    borderRadius: radii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.gutterSm,
    marginTop: 6,
  },
  stepper: {
    minWidth: 98,
    minHeight: 36,
    borderRadius: radii.default,
    borderWidth: layout.hairlineWidth,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  stepperButton: {
    width: 36,
    height: 36,
    borderRadius: radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyWrap: {
    minWidth: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inlineWarning: {
    marginTop: spacing.gutterXs,
  },
  priceNotice: {
    marginTop: spacing.gutterSm,
    padding: spacing.gutterSm,
    borderRadius: radii.default,
    borderWidth: layout.hairlineWidth,
    gap: spacing.gutterSm,
  },
  strikethrough: {
    textDecorationLine: 'line-through',
  },
  removePill: {
    minHeight: 36,
    paddingHorizontal: spacing.gutterCard,
    borderRadius: radii.default,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
