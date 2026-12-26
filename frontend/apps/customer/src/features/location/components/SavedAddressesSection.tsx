import { Ionicons } from '@expo/vector-icons';
import { layout, radii, spacing } from '@lahm/tokens';
import {
  LahmEmptyState,
  LahmErrorState,
  LahmSkeleton,
  LahmText,
  useLahmTheme,
} from '@lahm/ui';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import {
  formatSavedAddressLine,
  type AddressCategory,
  type SavedDeliveryAddress,
} from '../types/location.types';

export type SavedAddressesSectionProps = {
  isAuthenticated: boolean;
  isLoading: boolean;
  error: unknown;
  addresses: readonly SavedDeliveryAddress[];
  activeAddressId: string | null;
  onSelectAddress: (address: SavedDeliveryAddress) => void;
  onRetry: () => void;
  onAddNewPress: () => void;
};

function getAddressIcon(
  category: AddressCategory,
): 'home-outline' | 'briefcase-outline' | 'location-outline' {
  switch (category) {
    case 'Home':
      return 'home-outline';
    case 'Office':
      return 'briefcase-outline';
    case 'Other':
      return 'location-outline';
  }
}

function SavedAddressRow({
  address,
  isCurrent,
  showDivider,
  onSelect,
}: {
  address: SavedDeliveryAddress;
  isCurrent: boolean;
  showDivider: boolean;
  onSelect: (address: SavedDeliveryAddress) => void;
}) {
  const { colors } = useLahmTheme();
  const [pressed, setPressed] = useState(false);
  const formattedLine = formatSavedAddressLine(address);

  return (
    <View>
      {showDivider ? (
        <View
          style={[
            styles.divider,
            { backgroundColor: colors.outlineVariant },
          ]}
        />
      ) : null}
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ selected: isCurrent }}
        accessibilityLabel={`${address.label}, ${formattedLine}${isCurrent ? ', current' : ''}`}
        onPress={() => onSelect(address)}
        onPressIn={() => setPressed(true)}
        onPressOut={() => setPressed(false)}
        style={[
          styles.row,
          pressed ? { backgroundColor: colors.surfaceContainerLow } : undefined,
        ]}
      >
        <Ionicons
          name={getAddressIcon(address.label)}
          size={20}
          color={isCurrent ? colors.primary : colors.onSurfaceVariant}
          style={styles.rowIcon}
        />
        <View style={styles.rowCopy}>
          <View style={styles.rowTitleLine}>
            <LahmText variant="labelLg" color="onSurface">
              {address.label}
            </LahmText>
            {isCurrent ? (
              <View
                style={[
                  styles.currentPill,
                  { backgroundColor: colors.surfaceContainer },
                ]}
              >
                <LahmText variant="labelSm" color="onSurfaceVariant">
                  Current
                </LahmText>
              </View>
            ) : null}
          </View>
          <LahmText variant="bodySm" color="onSurfaceVariant" numberOfLines={2}>
            {formattedLine}
          </LahmText>
        </View>
      </Pressable>
    </View>
  );
}

export function SavedAddressesSection({
  isAuthenticated,
  isLoading,
  error,
  addresses,
  activeAddressId,
  onSelectAddress,
  onRetry,
  onAddNewPress,
}: SavedAddressesSectionProps) {
  const { colors } = useLahmTheme();
  const [addPressed, setAddPressed] = useState(false);

  return (
    <View style={styles.section}>
      <View style={styles.header}>
        <LahmText variant="titleMd" color="onSurface" accessibilityRole="header">
          Saved addresses
        </LahmText>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Add new delivery address"
          onPress={onAddNewPress}
          onPressIn={() => setAddPressed(true)}
          onPressOut={() => setAddPressed(false)}
          hitSlop={4}
          style={[
            styles.addButton,
            addPressed ? { backgroundColor: colors.surfaceContainerLow } : undefined,
          ]}
        >
          <Ionicons name="add" size={16} color={colors.primary} />
          <LahmText variant="labelSm" color="primary" maxFontSizeMultiplier={1.3}>
            Add new
          </LahmText>
        </Pressable>
      </View>

      {!isAuthenticated ? (
        <LahmEmptyState
          title="Sign in at checkout to view saved addresses"
          description="As a guest, you can use your current GPS location to check delivery availability."
          icon={<Ionicons name="bookmark-outline" size={24} color={colors.secondaryText} />}
        />
      ) : isLoading ? (
        <View style={styles.skeletonList}>
          <LahmSkeleton height={60} radius="md" tone="low" />
          <LahmSkeleton height={60} radius="md" tone="low" />
        </View>
      ) : error ? (
        <LahmErrorState
          title="Unable to load saved addresses"
          description={
            error instanceof Error
              ? error.message
              : 'Could not reach Lahm right now. Please try again.'
          }
          icon={<Ionicons name="wifi-outline" size={24} color={colors.error} />}
          retryLabel="Retry"
          onRetry={onRetry}
        />
      ) : addresses.length === 0 ? (
        <LahmEmptyState
          title="No saved addresses yet"
          description="Addresses you save during checkout will appear here for quick selection."
          icon={<Ionicons name="location-outline" size={24} color={colors.secondaryText} />}
        />
      ) : (
        <View
          style={[
            styles.list,
            {
              borderTopColor: colors.outlineVariant,
              borderBottomColor: colors.outlineVariant,
            },
          ]}
        >
          {addresses.map((address, index) => (
            <SavedAddressRow
              key={address.id}
              address={address}
              isCurrent={activeAddressId === address.id}
              showDivider={index > 0}
              onSelect={onSelectAddress}
            />
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: 10,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  addButton: {
    minHeight: layout.minTouchTarget,
    minWidth: layout.minTouchTarget,
    borderRadius: radii.default,
    paddingHorizontal: spacing.gutterSm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.gutterXs,
  },
  skeletonList: {
    gap: spacing.gutterSm,
  },
  list: {
    borderTopWidth: layout.hairlineWidth,
    borderBottomWidth: layout.hairlineWidth,
  },
  divider: {
    height: layout.hairlineWidth,
  },
  row: {
    minHeight: 56,
    paddingVertical: spacing.gutterCard,
    paddingHorizontal: 6,
    borderRadius: radii.default,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.gutterCard,
  },
  rowIcon: {
    marginTop: 2,
  },
  rowCopy: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  rowTitleLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.gutterSm,
  },
  currentPill: {
    paddingHorizontal: spacing.gutterSm,
    paddingVertical: 2,
    borderRadius: radii.full,
  },
});
