import { Ionicons } from '@expo/vector-icons';
import { layout, radii, spacing } from '@lahm/tokens';
import { LahmText, useLahmTheme } from '@lahm/ui';
import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';
import { formatInrPrice } from '../../home/types/home.types';
import type { OrderDetailItemSnapshot } from '../types/orderDetail.types';

export type OrderItemsSectionProps = {
  items: OrderDetailItemSnapshot[];
};

function buildVariantCustomizationText(item: OrderDetailItemSnapshot): string | null {
  const parts: string[] = [];
  if (item.variantName && item.variantName.trim().length > 0) {
    parts.push(item.variantName.trim());
  }
  for (const custom of item.customizations) {
    if (custom.optionName.trim().length > 0) {
      parts.push(custom.optionName.trim());
    }
  }
  return parts.length > 0 ? parts.join(' • ') : null;
}

export function OrderItemsSection({ items }: OrderItemsSectionProps) {
  const { colors } = useLahmTheme();

  return (
    <View style={styles.section}>
      <LahmText variant="titleMd" color="onSurface" accessibilityRole="header">
        Ordered items
      </LahmText>

      <View
        style={[
          styles.listContainer,
          {
            borderTopColor: colors.outlineVariant,
            borderBottomColor: colors.outlineVariant,
            borderTopWidth: layout.hairlineWidth,
            borderBottomWidth: layout.hairlineWidth,
          },
        ]}
      >
        {items.map((item, index) => {
          const isLast = index === items.length - 1;
          const variantLine = buildVariantCustomizationText(item);
          const hasPartialAdjustment =
            item.fulfillableQuantity !== null &&
            item.fulfillableQuantity < item.quantity;

          return (
            <View
              key={item.id}
              style={[
                styles.itemRow,
                !isLast
                  ? {
                      borderBottomColor: colors.outlineVariant,
                      borderBottomWidth: layout.hairlineWidth,
                    }
                  : null,
              ]}
            >
              <View
                style={[
                  styles.thumbnailWrap,
                  { backgroundColor: colors.surfaceContainerLow },
                ]}
              >
                {item.imageUrl ? (
                  <Image
                    source={{ uri: item.imageUrl }}
                    recyclingKey={item.id}
                    cachePolicy="memory-disk"
                    style={styles.thumbnail}
                    contentFit="cover"
                    transition={150}
                  />
                ) : (
                  <Ionicons
                    name="bag-outline"
                    size={22}
                    color={colors.onSurfaceVariant}
                  />
                )}
              </View>

              <View style={styles.detailsColumn}>
                <View style={styles.titleRow}>
                  <LahmText
                    variant="titleMd"
                    color="onSurface"
                    style={styles.productTitle}
                  >
                    {item.productName}
                  </LahmText>
                  <LahmText
                    variant="titleMd"
                    color="onSurface"
                    tabularNums
                    style={styles.lineTotal}
                  >
                    {formatInrPrice(item.lineTotal)}
                  </LahmText>
                </View>

                {variantLine ? (
                  <LahmText variant="bodySm" color="onSurfaceVariant">
                    {variantLine}
                  </LahmText>
                ) : null}

                <LahmText variant="bodySm" color="onSurfaceVariant" tabularNums>
                  {`${item.quantity} × ${formatInrPrice(item.unitPrice)}`}
                </LahmText>

                {hasPartialAdjustment ? (
                  <LahmText variant="bodySm" color="warning">
                    {`Adjusted quantity: ${item.fulfillableQuantity} of ${item.quantity} available`}
                  </LahmText>
                ) : null}
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: spacing.gutterSm,
  },
  listContainer: {
    flexDirection: 'column',
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    paddingVertical: 12,
  },
  thumbnailWrap: {
    width: 64,
    height: 64,
    borderRadius: radii.default,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  thumbnail: {
    width: '100%',
    height: '100%',
  },
  detailsColumn: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.gutterSm,
  },
  productTitle: {
    flex: 1,
  },
  lineTotal: {
    flexShrink: 0,
  },
});
