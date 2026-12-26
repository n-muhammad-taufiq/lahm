import { Ionicons } from '@expo/vector-icons';
import { layout, radii, spacing } from '@lahm/tokens';
import {
  LahmBanner,
  LahmButton,
  LahmSearchBar,
  LahmText,
  useLahmTheme,
} from '@lahm/ui';
import { router } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CurrentLocationRow } from '../components/CurrentLocationRow';
import { LocationHeader } from '../components/LocationHeader';
import { LocationMapSlot } from '../components/LocationMapSlot';
import { SavedAddressesSection } from '../components/SavedAddressesSection';
import { SelectedAddressCard } from '../components/SelectedAddressCard';
import { useDeliveryLocation } from '../hooks/useDeliveryLocation';
import { useDeviceLocation } from '../hooks/useDeviceLocation';
import type { LocationSearchSuggestion } from '../types/location.types';

function SearchSuggestionRow({
  item,
  showDivider,
  onSelect,
}: {
  item: LocationSearchSuggestion;
  showDivider: boolean;
  onSelect: (item: LocationSearchSuggestion) => void;
}) {
  const { colors } = useLahmTheme();
  const [pressed, setPressed] = useState(false);

  return (
    <View>
      {showDivider ? (
        <View
          style={[
            styles.suggestionDivider,
            { backgroundColor: colors.outlineVariant },
          ]}
        />
      ) : null}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Select ${item.title}, ${item.addressLine}`}
        onPress={() => onSelect(item)}
        onPressIn={() => setPressed(true)}
        onPressOut={() => setPressed(false)}
        style={[
          styles.suggestionRow,
          pressed ? { backgroundColor: colors.surfaceContainerLow } : undefined,
        ]}
      >
        <Ionicons name="location-outline" size={18} color={colors.primary} />
        <View style={styles.suggestionCopy}>
          <LahmText variant="titleMd" color="onSurface" numberOfLines={1}>
            {item.title}
          </LahmText>
          <LahmText variant="bodySm" color="onSurfaceVariant" numberOfLines={1}>
            {item.addressLine}
          </LahmText>
        </View>
      </Pressable>
    </View>
  );
}

export default function LocationScreen() {
  const { colors } = useLahmTheme();
  const [interimNotice, setInterimNotice] = useState<string | null>(null);
  const [clearPressed, setClearPressed] = useState(false);

  const navigateBack = useCallback(() => {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace('/');
  }, []);

  const deviceLocation = useDeviceLocation();
  const deliveryLocation = useDeliveryLocation(navigateBack);

  const handleUseCurrentLocation = async () => {
    setInterimNotice(null);
    const detected = await deviceLocation.detectCurrentLocation();
    if (detected) {
      deliveryLocation.selectDraft(detected);
    }
  };

  const handleSelectSuggestion = (suggestion: LocationSearchSuggestion) => {
    setInterimNotice(null);
    deliveryLocation.selectDraft({
      id: suggestion.id,
      title: suggestion.title,
      addressLine: suggestion.addressLine,
      postalCode: suggestion.postalCode,
      latitude: suggestion.latitude,
      longitude: suggestion.longitude,
      source: 'search',
    });
    deliveryLocation.clearSearch();
  };

  const handleEditPress = () => {
    setInterimNotice(
      'Address editing will be available once the Add / Edit Address screen is implemented.',
    );
  };

  const handleAddNewPress = () => {
    setInterimNotice(
      'Adding a new saved address will be available once the Add / Edit Address screen is implemented.',
    );
  };

  const activeCoordinates =
    deliveryLocation.draftLocation?.latitude !== undefined &&
    deliveryLocation.draftLocation?.longitude !== undefined
      ? {
          latitude: deliveryLocation.draftLocation.latitude,
          longitude: deliveryLocation.draftLocation.longitude,
        }
      : null;

  const activeSavedId =
    deliveryLocation.draftLocation?.source === 'saved'
      ? (deliveryLocation.draftLocation.id ?? null)
      : deliveryLocation.selectedLocationId;

  return (
    <SafeAreaView
      edges={['top', 'bottom']}
      style={[styles.safe, { backgroundColor: colors.surface }]}
    >
      <LocationHeader onBack={navigateBack} />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          showsVerticalScrollIndicator={false}
        >
          {deliveryLocation.isOffline ? (
            <LahmBanner
              tone="warning"
              title="You are offline"
              message="Reconnect to verify delivery availability or load saved addresses."
              icon={<Ionicons name="cloud-offline-outline" size={18} color={colors.warning} />}
            />
          ) : null}

          <View style={styles.searchSection}>
            <LahmSearchBar
              value={deliveryLocation.searchQuery}
              onChangeText={deliveryLocation.handleSearchQueryChange}
              placeholder="Search for area, street or address"
              accessibilityLabel="Search for area, street or address"
              leading={<Ionicons name="search" size={20} color={colors.onSurfaceVariant} />}
              trailing={
                deliveryLocation.isSearching ? (
                  <ActivityIndicator size="small" color={colors.primary} />
                ) : deliveryLocation.searchQuery.length > 0 ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Clear search"
                    onPress={deliveryLocation.clearSearch}
                    onPressIn={() => setClearPressed(true)}
                    onPressOut={() => setClearPressed(false)}
                    hitSlop={8}
                    style={[
                      styles.clearButton,
                      clearPressed ? { backgroundColor: colors.surfaceContainer } : undefined,
                    ]}
                  >
                    <Ionicons name="close" size={18} color={colors.onSurfaceVariant} />
                  </Pressable>
                ) : null
              }
            />

            {deliveryLocation.searchResult?.status === 'provider_unconfigured' ? (
              <LahmBanner
                tone="info"
                message="Address search is unavailable until the maps and geocoding provider is configured. Use device GPS below instead."
                icon={
                  <Ionicons
                    name="information-circle-outline"
                    size={18}
                    color={colors.info}
                  />
                }
              />
            ) : null}

            {deliveryLocation.searchResult?.status === 'error' ? (
              <LahmBanner
                tone="warning"
                message="Address search failed right now. Please try again or use device GPS below."
                icon={
                  <Ionicons
                    name="alert-circle-outline"
                    size={18}
                    color={colors.warning}
                  />
                }
              />
            ) : null}

            {deliveryLocation.searchResult?.status === 'ok' &&
            deliveryLocation.searchResult.results.length === 0 ? (
              <LahmBanner
                tone="info"
                message="No matching areas found. Try another search or use device GPS below."
                icon={
                  <Ionicons
                    name="information-circle-outline"
                    size={18}
                    color={colors.info}
                  />
                }
              />
            ) : null}

            {deliveryLocation.searchResult?.status === 'ok' &&
            deliveryLocation.searchResult.results.length > 0 ? (
              <View
                style={[
                  styles.suggestionsPanel,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.outlineVariant,
                  },
                ]}
              >
                {deliveryLocation.searchResult.results.map((item, index) => (
                  <SearchSuggestionRow
                    key={item.id}
                    item={item}
                    showDivider={index > 0}
                    onSelect={handleSelectSuggestion}
                  />
                ))}
              </View>
            ) : null}
          </View>

          <CurrentLocationRow
            status={deviceLocation.status}
            errorMessage={deviceLocation.errorMessage}
            onPress={() => {
              void handleUseCurrentLocation();
            }}
            onOpenSettings={deviceLocation.openDeviceSettings}
          />

          <LocationMapSlot
            coordinates={activeCoordinates}
            onRecenter={
              deliveryLocation.draftLocation?.source === 'gps'
                ? () => {
                    void handleUseCurrentLocation();
                  }
                : undefined
            }
          />

          <SelectedAddressCard
            draftLocation={deliveryLocation.draftLocation}
            confirmOutcome={deliveryLocation.confirmOutcome}
            onEditPress={handleEditPress}
            onContinueBrowsing={() => {
              void deliveryLocation.continueBrowsingWithDraft();
            }}
            onRetryConfirm={() => {
              void deliveryLocation.confirmDraftLocation();
            }}
          />

          {interimNotice ? (
            <LahmBanner
              tone="info"
              message={interimNotice}
              icon={
                <Ionicons
                  name="information-circle-outline"
                  size={18}
                  color={colors.info}
                />
              }
              action={
                <LahmButton
                  variant="tertiary"
                  label="Dismiss"
                  onPress={() => setInterimNotice(null)}
                />
              }
            />
          ) : null}

          <SavedAddressesSection
            isAuthenticated={deliveryLocation.isAuthenticated}
            isLoading={deliveryLocation.isLoadingSavedAddresses}
            error={deliveryLocation.savedAddressesError}
            addresses={deliveryLocation.savedAddresses}
            activeAddressId={activeSavedId}
            onSelectAddress={(address) => {
              setInterimNotice(null);
              deliveryLocation.selectSavedAddress(address);
            }}
            onRetry={deliveryLocation.refetchSavedAddresses}
            onAddNewPress={handleAddNewPress}
          />
        </ScrollView>

        <View
          style={[
            styles.footer,
            {
              backgroundColor: colors.surface,
              borderTopColor: colors.outlineVariant,
            },
          ]}
        >
          <LahmButton
            variant="primary"
            label="Confirm Location"
            fullWidth
            loading={deliveryLocation.isConfirming}
            disabled={!deliveryLocation.draftLocation || deliveryLocation.isConfirming}
            onPress={() => {
              void deliveryLocation.confirmDraftLocation();
            }}
            style={styles.confirmButton}
          />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: spacing.pageMargin,
    paddingTop: spacing.gutterMd,
    paddingBottom: spacing.gutterLg,
    gap: spacing.gutterMd,
  },
  searchSection: {
    gap: spacing.gutterSm,
  },
  clearButton: {
    width: 32,
    height: 32,
    borderRadius: radii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  suggestionsPanel: {
    borderRadius: radii.md,
    borderWidth: layout.hairlineWidth,
    overflow: 'hidden',
  },
  suggestionDivider: {
    height: layout.hairlineWidth,
  },
  suggestionRow: {
    minHeight: layout.minTouchTarget,
    paddingHorizontal: spacing.gutterCard,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  suggestionCopy: {
    flex: 1,
    minWidth: 0,
    gap: 1,
  },
  footer: {
    paddingHorizontal: spacing.pageMargin,
    paddingVertical: spacing.gutterCard,
    borderTopWidth: layout.hairlineWidth,
  },
  confirmButton: {
    minHeight: 48,
  },
});
