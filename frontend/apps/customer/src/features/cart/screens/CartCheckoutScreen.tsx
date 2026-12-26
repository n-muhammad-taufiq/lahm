import { Ionicons } from '@expo/vector-icons';
import { LahmApiError } from '@lahm/api';
import { radii, spacing } from '@lahm/tokens';
import {
  LahmBanner,
  LahmButton,
  LahmEmptyState,
  LahmErrorState,
  LahmText,
  useLahmTheme,
} from '@lahm/ui';
import { router } from 'expo-router';
import { useCallback, useMemo } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { CartFooterBar } from '../components/CartFooterBar';
import { CartHeader } from '../components/CartHeader';
import { CartItemRow } from '../components/CartItemRow';
import { CartLoadingSkeleton } from '../components/CartLoadingSkeleton';
import { CartOutletCard } from '../components/CartOutletCard';
import { CartSummarySection } from '../components/CartSummarySection';
import { useCartCheckout } from '../hooks/useCartCheckout';
import type { DisplayCartItem } from '../types/cart.types';

function resolveErrorMessage(error: unknown, fallback: string): string {
  return error instanceof LahmApiError ? error.message : fallback;
}

export default function CartCheckoutScreen() {
  const { colors } = useLahmTheme();
  const insets = useSafeAreaInsets();

  const {
    isBackendConfigured,
    isAuthenticated,
    missingAuthCredentials,
    isOffline,
    selectedLocation,
    serviceable,
    outletInfo,
    isOutletOrderingAllowed,
    displayItems,
    availableUnitsCount,
    unavailableCount,
    quote,
    guestSubtotal,
    displayPayableTotal,
    paymentMethod,
    syncStatus,
    pendingItemKeys,
    isClearingCart,
    isSubmittingOrder,
    placeOrderBlockedReason,
    actionNotice,
    isLoading,
    isRefreshing,
    cartError,
    outletError,
    serviceabilityError,
    validateError,
    quoteError,
    adjustItemQuantity,
    removeItem,
    acknowledgePriceChange,
    clearEntireCart,
    submitOrder,
    dismissActionNotice,
    refetchAll,
  } = useCartCheckout();

  const pendingSet = useMemo(() => new Set(pendingItemKeys), [pendingItemKeys]);

  const handleBackPress = useCallback(() => {
    dismissActionNotice();
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace('/');
  }, [dismissActionNotice]);

  const handleContinueShopping = useCallback(() => {
    router.replace('/');
  }, []);

  const handleAddItems = useCallback((outletId: string) => {
    router.push({ pathname: '/outlet/[outletId]', params: { outletId } });
  }, []);

  const handleChangeAddress = useCallback(() => {
    router.push('/location');
  }, []);

  const handleIncrement = useCallback(
    (item: DisplayCartItem) => {
      adjustItemQuantity(item, 'increment');
    },
    [adjustItemQuantity],
  );

  const handleDecrement = useCallback(
    (item: DisplayCartItem) => {
      adjustItemQuantity(item, 'decrement');
    },
    [adjustItemQuantity],
  );

  const handleRemove = useCallback(
    (item: DisplayCartItem) => {
      removeItem(item);
    },
    [removeItem],
  );

  const handleAcknowledgePrice = useCallback(
    (item: DisplayCartItem) => {
      acknowledgePriceChange(item);
    },
    [acknowledgePriceChange],
  );

  const handlePlaceOrder = useCallback(() => {
    void (async () => {
      const outcome = await submitOrder();
      if (outcome === 'guest_auth_required') {
        router.push({ pathname: '/auth/phone', params: { context: 'checkout' } });
        return;
      }
      if (outcome === 'placed') {
        router.replace('/order-result');
        return;
      }
      if (outcome === 'failed' || outcome === 'uncertain') {
        router.push('/order-result');
      }
    })();
  }, [submitOrder]);

  const handleRefresh = useCallback(() => {
    void refetchAll();
  }, [refetchAll]);

  const handleDismissNotices = useCallback(() => {
    dismissActionNotice();
  }, [dismissActionNotice]);

  const isBusyGlobal = isClearingCart || isSubmittingOrder;
  const isFooterDisabled = !isOffline && placeOrderBlockedReason !== null;

  const renderFallbackBody = () => {
    if (isAuthenticated && !isBackendConfigured) {
      return (
        <View style={styles.stateWrap}>
          <LahmEmptyState
            title="Cart service unavailable"
            description="Connect the backend API to load your synced cart and verify checkout quotes."
            icon={
              <Ionicons
                name="bag-outline"
                size={28}
                color={colors.onSurfaceVariant}
              />
            }
            actionLabel="Continue Shopping"
            onActionPress={handleContinueShopping}
          />
        </View>
      );
    }

    if (missingAuthCredentials) {
      return (
        <View style={styles.stateWrap}>
          <LahmEmptyState
            title="Sign in required"
            description="Your session could not be verified. Sign in again to load your synced cart and checkout totals."
            icon={
              <Ionicons
                name="shield-checkmark-outline"
                size={28}
                color={colors.warning}
              />
            }
            actionLabel="Continue Shopping"
            onActionPress={handleContinueShopping}
          />
        </View>
      );
    }

    if (isLoading) {
      return (
        <ScrollView showsVerticalScrollIndicator={false}>
          <CartLoadingSkeleton />
        </ScrollView>
      );
    }

    if (isAuthenticated && isOffline && displayItems.length === 0 && !cartError) {
      return (
        <View style={styles.stateWrap}>
          <LahmEmptyState
            title="You are offline"
            description="Reconnect to load your synced cart and verify checkout quotes."
            icon={
              <Ionicons
                name="cloud-offline-outline"
                size={28}
                color={colors.warning}
              />
            }
          />
        </View>
      );
    }

    if (cartError && displayItems.length === 0) {
      return (
        <View style={styles.stateWrap}>
          <LahmErrorState
            title="Could not load cart"
            description={resolveErrorMessage(
              cartError,
              "We couldn't load your cart right now. Check your connection and try again.",
            )}
            icon={
              <Ionicons
                name="alert-circle-outline"
                size={28}
                color={colors.error}
              />
            }
            retrying={isRefreshing}
            onRetry={handleRefresh}
          />
        </View>
      );
    }

    if (displayItems.length === 0 || !outletInfo) {
      return (
        <View style={styles.centerWrap} accessibilityLiveRegion="polite">
          <View
            style={[
              styles.iconCircle,
              { backgroundColor: colors.surfaceContainerLow },
            ]}
          >
            <Ionicons
              name="bag-outline"
              size={28}
              color={colors.onSurfaceVariant}
            />
          </View>
          <View style={styles.emptyCopy}>
            <LahmText variant="headlineSm" color="onSurface" style={styles.centered}>
              Your cart is empty
            </LahmText>
            <LahmText
              variant="bodyMd"
              color="onSurfaceVariant"
              style={styles.centered}
            >
              Explore Food, Meat, or Clothing outlets in your area to add items to your cart.
            </LahmText>
          </View>
          <LahmButton
            variant="primary"
            label="Continue Shopping"
            onPress={handleContinueShopping}
            style={styles.emptyCta}
          />
        </View>
      );
    }

    return null;
  };

  const fallbackBody = renderFallbackBody();

  return (
    <SafeAreaView
      edges={['top']}
      style={[styles.safe, { backgroundColor: colors.surface }]}
    >
      <CartHeader syncStatus={syncStatus} onBackPress={handleBackPress} />

      {fallbackBody ? (
        fallbackBody
      ) : (
        <>
          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={[
              styles.scrollContent,
              {
                paddingBottom: Math.max(insets.bottom, spacing.gutterMd) + spacing.gutterLg,
              },
            ]}
            refreshControl={
              <RefreshControl
                refreshing={isRefreshing}
                onRefresh={handleRefresh}
                tintColor={colors.primary}
                colors={[colors.primary]}
              />
            }
          >
            {outletInfo ? (
              <CartOutletCard
                outlet={outletInfo}
                isClearing={isClearingCart}
                onAddItems={handleAddItems}
                onClearCart={clearEntireCart}
              />
            ) : null}

            {isOffline ? (
              <LahmBanner
                tone="warning"
                title="You are offline"
                message="Showing saved items only. Reconnect to update quantities or place your order."
                icon={
                  <Ionicons
                    name="cloud-offline-outline"
                    size={18}
                    color={colors.warning}
                  />
                }
              />
            ) : null}

            {serviceable === false ? (
              <LahmBanner
                tone="warning"
                title="Delivery address requires attention"
                message="Order placement is disabled while this address is unserviceable. Update your delivery address below."
                icon={
                  <Ionicons
                    name="alert-circle-outline"
                    size={18}
                    color={colors.warning}
                  />
                }
              />
            ) : null}

            {!isOutletOrderingAllowed && outletInfo ? (
              <LahmBanner
                tone="warning"
                title="Outlet currently unavailable"
                message={
                  outletInfo.statusMessage?.trim() ||
                  'You can review or remove items below, but order placement is paused until the outlet reopens.'
                }
                icon={
                  <Ionicons
                    name="time-outline"
                    size={18}
                    color={colors.warning}
                  />
                }
              />
            ) : null}

            {outletError ? (
              <LahmBanner
                tone="warning"
                title="Could not verify outlet status"
                message="Outlet hours could not be refreshed right now. Retry to verify ordering availability."
                icon={
                  <Ionicons
                    name="warning-outline"
                    size={18}
                    color={colors.warning}
                  />
                }
                action={
                  <LahmButton
                    variant="tertiary"
                    label="Retry"
                    loading={isRefreshing}
                    onPress={handleRefresh}
                  />
                }
              />
            ) : null}

            {serviceabilityError ? (
              <LahmBanner
                tone="warning"
                title="Could not verify delivery area"
                message="Retry verifying your delivery area before placing an order."
                icon={
                  <Ionicons
                    name="warning-outline"
                    size={18}
                    color={colors.warning}
                  />
                }
                action={
                  <LahmButton
                    variant="tertiary"
                    label="Retry"
                    loading={isRefreshing}
                    onPress={handleRefresh}
                  />
                }
              />
            ) : null}

            {validateError || quoteError ? (
              <LahmBanner
                tone="warning"
                title="Could not verify checkout quote"
                message={resolveErrorMessage(
                  validateError ?? quoteError,
                  'Unable to verify item availability and server totals right now.',
                )}
                icon={
                  <Ionicons
                    name="warning-outline"
                    size={18}
                    color={colors.warning}
                  />
                }
                action={
                  <LahmButton
                    variant="tertiary"
                    label="Retry"
                    loading={isRefreshing}
                    onPress={handleRefresh}
                  />
                }
              />
            ) : null}

            {actionNotice ? (
              <LahmBanner
                tone={actionNotice.tone}
                message={actionNotice.message}
                icon={
                  <Ionicons
                    name={
                      actionNotice.tone === 'error'
                        ? 'alert-circle-outline'
                        : actionNotice.tone === 'warning'
                          ? 'warning-outline'
                          : 'information-circle-outline'
                    }
                    size={18}
                    color={
                      actionNotice.tone === 'error'
                        ? colors.error
                        : actionNotice.tone === 'warning'
                          ? colors.warning
                          : colors.info
                    }
                  />
                }
                action={
                  actionNotice.retryKind === 'place_order' ? (
                    <LahmButton
                      variant="tertiary"
                      label="Retry"
                      loading={isSubmittingOrder}
                      onPress={handlePlaceOrder}
                    />
                  ) : actionNotice.retryKind === 'refresh' ? (
                    <LahmButton
                      variant="tertiary"
                      label="Retry"
                      loading={isRefreshing}
                      onPress={handleRefresh}
                    />
                  ) : (
                    <LahmButton
                      variant="tertiary"
                      label="Dismiss"
                      onPress={handleDismissNotices}
                    />
                  )
                }
              />
            ) : null}

            <View>
              {displayItems.map((item, index) => (
                <CartItemRow
                  key={item.key}
                  item={item}
                  isPending={pendingSet.has(item.key)}
                  isBusyGlobal={isBusyGlobal}
                  isOffline={isOffline}
                  showBottomBorder={index === displayItems.length - 1}
                  onIncrement={handleIncrement}
                  onDecrement={handleDecrement}
                  onRemove={handleRemove}
                  onAcknowledgePrice={handleAcknowledgePrice}
                />
              ))}
            </View>

            {outletInfo ? (
              <CartSummarySection
                isAuthenticated={isAuthenticated}
                selectedLocation={selectedLocation}
                outletName={outletInfo.name}
                availableUnitsCount={availableUnitsCount}
                unavailableCount={unavailableCount}
                quote={quote}
                guestSubtotal={guestSubtotal}
                displayPayableTotal={displayPayableTotal}
                paymentMethod={paymentMethod}
                onChangeAddress={handleChangeAddress}
              />
            ) : null}
          </ScrollView>

          <CartFooterBar
            isAuthenticated={isAuthenticated}
            displayPayableTotal={displayPayableTotal}
            paymentMethod={paymentMethod}
            isSubmitting={isSubmittingOrder}
            disabled={isFooterDisabled}
            onPlaceOrder={handlePlaceOrder}
          />
        </>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  stateWrap: {
    flex: 1,
    paddingHorizontal: spacing.pageMargin,
    paddingTop: spacing.gutterLg,
  },
  centerWrap: {
    flex: 1,
    paddingHorizontal: spacing.gutterMd,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.gutterCard,
  },
  iconCircle: {
    width: 56,
    height: 56,
    borderRadius: radii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyCopy: {
    maxWidth: 280,
    gap: spacing.gutterXs,
    alignItems: 'center',
  },
  centered: {
    textAlign: 'center',
  },
  emptyCta: {
    marginTop: spacing.gutterSm,
  },
  scrollContent: {
    paddingHorizontal: spacing.pageMargin,
    paddingTop: spacing.gutterCard,
    gap: spacing.gutterCard,
  },
});
