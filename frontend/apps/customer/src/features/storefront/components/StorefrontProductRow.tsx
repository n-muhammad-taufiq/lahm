import { Ionicons } from '@expo/vector-icons';
import { layout, radii, spacing } from '@lahm/tokens';
import { LahmText, useLahmTheme } from '@lahm/ui';
import { Image } from 'expo-image';
import { memo, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { formatInrPrice } from '../../home/types/home.types';
import {
  formatOrderQuantity,
  type StorefrontProduct,
} from '../types/storefront.types';

export type StorefrontProductRowProps = {
  product: StorefrontProduct;
  quantity: number;
  isOrderingAllowed: boolean;
  isPending: boolean;
  isOffline: boolean;
  showTopBorder: boolean;
  showBottomBorder: boolean;
  onSelectCustomizable: (product: StorefrontProduct) => void;
  onAdjustQuantity: (
    product: StorefrontProduct,
    direction: 'increment' | 'decrement',
  ) => void;
};

function StorefrontProductRowComponent({
  product,
  quantity,
  isOrderingAllowed,
  isPending,
  isOffline,
  showTopBorder,
  showBottomBorder,
  onSelectCustomizable,
  onAdjustQuantity,
}: StorefrontProductRowProps) {
  const { colors, isDark } = useLahmTheme();
  const [titlePressed, setTitlePressed] = useState(false);
  const [selectPressed, setSelectPressed] = useState(false);
  const [addPressed, setAddPressed] = useState(false);
  const [decPressed, setDecPressed] = useState(false);
  const [incPressed, setIncPressed] = useState(false);

  const imageUri = product.imageUrl?.trim() || null;
  const description = product.description?.trim() ?? '';
  const priceLabel = formatInrPrice(product.price);
  const accentTextColor = isDark ? 'primary' : 'primaryHover';

  // Revised SRS: cart controls stay enabled offline so taps show an error & queue nothing.
  const isOrderControlDisabled = (!isOrderingAllowed && !isOffline) || isPending;

  const availabilityLabel = !product.isAvailable
    ? '• Unavailable'
    : product.isCustomizable
      ? `• ${product.availabilityLabel?.trim() || 'Customizable'}`
      : 'Available';

  return (
    <View
      style={[
        styles.row,
        {
          borderTopColor: colors.outlineVariant,
          borderTopWidth: showTopBorder ? layout.hairlineWidth : 0,
          borderBottomColor: colors.outlineVariant,
          borderBottomWidth: showBottomBorder ? layout.hairlineWidth : 0,
        },
      ]}
    >
      <View style={styles.copy}>
        {product.isCustomizable && product.isAvailable ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Select options for ${product.name}`}
            hitSlop={4}
            onPress={() => onSelectCustomizable(product)}
            onPressIn={() => setTitlePressed(true)}
            onPressOut={() => setTitlePressed(false)}
            style={titlePressed ? styles.pressed : undefined}
          >
            <LahmText variant="titleMd" color="onSurface">
              {product.name}
            </LahmText>
          </Pressable>
        ) : (
          <LahmText
            variant="titleMd"
            color={product.isAvailable ? 'onSurface' : 'onSurfaceVariant'}
          >
            {product.name}
          </LahmText>
        )}

        {description.length > 0 ? (
          <LahmText variant="bodySm" color="onSurfaceVariant">
            {description}
          </LahmText>
        ) : null}

        <View style={styles.priceRow}>
          <LahmText
            variant="titleMd"
            color={product.isAvailable ? 'onSurface' : 'onSurfaceVariant'}
            tabularNums
          >
            {priceLabel}
          </LahmText>
          <LahmText
            variant={product.isAvailable ? 'bodySm' : 'labelSm'}
            color={
              product.isAvailable && !product.isCustomizable
                ? accentTextColor
                : 'onSurfaceVariant'
            }
          >
            {availabilityLabel}
          </LahmText>
        </View>
      </View>

      <View style={styles.actionColumn}>
        <View
          style={[
            styles.thumbnailFrame,
            {
              backgroundColor: colors.surfaceContainerLow,
              opacity: product.isAvailable ? 1 : 0.6,
            },
          ]}
        >
          {imageUri ? (
            <Image
              source={{ uri: imageUri }}
              recyclingKey={product.id}
              contentFit="cover"
              transition={120}
              cachePolicy="memory-disk"
              accessibilityLabel={product.name}
              style={styles.thumbnail}
            />
          ) : (
            <View style={styles.thumbnailPlaceholder}>
              <Ionicons
                name="image-outline"
                size={22}
                color={colors.onSurfaceVariant}
              />
            </View>
          )}
        </View>

        {!product.isAvailable ? (
          <View
            accessibilityRole="text"
            accessibilityLabel={`${product.name} is unavailable`}
            style={[
              styles.unavailablePill,
              { backgroundColor: colors.surfaceContainer },
            ]}
          >
            <LahmText variant="labelSm" color="onSurfaceVariant">
              Unavailable
            </LahmText>
          </View>
        ) : product.isCustomizable ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Select options for ${product.name}`}
            hitSlop={4}
            onPress={() => onSelectCustomizable(product)}
            onPressIn={() => setSelectPressed(true)}
            onPressOut={() => setSelectPressed(false)}
            style={[
              styles.outlinedButton,
              {
                backgroundColor: selectPressed
                  ? colors.surfaceContainerLow
                  : colors.surface,
                borderColor: colors.outlineVariant,
              },
            ]}
          >
            <LahmText variant="labelSm" color={accentTextColor}>
              Select
            </LahmText>
          </Pressable>
        ) : quantity <= 0 ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Add ${product.name} to cart`}
            accessibilityState={{
              disabled: isOrderControlDisabled,
              busy: isPending,
            }}
            disabled={isOrderControlDisabled}
            hitSlop={4}
            onPress={() => onAdjustQuantity(product, 'increment')}
            onPressIn={() => setAddPressed(true)}
            onPressOut={() => setAddPressed(false)}
            style={[
              styles.outlinedButton,
              {
                backgroundColor:
                  !isOrderingAllowed && !isOffline
                    ? colors.surfaceContainer
                    : addPressed
                      ? colors.surfaceContainerLow
                      : colors.surface,
                borderColor:
                  !isOrderingAllowed && !isOffline
                    ? 'transparent'
                    : colors.outlineVariant,
              },
            ]}
          >
            {isPending ? (
              <ActivityIndicator size="small" color={colors[accentTextColor]} />
            ) : (
              <LahmText
                variant="labelSm"
                color={
                  !isOrderingAllowed && !isOffline
                    ? 'onSurfaceVariant'
                    : accentTextColor
                }
              >
                Add
              </LahmText>
            )}
          </Pressable>
        ) : (
          <View
            accessibilityState={{
              busy: isPending,
              disabled: isOrderControlDisabled,
            }}
            style={[
              styles.stepper,
              {
                backgroundColor:
                  !isOrderingAllowed && !isOffline
                    ? colors.surfaceContainer
                    : colors.primary,
              },
            ]}
          >
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Decrease quantity of ${product.name}`}
              accessibilityState={{
                disabled: isOrderControlDisabled,
                busy: isPending,
              }}
              disabled={isOrderControlDisabled}
              hitSlop={{ top: 4, bottom: 4, left: 6, right: 2 }}
              onPress={() => onAdjustQuantity(product, 'decrement')}
              onPressIn={() => setDecPressed(true)}
              onPressOut={() => setDecPressed(false)}
              style={[
                styles.stepperButton,
                decPressed ? styles.pressed : undefined,
              ]}
            >
              <Ionicons
                name="remove"
                size={16}
                color={
                  !isOrderingAllowed && !isOffline
                    ? colors.onSurfaceVariant
                    : colors.onPrimary
                }
              />
            </Pressable>

            <View style={styles.qtyCenter}>
              {isPending ? (
                <ActivityIndicator size="small" color={colors.onPrimary} />
              ) : (
                <LahmText
                  variant="labelSm"
                  color={
                    !isOrderingAllowed && !isOffline
                      ? 'onSurfaceVariant'
                      : 'onPrimary'
                  }
                  tabularNums
                >
                  {formatOrderQuantity(quantity)}
                </LahmText>
              )}
            </View>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Increase quantity of ${product.name}`}
              accessibilityState={{
                disabled: isOrderControlDisabled,
                busy: isPending,
              }}
              disabled={isOrderControlDisabled}
              hitSlop={{ top: 4, bottom: 4, left: 2, right: 6 }}
              onPress={() => onAdjustQuantity(product, 'increment')}
              onPressIn={() => setIncPressed(true)}
              onPressOut={() => setIncPressed(false)}
              style={[
                styles.stepperButton,
                incPressed ? styles.pressed : undefined,
              ]}
            >
              <Ionicons
                name="add"
                size={16}
                color={
                  !isOrderingAllowed && !isOffline
                    ? colors.onSurfaceVariant
                    : colors.onPrimary
                }
              />
            </Pressable>
          </View>
        )}
      </View>
    </View>
  );
}

export const StorefrontProductRow = memo(StorefrontProductRowComponent);

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.gutterCard,
    paddingVertical: 14,
  },
  copy: {
    flex: 1,
    minWidth: 0,
    gap: spacing.gutterXs,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing.gutterSm,
    marginTop: 2,
  },
  actionColumn: {
    width: 96,
    alignItems: 'center',
    gap: spacing.gutterSm,
  },
  thumbnailFrame: {
    width: 80,
    height: 80,
    borderRadius: radii.default,
    overflow: 'hidden',
  },
  thumbnail: {
    width: '100%',
    height: '100%',
  },
  thumbnailPlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  outlinedButton: {
    minWidth: 80,
    height: 36,
    paddingHorizontal: spacing.gutterCard,
    borderRadius: radii.default,
    borderWidth: layout.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  unavailablePill: {
    minWidth: 80,
    height: 36,
    paddingHorizontal: spacing.gutterSm,
    borderRadius: radii.default,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepper: {
    width: 96,
    height: 36,
    borderRadius: radii.default,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  stepperButton: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyCenter: {
    minWidth: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.72,
  },
});
