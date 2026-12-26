import { Ionicons } from '@expo/vector-icons';
import { layout, radii, spacing } from '@lahm/tokens';
import { LahmBanner, LahmButton, LahmText, useLahmTheme } from '@lahm/ui';
import { Image } from 'expo-image';
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import type { EvidencePhotoItem } from '../types/reportIssue.types';

export type EvidencePhotoUploaderProps = {
  photos: EvidencePhotoItem[];
  maxPhotos: number;
  required: boolean;
  validationError?: string;
  permissionNotice: string | null;
  disabled?: boolean;
  onPickPhoto: (source: 'camera' | 'library') => void;
  onRetryPhoto: (localId: string) => void;
  onRemovePhoto: (localId: string) => void;
  onOpenSettings: () => void;
  onDismissPermissionNotice: () => void;
};

export function EvidencePhotoUploader({
  photos,
  maxPhotos,
  required,
  validationError,
  permissionNotice,
  disabled = false,
  onPickPhoto,
  onRetryPhoto,
  onRemovePhoto,
  onOpenSettings,
  onDismissPermissionNotice,
}: EvidencePhotoUploaderProps) {
  const { colors } = useLahmTheme();
  const [addPressed, setAddPressed] = useState(false);

  const uploadingCount = photos.filter((p) => p.status === 'uploading').length;
  const failedPhotos = photos.filter((p) => p.status === 'failed');
  const uploadedCount = photos.filter((p) => p.status === 'uploaded').length;

  const statusMeta = (() => {
    if (uploadingCount > 0) {
      return { text: 'Uploading photo...', colorKey: 'onSurfaceVariant' as const };
    }
    if (failedPhotos.length > 0) {
      return { text: 'Upload failed', colorKey: 'error' as const };
    }
    if (validationError && uploadedCount === 0) {
      return { text: 'Required', colorKey: 'error' as const };
    }
    if (uploadedCount > 0) {
      return {
        text:
          uploadedCount === 1
            ? '1 photo uploaded'
            : `${uploadedCount} photos uploaded`,
        colorKey: 'primaryHover' as const,
      };
    }
    return {
      text: required ? 'Required' : 'Optional',
      colorKey: 'onSurfaceVariant' as const,
    };
  })();

  const handleAddPress = () => {
    Alert.alert('Add photo evidence', 'Select how to attach a photo', [
      { text: 'Take Photo', onPress: () => onPickPhoto('camera') },
      { text: 'Choose from Library', onPress: () => onPickPhoto('library') },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  return (
    <View style={styles.section}>
      <View style={styles.headerRow}>
        <LahmText variant="labelSm" color="onSurface">
          Photo evidence
        </LahmText>
        <LahmText
          variant="bodySm"
          color={statusMeta.colorKey}
          accessibilityLiveRegion="polite"
        >
          {statusMeta.text}
        </LahmText>
      </View>

      {permissionNotice ? (
        <LahmBanner
          tone="warning"
          message={permissionNotice}
          icon={
            <Ionicons name="camera-outline" size={18} color={colors.warning} />
          }
          action={
            <View style={styles.bannerActions}>
              <LahmButton
                variant="tertiary"
                label="Settings"
                onPress={onOpenSettings}
              />
              <LahmButton
                variant="tertiary"
                label="Dismiss"
                onPress={onDismissPermissionNotice}
              />
            </View>
          }
        />
      ) : null}

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.tilesRow}
      >
        {photos.map((photo) => {
          if (photo.status === 'uploading') {
            return (
              <View
                key={photo.localId}
                style={[
                  styles.tileBox,
                  styles.uploadingTile,
                  {
                    backgroundColor: colors.surfaceContainerLow,
                    borderColor: colors.outlineVariant,
                  },
                ]}
              >
                <ActivityIndicator size="small" color={colors.primary} />
                <LahmText variant="bodySm" color="onSurfaceVariant">
                  Uploading
                </LahmText>
              </View>
            );
          }

          if (photo.status === 'failed') {
            return (
              <View
                key={photo.localId}
                style={[
                  styles.failedTile,
                  {
                    backgroundColor: colors.surfaceContainerLow,
                    borderColor: colors.error,
                  },
                ]}
              >
                <View style={styles.failedCopyRow}>
                  <Ionicons
                    name="alert-circle-outline"
                    size={18}
                    color={colors.error}
                  />
                  <LahmText
                    variant="bodySm"
                    color="error"
                    numberOfLines={2}
                    style={styles.failedText}
                  >
                    {photo.errorMessage ?? 'Upload failed. Try again.'}
                  </LahmText>
                </View>

                <View style={styles.failedActions}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Retry uploading ${photo.fileName}`}
                    hitSlop={10}
                    disabled={disabled}
                    onPress={() => onRetryPhoto(photo.localId)}
                    style={styles.inlineLink}
                  >
                    <LahmText variant="labelSm" color="primaryHover">
                      Retry
                    </LahmText>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Remove failed photo ${photo.fileName}`}
                    hitSlop={10}
                    disabled={disabled}
                    onPress={() => onRemovePhoto(photo.localId)}
                    style={styles.inlineLink}
                  >
                    <LahmText variant="bodySm" color="onSurfaceVariant">
                      Remove
                    </LahmText>
                  </Pressable>
                </View>
              </View>
            );
          }

          return (
            <View
              key={photo.localId}
              style={[
                styles.tileBox,
                {
                  backgroundColor: colors.surfaceContainerLow,
                  borderColor: colors.outlineVariant,
                },
              ]}
            >
              <Image
                source={{ uri: photo.localUri }}
                style={styles.previewImg}
                contentFit="cover"
                transition={120}
              />

              <View
                style={[
                  styles.uploadedBadge,
                  { backgroundColor: colors.primary },
                ]}
              >
                <Ionicons name="checkmark" size={12} color={colors.onPrimary} />
              </View>

              {!disabled ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Remove photo ${photo.fileName}`}
                  hitSlop={12}
                  onPress={() => onRemovePhoto(photo.localId)}
                  style={[
                    styles.removeBadge,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.outlineVariant,
                    },
                  ]}
                >
                  <Ionicons name="close" size={12} color={colors.onSurface} />
                </Pressable>
              ) : null}
            </View>
          );
        })}

        {photos.length < maxPhotos && !disabled ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Add photo evidence"
            onPress={handleAddPress}
            onPressIn={() => setAddPressed(true)}
            onPressOut={() => setAddPressed(false)}
            style={[
              styles.addTile,
              {
                backgroundColor: addPressed
                  ? colors.surfaceContainer
                  : colors.surfaceContainerLow,
                borderColor: validationError
                  ? colors.error
                  : colors.outlineVariant,
              },
            ]}
          >
            <Ionicons
              name="camera-outline"
              size={22}
              color={colors.onSurfaceVariant}
            />
            <LahmText variant="labelSm" color="onSurfaceVariant">
              Add
            </LahmText>
          </Pressable>
        ) : null}
      </ScrollView>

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
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.gutterSm,
  },
  bannerActions: {
    flexDirection: 'row',
    gap: spacing.gutterSm,
  },
  tilesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  tileBox: {
    width: 80,
    height: 80,
    borderRadius: radii.default,
    borderWidth: layout.hairlineWidth,
    overflow: 'hidden',
    flexShrink: 0,
  },
  uploadingTile: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  failedTile: {
    minWidth: 185,
    maxWidth: 230,
    height: 80,
    borderRadius: radii.default,
    borderWidth: layout.hairlineWidth,
    padding: 8,
    justifyContent: 'space-between',
  },
  failedCopyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  failedText: {
    flex: 1,
  },
  failedActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  inlineLink: {
    minHeight: 24,
    justifyContent: 'center',
  },
  previewImg: {
    width: '100%',
    height: '100%',
  },
  uploadedBadge: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 20,
    height: 20,
    borderRadius: radii.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  removeBadge: {
    position: 'absolute',
    top: 4,
    left: 4,
    width: 20,
    height: 20,
    borderRadius: radii.full,
    borderWidth: layout.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addTile: {
    width: 80,
    height: 80,
    borderRadius: radii.default,
    borderWidth: 1,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    flexShrink: 0,
  },
});
