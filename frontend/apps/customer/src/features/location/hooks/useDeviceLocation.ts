import * as Location from 'expo-location';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Linking } from 'react-native';
import {
  formatCoordinates,
  type DraftDeliveryLocation,
} from '../types/location.types';

export type DeviceLocationStatus =
  | 'idle'
  | 'locating'
  | 'permission_denied'
  | 'gps_disabled'
  | 'error';

const GPS_TIMEOUT_MS = 15_000;

function getCurrentPositionWithTimeout(): Promise<Location.LocationObject> {
  return new Promise<Location.LocationObject>((resolve, reject) => {
    let settled = false;
    const timeoutId = setTimeout(() => {
      if (!settled) {
        settled = true;
        reject(new Error('GPS request timed out.'));
      }
    }, GPS_TIMEOUT_MS);

    Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    })
      .then((position) => {
        if (!settled) {
          settled = true;
          clearTimeout(timeoutId);
          resolve(position);
        }
      })
      .catch((error: unknown) => {
        if (!settled) {
          settled = true;
          clearTimeout(timeoutId);
          reject(error);
        }
      });
  });
}

function buildDraftFromDeviceResult(
  latitude: number,
  longitude: number,
  placemark: Location.LocationGeocodedAddress | null,
): DraftDeliveryLocation {
  const coordsLabel = formatCoordinates({ latitude, longitude });

  if (!placemark) {
    return {
      title: 'Current GPS location',
      addressLine: `Coordinates: ${coordsLabel}`,
      latitude,
      longitude,
      source: 'gps',
    };
  }

  const localityPart =
    placemark.district ?? placemark.subregion ?? placemark.city ?? 'Current GPS location';
  const lineParts = [
    placemark.name,
    placemark.street,
    placemark.district,
    placemark.city,
    placemark.postalCode,
  ].filter((part): part is string => typeof part === 'string' && part.trim().length > 0);
  const uniqueLineParts = [...new Set(lineParts)];

  return {
    title: localityPart,
    addressLine:
      uniqueLineParts.length > 0 ? uniqueLineParts.join(', ') : `Coordinates: ${coordsLabel}`,
    postalCode: placemark.postalCode ?? undefined,
    latitude,
    longitude,
    source: 'gps',
  };
}

export function useDeviceLocation() {
  const [status, setStatus] = useState<DeviceLocationStatus>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const isMountedRef = useRef(true);
  const inFlightRef = useRef(false);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const detectCurrentLocation = useCallback(async (): Promise<DraftDeliveryLocation | null> => {
    if (inFlightRef.current) {
      return null;
    }

    inFlightRef.current = true;
    setStatus('locating');
    setErrorMessage(null);

    try {
      const servicesEnabled = await Location.hasServicesEnabledAsync();
      if (!servicesEnabled) {
        if (isMountedRef.current) {
          setStatus('gps_disabled');
          setErrorMessage('Device location services are turned off. Enable GPS or try again.');
        }
        return null;
      }

      const permission = await Location.requestForegroundPermissionsAsync();
      if (permission.status !== Location.PermissionStatus.GRANTED) {
        if (isMountedRef.current) {
          setStatus('permission_denied');
          setErrorMessage(
            'Enable foreground location access in your device settings to detect your area.',
          );
        }
        return null;
      }

      const position = await getCurrentPositionWithTimeout();

      const { latitude, longitude } = position.coords;

      let placemark: Location.LocationGeocodedAddress | null = null;
      try {
        const geocoded = await Location.reverseGeocodeAsync({ latitude, longitude });
        placemark = geocoded[0] ?? null;
      } catch {
        // Reverse geocoding is best-effort only; keep exact coordinates.
      }

      if (isMountedRef.current) {
        setStatus('idle');
      }

      return buildDraftFromDeviceResult(latitude, longitude, placemark);
    } catch {
      if (isMountedRef.current) {
        setStatus('error');
        setErrorMessage('Unable to detect your current location right now. Please try again.');
      }
      return null;
    } finally {
      inFlightRef.current = false;
    }
  }, []);

  const openDeviceSettings = useCallback(() => {
    void Linking.openSettings().catch(() => {
      // No-op if the platform cannot open settings.
    });
  }, []);

  const clearDeviceError = useCallback(() => {
    setStatus('idle');
    setErrorMessage(null);
  }, []);

  return {
    status,
    isLocating: status === 'locating',
    errorMessage,
    detectCurrentLocation,
    openDeviceSettings,
    clearDeviceError,
  };
}
