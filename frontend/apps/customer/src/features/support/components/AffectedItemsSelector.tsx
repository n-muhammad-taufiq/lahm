import { Ionicons } from '@expo/vector-icons';
import { layout, radii, spacing } from '@lahm/tokens';
import { LahmText, useLahmTheme } from '@lahm/ui';
import { Image } from 'expo-image';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { formatInrPrice } from '../../home/types/home.types';
import {
  formatOrderReference,
  type CustomerOrderListItem,
} from '../../orders/types/myOrders.types';
import type {
  CustomerOrderDetail,
  OrderDetailItemSnapshot,
} from '../../orders/types/orderDetail.types';
import type { ReportFlowMode } from '../types/reportIssue.types';

export type AffectedItemsSelectorProps = {
  flow: Exclude<ReportFlowMode, 'general'>;
  routeOrderId: string | null;
  eligibleOrders: CustomerOrderListItem[];
  orderDetail: CustomerOrderDetail | null;
  itemQuantities: Record<string, number>;
  clothingAttemptCount: number;
  clothingMaxAttempts: number;
  validationError?: string;
  onSelectOrder: (orderId: string) => void;
  onToggleItem: (itemId: string) => void;
  onAdjustQuantity: (itemId: string, delta: number, maxQuantity: number) => void;
};

type ItemOptionCardProps = {
  item: OrderDetailItemSnapshot;
  outletName: string;
  flow: Exclude<ReportFlowMode, 'general'>;
  selectedQty: number;
  clothingAttemptCount: number;
  clothingMaxAttempts: number;
  onToggle: () => void;
  onAdjustQty: (delta: number) => void;
};

function ItemOptionCard({
  item,
  outletName,
  flow,
  selectedQty,
  clothingAttemptCount,
  clothingMaxAttempts,
  onToggle,
  onAdjustQty,
}: ItemOptionCardProps) {
  const { colors } = useLahmTheme();
  const [pressed, setPressed] = useState(false);

  const isSelected = selectedQty > 0;
  const displayQty = isSelected ? selectedQty : item.quantity;
  const priceText = formatInrPrice(item.lineTotal);
  const subtitleBase = `Qty ${displayQty} • ${priceText} • ${outletName}`;
  const subtitle =
    flow === 'clothing'
      ? `${subtitleBase} • Attempt ${clothingAttemptCount} of ${clothingMaxAttempts}`
      : subtitleBase;

  return (
    <View
      style={[
        styles.itemCard,
        {
          backgroundColor: pressed
            ? colors.surfaceContainer
            : colors.surfaceContainerLow,
          borderColor: isSelected ? colors.primary : colors.outlineVariant,
          borderWidth: isSelected ? 1.5 : layout.hairlineWidth,
        },
      ]}
    >
      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked: isSelected }}
        accessibilityLabel={`${item.productName}, ${subtitle}`}
        onPress={onToggle}
        onPressIn={() => setPressed(true)}
        onPressOut={() => setPressed(false)}
        style={styles.itemCardPressable}
      >
        <View
          style={[
            styles.thumbWrap,
            { backgroundColor: colors.surface },
          ]}
        >
          {item.imageUrl ? (
            <Image
              source={{ uri: item.imageUrl }}
              style={styles.thumbImage}
              contentFit="cover"
              transition={150}
            />
          ) : (
            <Ionicons
              name="bag-outline"
              size={20}
              color={colors.onSurfaceVariant}
            />
          )}
        </View>

        <View style={styles.itemCopy}>
          <LahmText variant="titleMd" color="onSurface" numberOfLines={1}>
            {item.productName}
          </LahmText>
          <LahmText
            variant="bodySm"
            color="onSurfaceVariant"
            tabularNums
            numberOfLines={1}
          >
            {subtitle}
          </LahmText>
        </View>

        <Ionicons
          name={isSelected ? 'checkmark-circle' : 'ellipse-outline'}
          size={22}
          color={isSelected ? colors.primary : colors.outlineVariant}
        />
      </Pressable>

      {flow === 'clothing' && isSelected && item.quantity > 1 ? (
        <View
          style={[
            styles.qtyRow,
            {
              borderTopColor: colors.outlineVariant,
              borderTopWidth: layout.hairlineWidth,
            },
          ]}
        >
          <LahmText variant="bodySm" color="onSurfaceVariant">
            Return quantity (max {item.quantity})
          </LahmText>
          <View style={styles.qtyStepper}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Decrease return quantity for ${item.productName}`}
              hitSlop={7}
              disabled={selectedQty <= 1}
              onPress={() => onAdjustQty(-1)}
              style={[
                styles.qtyBtn,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.outlineVariant,
                  opacity: selectedQty <= 1 ? 0.5 : 1,
                },
              ]}
            >
              <Ionicons name="remove" size={16} color={colors.onSurface} />
            </Pressable>

            <LahmText variant="labelSm" color="onSurface" tabularNums>
              {String(selectedQty)}
            </LahmText>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Increase return quantity for ${item.productName}`}
              hitSlop={7}
              disabled={selectedQty >= item.quantity}
              onPress={() => onAdjustQty(1)}
              style={[
                styles.qtyBtn,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.outlineVariant,
                  opacity: selectedQty >= item.quantity ? 0.5 : 1,
                },
              ]}
            >
              <Ionicons name="add" size={16} color={colors.onSurface} />
            </Pressable>
          </View>
        </View>
      ) : null}
    </View>
  );
}

export function AffectedItemsSelector({
  flow,
  routeOrderId,
  eligibleOrders,
  orderDetail,
  itemQuantities,
  clothingAttemptCount,
  clothingMaxAttempts,
  validationError,
  onSelectOrder,
  onToggleItem,
  onAdjustQuantity,
}: AffectedItemsSelectorProps) {
  const { colors } = useLahmTheme();

  const matchingOrders = eligibleOrders.filter((order) => {
    const normalized = order.category.trim().toUpperCase();
    return flow === 'clothing'
      ? normalized === 'CLOTHING'
      : normalized === 'FOOD' || normalized === 'MEAT';
  });

  const orderCategoryMatchesFlow = orderDetail
    ? (() => {
        const cat = orderDetail.outlet.category.trim().toUpperCase();
        return flow === 'clothing'
          ? cat === 'CLOTHING'
          : cat === 'FOOD' || cat === 'MEAT';
      })()
    : false;

  return (
    <View style={styles.section}>
      <LahmText variant="titleMd" color="onSurface" accessibilityRole="header">
        Select affected item
      </LahmText>

      {!routeOrderId ? (
        matchingOrders.length > 0 ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.orderPickerStrip}
          >
            {matchingOrders.map((order) => {
              const selected = orderDetail?.id === order.id;
              return (
                <Pressable
                  key={order.id}
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}
                  hitSlop={4}
                  onPress={() => onSelectOrder(order.id)}
                  style={[
                    styles.orderChip,
                    {
                      backgroundColor: selected
                        ? colors.primary
                        : colors.surfaceContainerLow,
                      borderColor: selected
                        ? colors.primary
                        : colors.outlineVariant,
                    },
                  ]}
                >
                  <LahmText
                    variant="labelSm"
                    color={selected ? 'onPrimary' : 'onSurface'}
                    tabularNums
                  >
                    {`${formatOrderReference(order.orderNumber)} • ${order.outletName}`}
                  </LahmText>
                </Pressable>
              );
            })}
          </ScrollView>
        ) : (
          <View
            style={[
              styles.emptyOrdersBox,
              {
                backgroundColor: colors.surfaceContainerLow,
                borderColor: colors.outlineVariant,
              },
            ]}
          >
            <LahmText variant="bodySm" color="onSurfaceVariant">
              {flow === 'clothing'
                ? 'No delivered Clothing orders available for a return request. You can still open a General support request.'
                : 'No delivered Food or Meat orders found yet. You can switch to General support for other questions.'}
            </LahmText>
          </View>
        )
      ) : null}

      {orderDetail && orderCategoryMatchesFlow ? (
        <View style={styles.itemsList}>
          {orderDetail.items.map((item) => (
            <ItemOptionCard
              key={item.id}
              item={item}
              outletName={orderDetail.outlet.name}
              flow={flow}
              selectedQty={itemQuantities[item.id] ?? 0}
              clothingAttemptCount={clothingAttemptCount}
              clothingMaxAttempts={clothingMaxAttempts}
              onToggle={() => onToggleItem(item.id)}
              onAdjustQty={(delta) =>
                onAdjustQuantity(item.id, delta, item.quantity)
              }
            />
          ))}
        </View>
      ) : null}

      {validationError ? (
        <LahmText
          variant="bodySm"
          color="error"
          accessibilityLiveRegion="polite"
        >
          {validationError}
        </LahmText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: spacing.gutterSm,
  },
  orderPickerStrip: {
    gap: spacing.gutterSm,
    paddingBottom: 2,
  },
  orderChip: {
    minHeight: 36,
    paddingHorizontal: 12,
    borderRadius: radii.full,
    borderWidth: layout.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyOrdersBox: {
    padding: 12,
    borderRadius: radii.md,
    borderWidth: layout.hairlineWidth,
  },
  itemsList: {
    gap: spacing.gutterSm,
  },
  itemCard: {
    borderRadius: radii.md,
    overflow: 'hidden',
  },
  itemCardPressable: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    minHeight: 48,
  },
  thumbWrap: {
    width: 56,
    height: 56,
    borderRadius: radii.default,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  thumbImage: {
    width: '100%',
    height: '100%',
  },
  itemCopy: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  qtyRow: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.gutterSm,
  },
  qtyStepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  qtyBtn: {
    width: 30,
    height: 30,
    borderRadius: radii.sm,
    borderWidth: layout.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
