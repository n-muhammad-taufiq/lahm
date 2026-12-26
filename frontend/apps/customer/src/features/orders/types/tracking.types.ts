import type { LahmStatusTone } from '@lahm/ui';
import { formatInrPrice } from '../../home/types/home.types';
import {
  formatOrderPaymentMethodShort,
  formatOrderReference,
  mapOrderStatusDisplay,
} from './myOrders.types';
import {
  isCancelledOrderStatus,
  isDeliveredOrderStatus,
  isPostPickupPreDeliveryStatus,
} from './orderDetail.types';

export { formatOrderReference };

export type TrackingVisualStage =
  | 'assigned'
  | 'live'
  | 'updating'
  | 'stale'
  | 'approaching'
  | 'delivered'
  | 'delayed'
  | 'cancelled'
  | 'pre_dispatch';

export type TrackingCoordinates = {
  latitude: number;
  longitude: number;
};

export type TrackingPartnerInfo = {
  id: string;
  displayName: string;
  initials: string;
  contactPhone: string | null;
};

export type TrackingPartnerLocation = {
  coordinates: TrackingCoordinates;
  updatedAt: string;
  isStale: boolean;
};

export type DeliveryTrackingSnapshot = {
  orderId: string;
  orderNumber: string;
  outletId: string | null;
  outletName: string;
  itemCount: number;
  grandTotal: string | number;
  currencyCode: string;
  paymentMethod: string;
  orderStatus: string;
  deliveryStatus: string;
  pickedUpAt: string | null;
  deliveredAt: string | null;
  cancelledAt: string | null;
  cancelledBy: string | null;
  etaWindowText: string | null;
  isDelayed: boolean;
  delayMessage: string | null;
  destinationLabel: string | null;
  destinationFormattedAddress: string;
  destinationCoordinates: TrackingCoordinates | null;
  partner: TrackingPartnerInfo | null;
  partnerLocation: TrackingPartnerLocation | null;
};

export type TrackingAlertBanner = {
  tone: 'warning' | 'error';
  title: string;
  message: string;
  actionKind: 'refresh' | 'help';
};

export type TrackingFreshnessIcon =
  | 'radio'
  | 'locate'
  | 'sync'
  | 'time'
  | 'checkmark-circle';

export type DerivedTrackingVisualState = {
  stage: TrackingVisualStage;
  badgeLabel: string;
  badgeTone: LahmStatusTone;
  heading: string;
  subtext: string;
  freshnessText: string;
  freshnessIcon: TrackingFreshnessIcon;
  isStale: boolean;
  isTerminal: boolean;
  isPrePickup: boolean;
  showCustomerRoute: boolean;
  showNoGpsOverlay: boolean;
  showPartnerPosition: boolean;
  etaWindowText: string | null;
  activeStep: 0 | 1 | 2 | 3 | 4;
  allowContact: boolean;
  alertBanner: TrackingAlertBanner | null;
};

const LOCATION_STALE_THRESHOLD_MS = 90_000;

/**
 * Returns a trimmed dialable phone string, rejecting masked display values.
 */
export function sanitizeDialablePhone(
  value: string | null | undefined,
): string | null {
  if (!value) {
    return null;
  }
  const trimmed = value.trim();
  if (!trimmed || /[*•xX]/.test(trimmed)) {
    return null;
  }
  const dialable = trimmed.replace(/[^\d+]/g, '');
  return dialable.length > 0 ? dialable : null;
}

export function computeInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter((part) => part.length > 0);
  if (parts.length === 0) {
    return 'DP';
  }
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function formatTrackingCoordinates(
  coordinates: TrackingCoordinates,
): string {
  return `${coordinates.latitude.toFixed(5)}, ${coordinates.longitude.toFixed(5)}`;
}

export function formatTrackingTime(iso: string | null | undefined): string | null {
  if (!iso) {
    return null;
  }
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) {
    return null;
  }
  return new Intl.DateTimeFormat('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  })
    .format(parsed)
    .replace(/\s?(am|pm)$/i, (match) => match.toUpperCase());
}

export function formatRelativeAge(
  iso: string | null | undefined,
  nowMs: number,
): string | null {
  if (!iso) {
    return null;
  }
  const timestamp = Date.parse(iso);
  if (Number.isNaN(timestamp)) {
    return null;
  }
  const diffSeconds = Math.max(0, Math.floor((nowMs - timestamp) / 1000));
  if (diffSeconds < 60) {
    return `${diffSeconds}s ago`;
  }
  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) {
    return `${diffMinutes}m ago`;
  }
  const diffHours = Math.floor(diffMinutes / 60);
  return `${diffHours}h ago`;
}

function isApproachingStatus(orderStatus: string, deliveryStatus: string): boolean {
  const normalizedOrder = orderStatus.trim().toUpperCase();
  const normalizedDelivery = deliveryStatus.trim().toUpperCase();
  return (
    normalizedOrder === 'ARRIVING_SOON' ||
    normalizedOrder === 'APPROACHING' ||
    normalizedDelivery === 'ARRIVING_SOON' ||
    normalizedDelivery === 'APPROACHING'
  );
}

function isAssignedOnlyStatus(orderStatus: string, deliveryStatus: string): boolean {
  const normalizedOrder = orderStatus.trim().toUpperCase();
  const normalizedDelivery = deliveryStatus.trim().toUpperCase();
  return (
    normalizedOrder === 'PARTNER_ASSIGNED' ||
    normalizedOrder === 'ASSIGNED' ||
    normalizedOrder === 'DISPATCHED_TO_OUTLET' ||
    normalizedDelivery === 'ASSIGNED' ||
    normalizedDelivery === 'PARTNER_ASSIGNED' ||
    normalizedDelivery === 'HEADING_TO_OUTLET'
  );
}

function isDelayedStatus(orderStatus: string, deliveryStatus: string): boolean {
  const normalizedOrder = orderStatus.trim().toUpperCase();
  const normalizedDelivery = deliveryStatus.trim().toUpperCase();
  return normalizedOrder === 'DELAYED' || normalizedDelivery === 'DELAYED';
}

export function deriveTrackingVisualState(params: {
  snapshot: DeliveryTrackingSnapshot;
  isOffline: boolean;
  isFetching: boolean;
  nowMs: number;
}): DerivedTrackingVisualState {
  const { snapshot, isOffline, isFetching, nowMs } = params;
  const statusDisplay = mapOrderStatusDisplay(
    snapshot.orderStatus,
    snapshot.cancelledBy,
  );
  const partnerName = snapshot.partner?.displayName ?? 'Delivery partner';
  const destinationTitle =
    snapshot.destinationLabel?.trim() || snapshot.destinationFormattedAddress;

  if (isCancelledOrderStatus(snapshot.orderStatus, snapshot.cancelledBy)) {
    return {
      stage: 'cancelled',
      badgeLabel: statusDisplay.label,
      badgeTone: statusDisplay.tone,
      heading: statusDisplay.label,
      subtext: 'Live delivery tracking has ended for this order.',
      freshnessText: 'Tracking ended',
      freshnessIcon: 'time',
      isStale: false,
      isTerminal: true,
      isPrePickup: false,
      showCustomerRoute: false,
      showNoGpsOverlay: false,
      showPartnerPosition: false,
      etaWindowText: null,
      activeStep: 0,
      allowContact: false,
      alertBanner: null,
    };
  }

  if (
    isDeliveredOrderStatus(snapshot.orderStatus) ||
    isDeliveredOrderStatus(snapshot.deliveryStatus)
  ) {
    const deliveredTime = formatTrackingTime(snapshot.deliveredAt);
    const totalLabel = formatInrPrice(snapshot.grandTotal);
    const paymentShort = formatOrderPaymentMethodShort(snapshot.paymentMethod);

    return {
      stage: 'delivered',
      badgeLabel: 'Delivered',
      badgeTone: 'success',
      heading: 'Order delivered',
      subtext: deliveredTime
        ? `Delivered to ${destinationTitle} at ${deliveredTime}. ${totalLabel} (${paymentShort}).`
        : `Delivered to ${destinationTitle}. ${totalLabel} (${paymentShort}).`,
      freshnessText: deliveredTime ? `Delivered at ${deliveredTime}` : 'Delivered',
      freshnessIcon: 'checkmark-circle',
      isStale: false,
      isTerminal: true,
      isPrePickup: false,
      showCustomerRoute: false,
      showNoGpsOverlay: false,
      showPartnerPosition: false,
      etaWindowText: null,
      activeStep: 4,
      allowContact: false,
      alertBanner: null,
    };
  }

  const approaching = isApproachingStatus(
    snapshot.orderStatus,
    snapshot.deliveryStatus,
  );
  const postPickup =
    approaching ||
    isPostPickupPreDeliveryStatus(snapshot.orderStatus) ||
    isPostPickupPreDeliveryStatus(snapshot.deliveryStatus) ||
    Boolean(snapshot.pickedUpAt);
  const hasPartner = snapshot.partner !== null;

  if (!hasPartner && !postPickup) {
    return {
      stage: 'pre_dispatch',
      badgeLabel: statusDisplay.label,
      badgeTone: statusDisplay.tone,
      heading: 'Preparing your order',
      subtext: `${snapshot.outletName} is preparing your order. A delivery partner will be assigned shortly.`,
      freshnessText: 'Waiting for dispatch',
      freshnessIcon: 'locate',
      isStale: isOffline,
      isTerminal: false,
      isPrePickup: true,
      showCustomerRoute: false,
      showNoGpsOverlay: true,
      showPartnerPosition: false,
      etaWindowText: null,
      activeStep: 0,
      allowContact: false,
      alertBanner: isOffline
        ? {
            tone: 'warning',
            title: 'You are offline',
            message:
              'Live updates paused while offline. Reconnect to check partner assignment.',
            actionKind: 'refresh',
          }
        : null,
    };
  }

  if (
    !postPickup &&
    (isAssignedOnlyStatus(snapshot.orderStatus, snapshot.deliveryStatus) ||
      hasPartner)
  ) {
    return {
      stage: 'assigned',
      badgeLabel: 'Partner assigned',
      badgeTone: 'info',
      heading: 'Partner assigned',
      subtext: `${partnerName} is heading to ${snapshot.outletName} to pick up your order.`,
      freshnessText: isOffline
        ? 'Offline · Location paused'
        : isFetching
          ? 'Updating location...'
          : 'Waiting for location',
      freshnessIcon: isOffline ? 'time' : isFetching ? 'sync' : 'locate',
      isStale: isOffline,
      isTerminal: false,
      isPrePickup: true,
      showCustomerRoute: false,
      showNoGpsOverlay: true,
      showPartnerPosition: false,
      etaWindowText: null,
      activeStep: 1,
      allowContact: Boolean(snapshot.partner?.contactPhone),
      alertBanner: isOffline
        ? {
            tone: 'warning',
            title: 'Live updates paused',
            message:
              'Reconnecting to live updates. Partner pickup status will refresh once online.',
            actionKind: 'refresh',
          }
        : null,
    };
  }

  const locationTimestamp = snapshot.partnerLocation?.updatedAt ?? null;
  const ageMs = locationTimestamp ? nowMs - Date.parse(locationTimestamp) : null;
  const isStale =
    isOffline ||
    snapshot.partnerLocation?.isStale === true ||
    (ageMs !== null && Number.isFinite(ageMs) && ageMs > LOCATION_STALE_THRESHOLD_MS);
  const ageLabel = formatRelativeAge(locationTimestamp, nowMs);
  const allowContact = Boolean(snapshot.partner?.contactPhone);

  if (isStale) {
    return {
      stage: 'stale',
      badgeLabel: approaching ? 'Arriving soon' : 'Out for delivery',
      badgeTone: 'warning',
      heading: approaching ? 'Partner approaching' : 'Out for delivery',
      subtext:
        'Waiting for reconnection to refresh live location.',
      freshnessText: ageLabel
        ? `Last seen ${ageLabel} · Stale`
        : 'Offline · Location unavailable',
      freshnessIcon: 'time',
      isStale: true,
      isTerminal: false,
      isPrePickup: false,
      showCustomerRoute: false,
      showNoGpsOverlay: snapshot.partnerLocation === null,
      showPartnerPosition: snapshot.partnerLocation !== null,
      etaWindowText: null,
      activeStep: 3,
      allowContact,
      alertBanner: {
        tone: 'warning',
        title: 'Location temporarily unavailable',
        message: ageLabel
          ? `Live updates paused. Showing last known position from ${ageLabel}; exact location may differ.`
          : 'Live updates paused. Reconnecting to load partner position.',
        actionKind: 'refresh',
      },
    };
  }

  const pickedUpTime = formatTrackingTime(snapshot.pickedUpAt);
  const paymentShort = formatOrderPaymentMethodShort(snapshot.paymentMethod);

  if (
    snapshot.isDelayed ||
    isDelayedStatus(snapshot.orderStatus, snapshot.deliveryStatus)
  ) {
    return {
      stage: 'delayed',
      badgeLabel: 'Delayed',
      badgeTone: 'warning',
      heading: 'Delivery delayed',
      subtext: `${partnerName} is en route to ${destinationTitle}. Thank you for your patience.`,
      freshnessText: isFetching
        ? 'Updating location...'
        : ageLabel
          ? `Updated ${ageLabel}`
          : 'Live updates active',
      freshnessIcon: isFetching ? 'sync' : 'radio',
      isStale: false,
      isTerminal: false,
      isPrePickup: false,
      showCustomerRoute: snapshot.partnerLocation !== null,
      showNoGpsOverlay: snapshot.partnerLocation === null,
      showPartnerPosition: snapshot.partnerLocation !== null,
      etaWindowText: snapshot.etaWindowText,
      activeStep: 3,
      allowContact,
      alertBanner: {
        tone: 'warning',
        title: 'Delivery delayed',
        message:
          snapshot.delayMessage?.trim() ||
          'Delivery is taking longer than expected. Our team is monitoring this order.',
        actionKind: 'help',
      },
    };
  }

  if (approaching) {
    const codReminder =
      paymentShort === 'COD'
        ? ` Please keep ${formatInrPrice(snapshot.grandTotal)} ready for COD.`
        : '';

    return {
      stage: isFetching ? 'updating' : 'approaching',
      badgeLabel: 'Arriving soon',
      badgeTone: 'success',
      heading: 'Partner approaching',
      subtext: `${partnerName} is nearing your delivery address.${codReminder}`,
      freshnessText: isFetching
        ? 'Updating location...'
        : ageLabel
          ? `Updated ${ageLabel}`
          : 'Live updates active',
      freshnessIcon: isFetching ? 'sync' : 'radio',
      isStale: false,
      isTerminal: false,
      isPrePickup: false,
      showCustomerRoute: snapshot.partnerLocation !== null,
      showNoGpsOverlay: snapshot.partnerLocation === null,
      showPartnerPosition: snapshot.partnerLocation !== null,
      etaWindowText: snapshot.etaWindowText,
      activeStep: 3,
      allowContact,
      alertBanner: null,
    };
  }

  return {
    stage: isFetching ? 'updating' : 'live',
    badgeLabel: 'Out for delivery',
    badgeTone: 'info',
    heading: 'Out for delivery',
    subtext: isFetching
      ? 'Refreshing partner position from live delivery updates.'
      : pickedUpTime
        ? `${partnerName} picked up your order from ${snapshot.outletName} at ${pickedUpTime}.`
        : `${partnerName} is delivering your order from ${snapshot.outletName}.`,
    freshnessText: isFetching
      ? 'Updating location...'
      : ageLabel
        ? `Updated ${ageLabel}`
        : 'Live updates active',
    freshnessIcon: isFetching ? 'sync' : 'radio',
    isStale: false,
    isTerminal: false,
    isPrePickup: false,
    showCustomerRoute: snapshot.partnerLocation !== null,
    showNoGpsOverlay: snapshot.partnerLocation === null,
    showPartnerPosition: snapshot.partnerLocation !== null,
    etaWindowText: snapshot.etaWindowText,
    activeStep: 3,
    allowContact,
    alertBanner: null,
  };
}
