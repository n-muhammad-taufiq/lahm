import { Ionicons } from '@expo/vector-icons';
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
import { useState } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CategoryTileRow } from '../components/CategoryTileRow';
import { FeaturedMerchantCard } from '../components/FeaturedMerchantCard';
import { HomeHeader } from '../components/HomeHeader';
import { HomeLoadingSkeleton } from '../components/HomeLoadingSkeleton';
import { HomeProductCard } from '../components/HomeProductCard';
import { HomeSectionHeader } from '../components/HomeSectionHeader';
import { useHomeDiscovery } from '../hooks/useHomeDiscovery';
import {
  CAROUSEL_CARD_WIDTH_RATIO,
  type HomeOutletSummary,
  type HomeProductSummary,
  type LaunchCategoryName,
} from '../types/home.types';

function pairItems<T>(items: readonly T[]): (readonly [T, T | null])[] {
  const rows: (readonly [T, T | null])[] = [];
  for (let index = 0; index < items.length; index += 2) {
    rows.push([items[index], items[index + 1] ?? null]);
  }
  return rows;
}

function CarouselSeparator() {
  return <View style={styles.carouselGap} />;
}

export default function HomeScreen() {
  const { colors } = useLahmTheme();
  const { width } = useWindowDimensions();
  const [noticeMessage, setNoticeMessage] = useState<string | null>(null);
  const [searchPressed, setSearchPressed] = useState(false);

  const {
    isBackendConfigured,
    isOffline,
    selectedLocation,
    serviceable,
    categories,
    nearbyOutlets,
    popularSection,
    featuredMerchantsSection,
    discoverSection,
    cartDistinctCount,
    isNearbyOutletsLoading,
    isRefreshing,
    categoriesError,
    serviceabilityError,
    discoveryError,
    cartCountError,
    refetchAll,
  } = useHomeDiscovery();

  const contentWidth = Math.max(0, width - spacing.pageMargin * 2);
  const carouselCardWidth = Math.round(
    (contentWidth - spacing.gutterCard) * CAROUSEL_CARD_WIDTH_RATIO,
  );

  const popularRows = pairItems(popularSection.items);
  const discoverRows = pairItems(discoverSection.items);

  const handleOpenLocation = () => {
    setNoticeMessage(null);
    router.push('/location');
  };

  const handleOpenSearch = () => {
    setNoticeMessage(null);
    router.push('/search');
  };

  const handleOpenCategory = (category: LaunchCategoryName) => {
    setNoticeMessage(null);
    router.push({ pathname: '/category/[category]', params: { category } });
  };

  const handleOpenOutlet = (outlet: HomeOutletSummary) => {
    setNoticeMessage(null);
    router.push({ pathname: '/outlet/[outletId]', params: { outletId: outlet.id } });
  };

  const handleOpenProduct = (item: HomeProductSummary) => {
    if (item.outletId) {
      setNoticeMessage(null);
      router.push({ pathname: '/outlet/[outletId]', params: { outletId: item.outletId } });
      return;
    }
    setNoticeMessage('Product details will open once the product page is connected.');
  };

  const handleBagPress = () => {
    setNoticeMessage(null);
    router.push('/cart');
  };

  const handleRetry = () => {
    void refetchAll();
  };

  return (
    <SafeAreaView edges={['top']} style={[styles.safe, { backgroundColor: colors.surface }]}>
      <HomeHeader
        locationLabel={selectedLocation?.label ?? null}
        cartDistinctCount={cartDistinctCount}
        onLocationPress={handleOpenLocation}
        onBagPress={handleBagPress}
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRetry}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      >
        {isOffline ? (
          <LahmBanner
            tone="warning"
            title="You are offline"
            message="Showing saved categories only. Reconnect to refresh live outlets and availability."
            icon={<Ionicons name="cloud-offline-outline" size={18} color={colors.warning} />}
          />
        ) : null}

        {serviceable === false ? (
          <LahmBanner
            tone="warning"
            title="Delivery unavailable in this area"
            message="You can still browse Food, Meat, and Clothing, but checkout is disabled for this address. Use the location selector in the header to pick another area."
            icon={<Ionicons name="alert-circle-outline" size={18} color={colors.warning} />}
          />
        ) : null}

        {serviceabilityError ? (
          <LahmBanner
            tone="warning"
            title="Could not verify delivery area"
            message="You can continue browsing categories while we try again."
            icon={<Ionicons name="warning-outline" size={18} color={colors.warning} />}
            action={
              <LahmButton
                variant="tertiary"
                label="Retry"
                loading={isRefreshing}
                onPress={handleRetry}
              />
            }
          />
        ) : null}

        {cartCountError ? (
          <LahmBanner
            tone="warning"
            message="Could not refresh your cart count right now."
            icon={<Ionicons name="bag-outline" size={18} color={colors.warning} />}
            action={
              <LahmButton
                variant="tertiary"
                label="Retry"
                loading={isRefreshing}
                onPress={handleRetry}
              />
            }
          />
        ) : null}

        {noticeMessage ? (
          <LahmBanner
            tone="info"
            message={noticeMessage}
            icon={<Ionicons name="information-circle-outline" size={18} color={colors.info} />}
            action={
              <LahmButton
                variant="tertiary"
                label="Dismiss"
                onPress={() => setNoticeMessage(null)}
              />
            }
          />
        ) : null}

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Search food, meat, clothing, or merchants"
          onPress={handleOpenSearch}
          onPressIn={() => setSearchPressed(true)}
          onPressOut={() => setSearchPressed(false)}
          style={[
            styles.searchTrigger,
            {
              backgroundColor: searchPressed
                ? colors.surfaceContainer
                : colors.surfaceContainerLow,
            },
          ]}
        >
          <Ionicons name="search" size={20} color={colors.onSurfaceVariant} />
          <LahmText
            variant="bodyMd"
            color="onSurfaceVariant"
            numberOfLines={1}
            style={styles.searchPlaceholder}
          >
            Search food, meat, clothing, or merchants
          </LahmText>
        </Pressable>

        {!selectedLocation && !isOffline ? (
          <LahmBanner
            tone="info"
            message="Select your delivery location in the header to check serviceability and nearby outlets."
            icon={<Ionicons name="location-outline" size={18} color={colors.info} />}
          />
        ) : null}

        {!isBackendConfigured && !isOffline ? (
          <LahmBanner
            tone="info"
            title="Live catalogue not connected"
            message="Live outlets, prices, and availability will load here once the backend API URL is configured."
            icon={<Ionicons name="server-outline" size={18} color={colors.info} />}
          />
        ) : null}

        <View style={styles.sections}>
          <View style={styles.section}>
            <HomeSectionHeader title="Shop by category" />
            <CategoryTileRow
              categories={categories}
              onSelectCategory={handleOpenCategory}
            />
            {categoriesError ? (
              <LahmBanner
                tone="info"
                message="Showing default launch categories because live category data could not be reached."
                icon={<Ionicons name="information-circle-outline" size={18} color={colors.info} />}
              />
            ) : null}
          </View>

          {isNearbyOutletsLoading ? (
            <HomeLoadingSkeleton />
          ) : discoveryError ? (
            <LahmErrorState
              title="Unable to load nearby discovery"
              description={
                discoveryError instanceof Error
                  ? discoveryError.message
                  : 'We could not load live discovery data right now. You can still browse categories above.'
              }
              icon={<Ionicons name="wifi-outline" size={28} color={colors.error} />}
              retryLabel="Retry"
              onRetry={handleRetry}
              retrying={isRefreshing}
            />
          ) : (
            <>
              <View style={styles.section}>
                <HomeSectionHeader
                  title="Popular across Lahm"
                  actionLabel={popularRows.length > 0 ? 'See all' : undefined}
                  onActionPress={popularRows.length > 0 ? handleOpenSearch : undefined}
                />
                {popularRows.length > 0 ? (
                  <View style={styles.gridRows}>
                    {popularRows.map(([left, right]) => (
                      <View key={left.id} style={styles.gridRow}>
                        <HomeProductCard
                          item={left}
                          aspectVariant="compact"
                          onPress={handleOpenProduct}
                        />
                        {right ? (
                          <HomeProductCard
                            item={right}
                            aspectVariant="compact"
                            onPress={handleOpenProduct}
                          />
                        ) : (
                          <View style={styles.gridSpacer} />
                        )}
                      </View>
                    ))}
                  </View>
                ) : (
                  <LahmEmptyState
                    title="No popular items yet"
                    description="Popular products will appear here once the live discovery feed is available."
                    icon={<Ionicons name="sparkles-outline" size={24} color={colors.secondaryText} />}
                    actionLabel="Search catalogue"
                    onActionPress={handleOpenSearch}
                  />
                )}
              </View>

              <View style={styles.section}>
                <HomeSectionHeader
                  title="Featured merchants"
                  actionLabel={featuredMerchantsSection.items.length > 0 ? 'View merchants' : undefined}
                  onActionPress={
                    featuredMerchantsSection.items.length > 0 ? handleOpenSearch : undefined
                  }
                />
                {featuredMerchantsSection.items.length > 0 ? (
                  <FlatList
                    horizontal
                    data={featuredMerchantsSection.items}
                    keyExtractor={(item) => item.id}
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.carouselContent}
                    ItemSeparatorComponent={CarouselSeparator}
                    renderItem={({ item }) => (
                      <FeaturedMerchantCard
                        outlet={item}
                        cardWidth={carouselCardWidth}
                        onPress={handleOpenOutlet}
                      />
                    )}
                  />
                ) : (
                  <LahmEmptyState
                    title="No featured merchants yet"
                    description="Featured outlets will appear here once the backend contract and live data are ready."
                    icon={<Ionicons name="storefront-outline" size={24} color={colors.secondaryText} />}
                    actionLabel="Browse search"
                    onActionPress={handleOpenSearch}
                  />
                )}
              </View>

              {nearbyOutlets.length > 0 ? (
                <View style={styles.section}>
                  <HomeSectionHeader
                    title="Nearby outlets"
                    actionLabel="See all"
                    onActionPress={handleOpenSearch}
                  />
                  <FlatList
                    horizontal
                    data={nearbyOutlets}
                    keyExtractor={(item) => item.id}
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.carouselContent}
                    ItemSeparatorComponent={CarouselSeparator}
                    renderItem={({ item }) => (
                      <FeaturedMerchantCard
                        outlet={item}
                        cardWidth={carouselCardWidth}
                        onPress={handleOpenOutlet}
                      />
                    )}
                  />
                </View>
              ) : null}

              <View style={styles.section}>
                <HomeSectionHeader
                  title="Discover across Lahm"
                  actionLabel={discoverRows.length > 0 ? 'Browse all' : undefined}
                  onActionPress={discoverRows.length > 0 ? handleOpenSearch : undefined}
                />
                {discoverRows.length > 0 ? (
                  <View style={styles.gridRows}>
                    {discoverRows.map(([left, right]) => (
                      <View key={left.id} style={styles.gridRow}>
                        <HomeProductCard
                          item={left}
                          aspectVariant="portrait"
                          onPress={handleOpenProduct}
                        />
                        {right ? (
                          <HomeProductCard
                            item={right}
                            aspectVariant="portrait"
                            onPress={handleOpenProduct}
                          />
                        ) : (
                          <View style={styles.gridSpacer} />
                        )}
                      </View>
                    ))}
                  </View>
                ) : (
                  <LahmEmptyState
                    title="Nothing to discover yet"
                    description="Fresh listings across Food, Meat, and Clothing will appear here when live data is connected."
                    icon={<Ionicons name="compass-outline" size={24} color={colors.secondaryText} />}
                    actionLabel="Search Lahm"
                    onActionPress={handleOpenSearch}
                  />
                )}
              </View>
            </>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: spacing.pageMargin,
    paddingTop: spacing.gutterCard,
    paddingBottom: spacing.gutterXl,
    gap: spacing.gutterMd,
  },
  searchTrigger: {
    minHeight: 48,
    borderRadius: radii.md,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.gutterSm + 2,
  },
  searchPlaceholder: {
    flex: 1,
    minWidth: 0,
  },
  sections: {
    gap: spacing.section,
  },
  section: {
    gap: spacing.gutterCard,
  },
  gridRows: {
    gap: spacing.gutterMd,
  },
  gridRow: {
    flexDirection: 'row',
    gap: spacing.gutterCard,
  },
  gridSpacer: {
    flex: 1,
  },
  carouselContent: {
    paddingRight: spacing.pageMargin,
  },
  carouselGap: {
    width: spacing.gutterCard,
  },
});
