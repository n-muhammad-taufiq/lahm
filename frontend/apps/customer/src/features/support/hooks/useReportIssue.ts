import { LahmApiError } from '@lahm/api';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as ImagePicker from 'expo-image-picker';
import { useCallback, useMemo, useRef, useState } from 'react';
import { Linking } from 'react-native';
import { clearAuthTokens } from '../../auth/services/tokenStorage.service';
import { createOrderIdempotencyKey } from '../../cart/services/cartCheckout.service';
import { useCustomerHomeStore } from '../../home/stores/useCustomerHomeStore';
import {
  fetchCustomerOrderDetail,
  fetchCustomerOrdersPage,
  hasOrdersAccessToken,
  isOrdersBackendConfigured,
} from '../../orders/services/orders.service';
import type { CustomerOrderListItem } from '../../orders/types/myOrders.types';
import {
  isDeliveredOrderStatus,
  type CustomerOrderDetail,
} from '../../orders/types/orderDetail.types';
import { uploadOrderEvidencePhoto } from '../services/evidenceUpload.service';
import {
  createRefundDestination,
  createSupportTicket,
  fetchRefundDestinations,
  hasSupportAccessToken,
  isSupportBackendConfigured,
  submitClothingReturn,
  submitOrderRefundEvidence,
} from '../services/support.service';
import {
  evaluateOrderReportEligibility,
  getReasonsForFlow,
  type EvidencePhotoItem,
  type EvidenceUploadPurpose,
  type NewRefundDestinationPayload,
  type OrderFlowEligibility,
  type RefundDestinationItem,
  type ReportFlowMode,
  type ReportReasonOption,
  type SubmitIssueResult,
} from '../types/reportIssue.types';
import { supportQueryKeys } from './useSupportHelp';

const MAX_EVIDENCE_PHOTOS = 5;

function extractErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof LahmApiError && error.message.trim().length > 0) {
    return error.message;
  }
  if (error instanceof Error && error.message.trim().length > 0) {
    return error.message;
  }
  return fallback;
}

function normalizeInitialFlow(raw?: string | null): ReportFlowMode | null {
  const normalized = (raw ?? '').trim().toLowerCase();
  if (normalized === 'food' || normalized === 'clothing' || normalized === 'general') {
    return normalized;
  }
  return null;
}

export type UseReportIssueParams = {
  routeOrderId?: string | null;
  initialFlow?: string | null;
  initialTopic?: string | null;
};

export function useReportIssue(params: UseReportIssueParams) {
  const queryClient = useQueryClient();
  const routeOrderId = params.routeOrderId?.trim() || null;
  const preferredFlow = normalizeInitialFlow(params.initialFlow);
  const initialTopic = params.initialTopic?.trim() || null;

  const isAuthenticated = useCustomerHomeStore((state) => state.isAuthenticated);
  const isOffline = useCustomerHomeStore((state) => state.isOffline);

  const isBackendConfigured = isSupportBackendConfigured();
  const hasAuthToken = hasSupportAccessToken();
  const effectiveAuthenticated = isAuthenticated && hasAuthToken;
  const canQueryLive =
    isBackendConfigured && effectiveAuthenticated && !isOffline;

  const [selectedPickerOrderId, setSelectedPickerOrderId] = useState<string | null>(
    null,
  );
  const [userSelectedFlow, setUserSelectedFlow] =
    useState<ReportFlowMode | null>(null);
  const [itemSelectionState, setItemSelectionState] = useState<{
    orderId: string | null;
    quantities: Record<string, number>;
  }>({ orderId: null, quantities: {} });
  const [reasonOverrides, setReasonOverrides] = useState<
    Partial<Record<ReportFlowMode, string>>
  >({});
  const [description, setDescription] = useState('');
  const [photos, setPhotos] = useState<EvidencePhotoItem[]>([]);
  const [selectedDestinationId, setSelectedDestinationId] = useState<
    string | null
  >(null);
  const [validationAttempted, setValidationAttempted] = useState(false);
  const [permissionNotice, setPermissionNotice] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitResult, setSubmitResult] = useState<SubmitIssueResult | null>(
    null,
  );
  const [destinationError, setDestinationError] = useState<string | null>(null);
  const [sessionExpiredNotice, setSessionExpiredNotice] = useState(false);

  const pendingSubmitKeyRef = useRef<{ signature: string; key: string } | null>(
    null,
  );
  const pendingDestKeyRef = useRef<{ signature: string; key: string } | null>(
    null,
  );
  const photoSeqRef = useRef(0);

  const deliveredOrdersQuery = useQuery<CustomerOrderListItem[]>({
    queryKey: supportQueryKeys.deliveredOrders(),
    enabled:
      !routeOrderId &&
      canQueryLive &&
      isOrdersBackendConfigured() &&
      hasOrdersAccessToken(),
    staleTime: 30_000,
    queryFn: async () => {
      const page = await fetchCustomerOrdersPage({ limit: 20 });
      return page.items.filter((item) => isDeliveredOrderStatus(item.status));
    },
  });

  const resolvedEligibleOrders = useMemo(
    () => deliveredOrdersQuery.data ?? [],
    [deliveredOrdersQuery.data],
  );

  const defaultUnboundFlow: ReportFlowMode = useMemo(() => {
    if (preferredFlow) {
      return preferredFlow;
    }
    const firstCategory = resolvedEligibleOrders[0]?.category
      .trim()
      .toUpperCase();
    return firstCategory === 'CLOTHING' ? 'clothing' : 'food';
  }, [preferredFlow, resolvedEligibleOrders]);

  const unboundFlow = routeOrderId
    ? null
    : (userSelectedFlow ?? defaultUnboundFlow);

  const unboundMatchingOrders = useMemo(() => {
    if (!unboundFlow || unboundFlow === 'general') {
      return [] as CustomerOrderListItem[];
    }
    return resolvedEligibleOrders.filter((order) => {
      const cat = order.category.trim().toUpperCase();
      return unboundFlow === 'clothing'
        ? cat === 'CLOTHING'
        : cat === 'FOOD' || cat === 'MEAT';
    });
  }, [resolvedEligibleOrders, unboundFlow]);

  const activeOrderId = useMemo(() => {
    if (routeOrderId) {
      return routeOrderId;
    }
    if (unboundFlow === 'general') {
      return null;
    }
    if (
      selectedPickerOrderId &&
      unboundMatchingOrders.some((order) => order.id === selectedPickerOrderId)
    ) {
      return selectedPickerOrderId;
    }
    return unboundMatchingOrders[0]?.id ?? null;
  }, [
    routeOrderId,
    selectedPickerOrderId,
    unboundFlow,
    unboundMatchingOrders,
  ]);

  const orderDetailQuery = useQuery<CustomerOrderDetail>({
    queryKey: ['customer', 'support', 'reportOrder', activeOrderId ?? 'none'],
    enabled:
      Boolean(activeOrderId) &&
      canQueryLive &&
      isOrdersBackendConfigured() &&
      hasOrdersAccessToken(),
    staleTime: 30_000,
    retry: false,
    queryFn: async () => {
      try {
        return await fetchCustomerOrderDetail(activeOrderId as string);
      } catch (error) {
        if (error instanceof LahmApiError && error.status === 401) {
          setSessionExpiredNotice(true);
          void clearAuthTokens().finally(() => {
            queryClient.removeQueries({ queryKey: supportQueryKeys.all });
          });
        }
        throw error;
      }
    },
  });

  const orderDetail = orderDetailQuery.data ?? null;

  const eligibility = useMemo<OrderFlowEligibility | null>(() => {
    if (!orderDetail) {
      return null;
    }
    return evaluateOrderReportEligibility({
      orderStatus: orderDetail.status,
      outletCategory: orderDetail.outlet.category,
      deliveredAt: orderDetail.deliveredAt,
      canReportIssueFlag: orderDetail.eligibleActions.canReportIssue,
      canRequestReturnFlag: orderDetail.eligibleActions.canRequestReturn,
    });
  }, [orderDetail]);

  const isFoodFlowAllowed = routeOrderId
    ? Boolean(eligibility?.canUseFoodFlow)
    : true;
  const isClothingFlowAllowed = routeOrderId
    ? Boolean(eligibility?.canUseClothingFlow)
    : true;

  const activeFlow: ReportFlowMode = useMemo(() => {
    if (!routeOrderId) {
      return unboundFlow ?? 'food';
    }

    if (
      userSelectedFlow &&
      ((userSelectedFlow === 'food' && isFoodFlowAllowed) ||
        (userSelectedFlow === 'clothing' && isClothingFlowAllowed) ||
        userSelectedFlow === 'general')
    ) {
      return userSelectedFlow;
    }

    if (preferredFlow) {
      if (preferredFlow === 'food' && isFoodFlowAllowed) {
        return 'food';
      }
      if (preferredFlow === 'clothing' && isClothingFlowAllowed) {
        return 'clothing';
      }
      if (preferredFlow === 'general') {
        return 'general';
      }
    }

    if (eligibility) {
      if (eligibility.canUseClothingFlow) {
        return 'clothing';
      }
      if (eligibility.canUseFoodFlow) {
        return 'food';
      }
      return 'general';
    }

    return 'general';
  }, [
    eligibility,
    isClothingFlowAllowed,
    isFoodFlowAllowed,
    preferredFlow,
    routeOrderId,
    unboundFlow,
    userSelectedFlow,
  ]);

  const destinationsQuery = useQuery<RefundDestinationItem[]>({
    queryKey: supportQueryKeys.refundDestinations(),
    enabled: canQueryLive,
    staleTime: 60_000,
    retry: (failureCount, error) =>
      error instanceof LahmApiError && error.status === 401
        ? false
        : failureCount < 1,
    queryFn: async () => {
      try {
        return await fetchRefundDestinations();
      } catch (error) {
        if (error instanceof LahmApiError && error.status === 401) {
          setSessionExpiredNotice(true);
          void clearAuthTokens().finally(() => {
            queryClient.removeQueries({ queryKey: supportQueryKeys.all });
          });
        }
        throw error;
      }
    },
  });

  const destinations = useMemo(
    () => destinationsQuery.data ?? [],
    [destinationsQuery.data],
  );

  const effectiveDestinationId = useMemo(() => {
    if (
      selectedDestinationId &&
      destinations.some((item) => item.id === selectedDestinationId)
    ) {
      return selectedDestinationId;
    }
    const defaultItem = destinations.find((item) => item.isDefault);
    return defaultItem?.id ?? destinations[0]?.id ?? null;
  }, [destinations, selectedDestinationId]);

  const effectiveItemQuantities = useMemo<Record<string, number>>(() => {
    if (!orderDetail) {
      return {};
    }
    if (itemSelectionState.orderId === orderDetail.id) {
      return itemSelectionState.quantities;
    }
    const firstItem = orderDetail.items[0];
    if (!firstItem) {
      return {};
    }
    return { [firstItem.id]: 1 };
  }, [itemSelectionState, orderDetail]);

  const reasonOptions = useMemo(
    () => getReasonsForFlow(activeFlow),
    [activeFlow],
  );

  const selectedReason: ReportReasonOption = useMemo(() => {
    const overrideCode = reasonOverrides[activeFlow];
    if (overrideCode) {
      const matched = reasonOptions.find((entry) => entry.code === overrideCode);
      if (matched) {
        return matched;
      }
    }
    if (initialTopic) {
      const matchedTopic = reasonOptions.find(
        (entry) =>
          entry.code === initialTopic || entry.ticketCategory === initialTopic,
      );
      if (matchedTopic) {
        return matchedTopic;
      }
    }
    return reasonOptions[0];
  }, [activeFlow, initialTopic, reasonOptions, reasonOverrides]);

  const selectFlow = useCallback(
    (nextFlow: ReportFlowMode) => {
      if (nextFlow === 'food' && !isFoodFlowAllowed) {
        return;
      }
      if (nextFlow === 'clothing' && !isClothingFlowAllowed) {
        return;
      }
      if (nextFlow !== activeFlow) {
        setPhotos([]);
        pendingSubmitKeyRef.current = null;
      }
      setSubmitError(null);
      setUserSelectedFlow(nextFlow);
    },
    [
      activeFlow,
      isClothingFlowAllowed,
      isFoodFlowAllowed,
      setPhotos,
      setSubmitError,
      setUserSelectedFlow,
    ],
  );

  const selectEligibleOrder = useCallback(
    (orderId: string) => {
      if (orderId !== activeOrderId) {
        setPhotos([]);
        pendingSubmitKeyRef.current = null;
      }
      setSelectedPickerOrderId(orderId);
      setItemSelectionState({ orderId: null, quantities: {} });
      setSubmitError(null);
    },
    [
      activeOrderId,
      setItemSelectionState,
      setPhotos,
      setSelectedPickerOrderId,
      setSubmitError,
    ],
  );

  const toggleItemSelection = useCallback(
    (itemId: string) => {
      if (!orderDetail) {
        return;
      }
      const currentMap = effectiveItemQuantities;
      const currentQty = currentMap[itemId] ?? 0;
      const nextMap = { ...currentMap };
      if (currentQty > 0) {
        delete nextMap[itemId];
      } else {
        nextMap[itemId] = 1;
      }
      setItemSelectionState({
        orderId: orderDetail.id,
        quantities: nextMap,
      });
    },
    [effectiveItemQuantities, orderDetail, setItemSelectionState],
  );

  const adjustItemQuantity = useCallback(
    (itemId: string, delta: number, maxQuantity: number) => {
      if (!orderDetail) {
        return;
      }
      const currentQty = effectiveItemQuantities[itemId] ?? 1;
      const nextQty = Math.min(Math.max(1, currentQty + delta), maxQuantity);
      setItemSelectionState({
        orderId: orderDetail.id,
        quantities: {
          ...effectiveItemQuantities,
          [itemId]: nextQty,
        },
      });
    },
    [effectiveItemQuantities, orderDetail, setItemSelectionState],
  );

  const selectReasonCode = useCallback(
    (code: string) => {
      setReasonOverrides((prev) => ({
        ...prev,
        [activeFlow]: code,
      }));
    },
    [activeFlow, setReasonOverrides],
  );

  const runPhotoUpload = useCallback(
    async (item: EvidencePhotoItem) => {
      if (isOffline) {
        setPhotos((prev) =>
          prev.map((entry) =>
            entry.localId === item.localId
              ? {
                  ...entry,
                  status: 'failed',
                  errorMessage: 'You are offline. Reconnect to upload.',
                }
              : entry,
          ),
        );
        return;
      }

      const purpose: EvidenceUploadPurpose =
        activeFlow === 'clothing'
          ? 'return_evidence'
          : activeFlow === 'food'
            ? 'refund_evidence'
            : 'support_attachment';

      try {
        const result = await uploadOrderEvidencePhoto({
          orderId: activeOrderId ?? undefined,
          purpose,
          file: {
            uri: item.localUri,
            name: item.fileName,
            type: item.mimeType,
            size: item.fileSize,
          },
        });

        setPhotos((prev) =>
          prev.map((entry) =>
            entry.localId === item.localId
              ? {
                  ...entry,
                  status: 'uploaded',
                  fileAssetId: result.fileAssetId,
                  errorMessage: null,
                }
              : entry,
          ),
        );
      } catch (error) {
        if (error instanceof LahmApiError && error.status === 401) {
          setSessionExpiredNotice(true);
          void clearAuthTokens().finally(() => {
            queryClient.removeQueries({ queryKey: supportQueryKeys.all });
          });
          return;
        }
        setPhotos((prev) =>
          prev.map((entry) =>
            entry.localId === item.localId
              ? {
                  ...entry,
                  status: 'failed',
                  errorMessage: extractErrorMessage(
                    error,
                    'Upload failed. Try again.',
                  ),
                }
              : entry,
          ),
        );
      }
    },
    [
      activeFlow,
      activeOrderId,
      isOffline,
      queryClient,
      setPhotos,
      setSessionExpiredNotice,
    ],
  );

  const pickPhoto = useCallback(
    async (source: 'camera' | 'library') => {
      setPermissionNotice(null);
      if (photos.length >= MAX_EVIDENCE_PHOTOS || submitResult) {
        return;
      }

      const permission =
        source === 'camera'
          ? await ImagePicker.requestCameraPermissionsAsync()
          : await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permission.granted) {
        setPermissionNotice(
          source === 'camera'
            ? 'Camera permission is needed to take an evidence photo. You can enable it in Settings or choose from your photo library.'
            : 'Photo library permission is needed to attach evidence images. You can enable it in device Settings.',
        );
        return;
      }

      const pickerResult =
        source === 'camera'
          ? await ImagePicker.launchCameraAsync({
              mediaTypes: ['images'],
              quality: 0.8,
            })
          : await ImagePicker.launchImageLibraryAsync({
              mediaTypes: ['images'],
              quality: 0.8,
              allowsMultipleSelection: false,
            });

      if (pickerResult.canceled || !pickerResult.assets[0]) {
        return;
      }

      const asset = pickerResult.assets[0];
      photoSeqRef.current += 1;
      const localId = `photo-${Date.now()}-${photoSeqRef.current}`;
      const mimeType = asset.mimeType?.trim() || 'image/jpeg';
      const fallbackExt = mimeType.split('/')[1] || 'jpg';
      const fileName = asset.fileName?.trim() || `evidence-${photoSeqRef.current}.${fallbackExt}`;

      const nextPhoto: EvidencePhotoItem = {
        localId,
        localUri: asset.uri,
        fileName,
        mimeType,
        fileSize: typeof asset.fileSize === 'number' ? asset.fileSize : null,
        status: 'uploading',
        fileAssetId: null,
        errorMessage: null,
      };

      setPhotos((prev) => [...prev, nextPhoto]);
      void runPhotoUpload(nextPhoto);
    },
    [
      photos.length,
      runPhotoUpload,
      setPermissionNotice,
      setPhotos,
      submitResult,
    ],
  );

  const retryPhotoUpload = useCallback(
    (localId: string) => {
      const target = photos.find((entry) => entry.localId === localId);
      if (!target) {
        return;
      }
      const resetItem: EvidencePhotoItem = {
        ...target,
        status: 'uploading',
        errorMessage: null,
      };
      setPhotos((prev) =>
        prev.map((entry) => (entry.localId === localId ? resetItem : entry)),
      );
      void runPhotoUpload(resetItem);
    },
    [photos, runPhotoUpload, setPhotos],
  );

  const removePhoto = useCallback(
    (localId: string) => {
      setPhotos((prev) => prev.filter((entry) => entry.localId !== localId));
    },
    [setPhotos],
  );

  const addDestinationMutation = useMutation({
    mutationFn: async (payload: NewRefundDestinationPayload) => {
      const signature = JSON.stringify([
        payload.destinationType,
        payload.accountHolderName,
        payload.upiId ?? null,
        payload.accountNumber ?? null,
        payload.ifscCode ?? null,
      ]);
      const idempotencyKey =
        pendingDestKeyRef.current?.signature === signature
          ? pendingDestKeyRef.current.key
          : createOrderIdempotencyKey();
      pendingDestKeyRef.current = { signature, key: idempotencyKey };
      return createRefundDestination(payload, idempotencyKey);
    },
    onSuccess: (created) => {
      pendingDestKeyRef.current = null;
      setDestinationError(null);
      setSelectedDestinationId(created.id);
      queryClient.setQueryData<RefundDestinationItem[]>(
        supportQueryKeys.refundDestinations(),
        (prev) => (prev ? [created, ...prev.filter((d) => d.id !== created.id)] : [created]),
      );
      void queryClient.invalidateQueries({
        queryKey: supportQueryKeys.refundDestinations(),
      });
    },
    onError: (error) => {
      if (error instanceof LahmApiError && error.status === 401) {
        pendingDestKeyRef.current = null;
        setSessionExpiredNotice(true);
        void clearAuthTokens().finally(() => {
          queryClient.removeQueries({ queryKey: supportQueryKeys.all });
        });
        return;
      }
      if (error instanceof LahmApiError && error.status && error.status < 500) {
        pendingDestKeyRef.current = null;
      }
      setDestinationError(
        extractErrorMessage(
          error,
          'Could not save refund destination. Please check the details and try again.',
        ),
      );
    },
  });

  const saveNewDestination = useCallback(
    async (payload: NewRefundDestinationPayload): Promise<boolean> => {
      if (isOffline) {
        setDestinationError(
          'You are offline. Reconnect before saving a refund destination.',
        );
        return false;
      }
      if (!effectiveAuthenticated || !isBackendConfigured) {
        setDestinationError('Refund destination service is unavailable.');
        return false;
      }
      if (addDestinationMutation.isPending) {
        return false;
      }
      setDestinationError(null);
      try {
        await addDestinationMutation.mutateAsync(payload);
        return true;
      } catch {
        return false;
      }
    },
    [
      addDestinationMutation,
      effectiveAuthenticated,
      isBackendConfigured,
      isOffline,
      setDestinationError,
    ],
  );

  const selectedItemIds = useMemo(
    () =>
      Object.entries(effectiveItemQuantities)
        .filter(([, qty]) => qty > 0)
        .map(([id]) => id),
    [effectiveItemQuantities],
  );

  const uploadedAssetIds = useMemo(
    () =>
      photos
        .filter(
          (entry): entry is EvidencePhotoItem & { fileAssetId: string } =>
            entry.status === 'uploaded' && Boolean(entry.fileAssetId),
        )
        .map((entry) => entry.fileAssetId),
    [photos],
  );

  const hasUploadingPhotos = photos.some(
    (entry) => entry.status === 'uploading',
  );
  const trimmedDescription = description.trim();
  const requiresOrderEvidence = activeFlow === 'food' || activeFlow === 'clothing';

  const descriptionValidationError =
    validationAttempted && trimmedDescription.length < 10
      ? 'Please describe the problem in at least 10 characters.'
      : undefined;

  const photoValidationError =
    validationAttempted &&
    requiresOrderEvidence &&
    uploadedAssetIds.length === 0 &&
    !hasUploadingPhotos
      ? 'Please attach and upload at least one photo as evidence.'
      : undefined;

  const itemSelectionError =
    validationAttempted &&
    requiresOrderEvidence &&
    orderDetail &&
    selectedItemIds.length === 0
      ? 'Select at least one affected item from your order.'
      : undefined;

  const submitMutation = useMutation({
    mutationFn: async () => {
      const signature = JSON.stringify([
        activeFlow,
        orderDetail?.id ?? null,
        selectedReason.code,
        trimmedDescription,
        uploadedAssetIds,
        effectiveItemQuantities,
        effectiveDestinationId ?? null,
      ]);
      const idempotencyKey =
        pendingSubmitKeyRef.current?.signature === signature
          ? pendingSubmitKeyRef.current.key
          : createOrderIdempotencyKey();
      pendingSubmitKeyRef.current = { signature, key: idempotencyKey };

      if (activeFlow === 'clothing') {
        if (!orderDetail) {
          throw new LahmApiError({
            code: 'VALIDATION_ERROR',
            message: 'Select a delivered clothing order first.',
          });
        }
        return submitClothingReturn(
          orderDetail.id,
          {
            items: selectedItemIds.map((orderItemId) => ({
              orderItemId,
              quantity: effectiveItemQuantities[orderItemId] ?? 1,
            })),
            reasonCode: selectedReason.code,
            description: trimmedDescription,
            evidenceAssetIds: uploadedAssetIds,
            ...(effectiveDestinationId
              ? { refundDestinationId: effectiveDestinationId }
              : {}),
          },
          idempotencyKey,
        );
      }

      if (activeFlow === 'food') {
        if (!orderDetail) {
          throw new LahmApiError({
            code: 'VALIDATION_ERROR',
            message: 'Select a delivered food or meat order first.',
          });
        }
        return submitOrderRefundEvidence(
          orderDetail.id,
          {
            itemIds: selectedItemIds,
            category: selectedReason.code,
            description: trimmedDescription,
            evidenceAssetIds: uploadedAssetIds,
            ...(effectiveDestinationId
              ? { refundDestinationId: effectiveDestinationId }
              : {}),
          },
          idempotencyKey,
        );
      }

      const ticketCategory = selectedReason.ticketCategory ?? 'other';
      const ticket = await createSupportTicket(
        {
          category: ticketCategory,
          subject: `${selectedReason.label}${
            orderDetail ? ` — ${orderDetail.outlet.name}` : ''
          }`.slice(0, 180),
          message: trimmedDescription,
          ...(orderDetail ? { orderId: orderDetail.id } : {}),
          ...(uploadedAssetIds.length > 0
            ? { attachmentAssetIds: uploadedAssetIds }
            : {}),
        },
        idempotencyKey,
      );

      return {
        referenceCode: ticket.ticketNumber.startsWith('#')
          ? ticket.ticketNumber
          : `#${ticket.ticketNumber}`,
        ticketId: ticket.id,
        kind: 'ticket' as const,
        message:
          'Our team will review your request. You will be asked to confirm before the issue is closed.',
      };
    },
    onSuccess: (result) => {
      pendingSubmitKeyRef.current = null;
      setSubmitError(null);
      setSubmitResult(result);
      void queryClient.invalidateQueries({ queryKey: supportQueryKeys.all });
      void queryClient.invalidateQueries({ queryKey: ['customer', 'orders'] });
    },
    onError: (error) => {
      if (error instanceof LahmApiError && error.status === 401) {
        pendingSubmitKeyRef.current = null;
        setSessionExpiredNotice(true);
        void clearAuthTokens().finally(() => {
          queryClient.removeQueries({ queryKey: supportQueryKeys.all });
        });
        return;
      }
      if (error instanceof LahmApiError && error.status && error.status < 500) {
        pendingSubmitKeyRef.current = null;
      }
      setSubmitError(
        extractErrorMessage(
          error,
          'Could not submit your request due to a network issue. Your details are still here; please try again.',
        ),
      );
    },
  });

  const submitForm = useCallback(() => {
    if (submitResult || submitMutation.isPending) {
      return;
    }
    setValidationAttempted(true);
    setSubmitError(null);

    if (isOffline) {
      setSubmitError(
        'You are offline. Your form details and uploaded photos stay saved; reconnect and try again.',
      );
      return;
    }

    if (!effectiveAuthenticated || !isBackendConfigured) {
      setSubmitError('Support submission service is currently unavailable.');
      return;
    }

    if (hasUploadingPhotos) {
      setSubmitError(
        'Wait for your photo uploads to finish before submitting.',
      );
      return;
    }

    if (trimmedDescription.length < 10) {
      return;
    }

    if (requiresOrderEvidence) {
      if (
        !orderDetail ||
        (activeFlow === 'food' && !eligibility?.canUseFoodFlow) ||
        (activeFlow === 'clothing' && !eligibility?.canUseClothingFlow)
      ) {
        setSubmitError(
          eligibility?.lockReason ??
            'Select an eligible delivered order matching this request category.',
        );
        return;
      }

      if (selectedItemIds.length === 0 || uploadedAssetIds.length === 0) {
        return;
      }
    }

    submitMutation.mutate();
  }, [
    activeFlow,
    effectiveAuthenticated,
    eligibility?.canUseClothingFlow,
    eligibility?.canUseFoodFlow,
    eligibility?.lockReason,
    hasUploadingPhotos,
    isBackendConfigured,
    isOffline,
    orderDetail,
    requiresOrderEvidence,
    selectedItemIds.length,
    setSubmitError,
    setValidationAttempted,
    submitMutation,
    submitResult,
    trimmedDescription.length,
    uploadedAssetIds.length,
  ]);

  const openDeviceSettings = useCallback(() => {
    void Linking.openSettings();
  }, []);

  const dismissPermissionNotice = useCallback(() => {
    setPermissionNotice(null);
  }, [setPermissionNotice]);

  const dismissSessionExpiredNotice = useCallback(() => {
    setSessionExpiredNotice(false);
  }, [setSessionExpiredNotice]);

  const clearDestinationError = useCallback(() => {
    setDestinationError(null);
  }, [setDestinationError]);

  const hasUnsavedChanges = Boolean(
    !submitResult &&
      (trimmedDescription.length > 0 || photos.length > 0),
  );

  return {
    isAuthenticated: effectiveAuthenticated,
    isBackendConfigured,
    isOffline,
    routeOrderId,
    activeFlow,
    isFoodFlowAllowed,
    isClothingFlowAllowed,
    eligibleOrders: resolvedEligibleOrders,
    orderDetail,
    eligibility,
    isLoadingContext:
      canQueryLive &&
      (orderDetailQuery.isLoading ||
        (!routeOrderId && deliveredOrdersQuery.isLoading)),
    contextLoadError:
      orderDetailQuery.isError && routeOrderId
        ? extractErrorMessage(
            orderDetailQuery.error,
            'Could not load order details for reporting.',
          )
        : null,
    itemQuantities: effectiveItemQuantities,
    reasonOptions,
    selectedReason,
    description,
    setDescription,
    descriptionValidationError,
    itemSelectionError,
    photoValidationError,
    photos,
    maxPhotos: MAX_EVIDENCE_PHOTOS,
    hasUploadingPhotos,
    permissionNotice,
    openDeviceSettings,
    dismissPermissionNotice,
    destinations,
    isLoadingDestinations: canQueryLive && destinationsQuery.isLoading,
    destinationsLoadError: destinationsQuery.isError
      ? extractErrorMessage(
          destinationsQuery.error,
          'Could not load saved refund destinations.',
        )
      : null,
    selectedDestinationId: effectiveDestinationId,
    setSelectedDestinationId,
    isSavingDestination: addDestinationMutation.isPending,
    destinationError,
    clearDestinationError,
    saveNewDestination,
    isSubmitting: submitMutation.isPending,
    submitError,
    submitResult,
    sessionExpiredNotice: sessionExpiredNotice && !effectiveAuthenticated,
    hasUnsavedChanges,
    selectFlow,
    selectEligibleOrder,
    toggleItemSelection,
    adjustItemQuantity,
    selectReasonCode,
    pickPhoto,
    retryPhotoUpload,
    removePhoto,
    submitForm,
    dismissSessionExpiredNotice,
    refetchDestinations: () => destinationsQuery.refetch(),
  };
}
