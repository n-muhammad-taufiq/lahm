import { Ionicons } from '@expo/vector-icons';
import { layout, radii, spacing } from '@lahm/tokens';
import { LahmText, useLahmTheme } from '@lahm/ui';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import type { HomeSelectedLocation } from '../../home/types/home.types';
import { formatInrPrice } from '../../home/types/home.types';
import { formatOrderQuantity } from '../../storefront/types/storefront.types';
import type { CheckoutQuote, PaymentMethod } from '../types/cart.types';

export type CartSummarySectionProps = {
  isAuthenticated: boolean;
  selectedLocation: HomeSelectedLocation | null;
  outletName: string;
  availableUnitsCount: number;
  unavailableCount: number;
  quote: CheckoutQuote | null;
  guestSubtotal: number;
  displayPayableTotal: number;
  paymentMethod: PaymentMethod;
  onChangeAddress: () => void;
};

export function CartSummarySection({
  isAuthenticated,
  selectedLocation,
  outletName,
  availableUnitsCount,
  unavailableCount,
  quote,
  guestSubtotal,
  displayPayableTotal,
  paymentMethod,
  onChangeAddress,
}: CartSummarySectionProps) {
  const { colors, isDark } = useLahmTheme();
  const [changePressed, setChangePressed] = useState(false);

  const accentColor = isDark ? 'primary' : 'primaryHover';

  const subtotalText = isAuthenticated
    ? quote
      ? formatInrPrice(quote.itemSubtotal)
      : formatInrPrice(displayPayableTotal)
    : `Est. ${formatInrPrice(guestSubtotal)}`;

  const totalText = isAuthenticated
    ? formatInrPrice(displayPayableTotal)
    : `Est. ${formatInrPrice(displayPayableTotal)}`;

  const hasDeliveryFee =
    isAuthenticated && quote !== null && quote.deliveryFee !== null;
  const hasTaxes =
    isAuthenticated && quote !== null && quote.taxTotal !== null;

  return (
    <View style={styles.sections}>
      {/* Delivery Address */}
      <View style={styles.section}>
        <View style={styles.sectionHeaderRow}>
          <LahmText variant="titleMd" color="onSurface">
            Delivery address
          </LahmText>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Change delivery address"
            hitSlop={4}
            onPress={onChangeAddress}
            onPressIn={() => setChangePressed(true)}
            onPressOut={() => setChangePressed(false)}
            style={[
              styles.changeButton,
              {
                backgroundColor: changePressed
                  ? colors.surfaceContainerLow
                  : 'transparent',
              },
            ]}
          >
            <LahmText variant="labelSm" color={accentColor}>
              Change
            </LahmText>
          </Pressable>
        </View>

        <View
          style={[
            styles.surfaceCard,
            styles.addressRow,
            { backgroundColor: colors.surfaceContainerLow },
          ]}
        >
          <Ionicons
            name="location"
            size={20}
            color={colors.primary}
            style={styles.topIcon}
          />
          <View style={styles.addressCopy}>
            {selectedLocation ? (
              <>
                <LahmText variant="labelLg" color="onSurface">
                  {selectedLocation.label}
                </LahmText>
                {selectedLocation.addressLine?.trim() ? (
                  <LahmText variant="bodySm" color="onSurfaceVariant">
                    {selectedLocation.addressLine.trim()}
                  </LahmText>
                ) : null}
              </>
            ) : (
              <>
                <LahmText variant="labelLg" color="onSurface">
                  Select a delivery address
                </LahmText>
                <LahmText variant="bodySm" color="onSurfaceVariant">
                  Choose an area in Chennai to verify delivery availability and checkout totals.
                </LahmText>
              </>
            )}
          </View>
        </View>
      </View>

      {/* Order Summary */}
      <View style={styles.section}>
        <LahmText variant="titleMd" color="onSurface">
          Order summary
        </LahmText>

        <View
          style={[
            styles.surfaceCard,
            styles.summaryStack,
            { backgroundColor: colors.surfaceContainerLow },
          ]}
        >
          <View style={styles.summaryRow}>
            <LahmText variant="bodyMd" color="onSurfaceVariant">
              {`Available items subtotal (${formatOrderQuantity(availableUnitsCount)})`}
            </LahmText>
            <LahmText variant="bodyMd" color="onSurface" tabularNums>
              {subtotalText}
            </LahmText>
          </View>

          {unavailableCount > 0 ? (
            <View style={styles.summaryRow}>
              <LahmText variant="bodySm" color="onSurfaceVariant">
                {`Unavailable items excluded (${unavailableCount})`}
              </LahmText>
              <LahmText variant="bodySm" color="onSurfaceVariant" tabularNums>
                ₹0
              </LahmText>
            </View>
          ) : null}

          {hasDeliveryFee && quote?.deliveryFee !== null ? (
            <View style={styles.summaryRow}>
              <LahmText variant="bodyMd" color="onSurfaceVariant">
                Delivery fee
              </LahmText>
              <LahmText variant="bodyMd" color="onSurface" tabularNums>
                {formatInrPrice(quote.deliveryFee)}
              </LahmText>
            </View>
          ) : null}

          {hasTaxes && quote?.taxTotal !== null ? (
            <View style={styles.summaryRow}>
              <LahmText variant="bodyMd" color="onSurfaceVariant">
                Taxes & charges
              </LahmText>
              <LahmText variant="bodyMd" color="onSurface" tabularNums>
                {formatInrPrice(quote.taxTotal)}
              </LahmText>
            </View>
          ) : null}

          {!isAuthenticated ? (
            <View style={styles.summaryRow}>
              <LahmText variant="bodySm" color="onSurfaceVariant">
                Delivery fee & taxes
              </LahmText>
              <LahmText variant="bodySm" color="onSurfaceVariant">
                Calculated after sign-in
              </LahmText>
            </View>
          ) : null}

          <View
            style={[
              styles.totalDivider,
              { borderTopColor: colors.outlineVariant },
            ]}
          >
            <LahmText variant="titleMd" color="onSurface">
              Payable amount
            </LahmText>
            <LahmText variant="headlineSm" color="onSurface" tabularNums>
              {totalText}
            </LahmText>
          </View>

          <LahmText variant="bodySm" color="onSurfaceVariant">
            {isAuthenticated
              ? `Server-verified checkout quote for eligible items from ${outletName}.`
              : `Estimated items subtotal from ${outletName}. Sign in to receive a server-verified quote.`}
          </LahmText>
        </View>
      </View>

      {/* Payment Method */}
      <View style={styles.section}>
        <LahmText variant="titleMd" color="onSurface">
          Payment method
        </LahmText>

        <View
          accessibilityRole="radio"
          accessibilityState={{ selected: paymentMethod === 'COD', checked: paymentMethod === 'COD' }}
          style={[
            styles.paymentCard,
            {
              backgroundColor: colors.surface,
              borderColor: colors.primary,
            },
          ]}
        >
          <View style={styles.paymentLeft}>
            <Ionicons name="cash-outline" size={22} color={colors.primary} />
            <View style={styles.paymentCopy}>
              <LahmText variant="labelLg" color="onSurface">
                Cash on Delivery (COD)
              </LahmText>
              <LahmText variant="bodySm" color="onSurfaceVariant" tabularNums>
                {isAuthenticated
                  ? `Pay ${formatInrPrice(displayPayableTotal)} when your order is delivered`
                  : `Pay ${formatInrPrice(displayPayableTotal)} (est. before fees) on delivery`}
              </LahmText>
            </View>
          </View>
          <Ionicons name="radio-button-on" size={22} color={colors.primary} />
        </View>
      </View>

      {/* Guest Checkout Handoff Note */}
      {!isAuthenticated ? (
        <View
          style={[
            styles.guestNote,
            { backgroundColor: colors.surfaceContainerLow },
          ]}
        >
          <Ionicons
            name="shield-checkmark-outline"
            size={18}
            color={colors[accentColor]}
            style={styles.topIcon}
          />
          <LahmText variant="bodySm" color="onSurfaceVariant" style={styles.guestCopy}>
            Browsing as guest? Tapping Place Order takes you to phone OTP verification and your customer details before confirming.
          </LahmText>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  sections: {
    gap: spacing.gutterMd,
  },
  section: {
    gap: spacing.gutterSm,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  changeButton: {
    minHeight: 36,
    paddingHorizontal: spacing.gutterSm,
    borderRadius: radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  surfaceCard: {
    borderRadius: radii.md,
    padding: 14,
  },
  addressRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  topIcon: {
    marginTop: 2,
  },
  addressCopy: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  summaryStack: {
    gap: spacing.gutterSm,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.gutterSm,
  },
  totalDivider: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.gutterSm,
    paddingTop: spacing.gutterSm,
    borderTopWidth: layout.hairlineWidth,
  },
  paymentCard: {
    borderRadius: radii.md,
    borderWidth: 1.5,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.gutterCard,
  },
  paymentLeft: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.gutterCard,
  },
  paymentCopy: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  guestNote: {
    borderRadius: radii.md,
    paddingHorizontal: 14,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  guestCopy: {
    flex: 1,
    minWidth: 0,
  },
});
