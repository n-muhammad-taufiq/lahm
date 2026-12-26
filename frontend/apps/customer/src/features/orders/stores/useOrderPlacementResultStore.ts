import { create } from 'zustand';
import type {
  OrderPlacementContextSnapshot,
  OrderPlacementOutcome,
  OrderResultErrorInfo,
  PlacedOrderResultSummary,
} from '../types/orderResult.types';

type OrderPlacementResultState = {
  outcome: OrderPlacementOutcome | null;
  snapshot: OrderPlacementContextSnapshot | null;
  placedOrder: PlacedOrderResultSummary | null;
  errorInfo: OrderResultErrorInfo | null;
  idempotencyKey: string | null;
  setPlacedResult: (params: {
    snapshot: OrderPlacementContextSnapshot;
    placedOrder: PlacedOrderResultSummary;
  }) => void;
  setFailedResult: (params: {
    snapshot: OrderPlacementContextSnapshot;
    errorInfo: OrderResultErrorInfo;
    idempotencyKey: string;
  }) => void;
  setUncertainResult: (params: {
    snapshot: OrderPlacementContextSnapshot;
    idempotencyKey: string;
    errorInfo?: OrderResultErrorInfo | null;
  }) => void;
  promoteReconciledOrder: (params: {
    placedOrder: PlacedOrderResultSummary;
    snapshot?: OrderPlacementContextSnapshot;
  }) => void;
  updateRetryContext: (params: {
    snapshot: OrderPlacementContextSnapshot;
    idempotencyKey: string;
  }) => void;
  clearOrderResult: () => void;
};

/**
 * Ephemeral memory-only store passing post-checkout outcome and retry context
 * cleanly between CartCheckoutScreen and OrderPlacementResultScreen (/order-result).
 */
export const useOrderPlacementResultStore = create<OrderPlacementResultState>(
  (set, get) => ({
    outcome: null,
    snapshot: null,
    placedOrder: null,
    errorInfo: null,
    idempotencyKey: null,

    setPlacedResult: ({ snapshot, placedOrder }) =>
      set({
        outcome: 'placed',
        snapshot,
        placedOrder,
        errorInfo: null,
        idempotencyKey: null,
      }),

    setFailedResult: ({ snapshot, errorInfo, idempotencyKey }) =>
      set({
        outcome: 'failed',
        snapshot,
        placedOrder: null,
        errorInfo,
        idempotencyKey,
      }),

    setUncertainResult: ({ snapshot, idempotencyKey, errorInfo = null }) =>
      set({
        outcome: 'uncertain',
        snapshot,
        placedOrder: null,
        errorInfo,
        idempotencyKey,
      }),

    promoteReconciledOrder: ({ placedOrder, snapshot }) =>
      set({
        outcome: 'placed',
        snapshot: snapshot ?? get().snapshot,
        placedOrder,
        errorInfo: null,
        idempotencyKey: null,
      }),

    updateRetryContext: ({ snapshot, idempotencyKey }) =>
      set({
        snapshot,
        idempotencyKey,
        errorInfo: null,
      }),

    clearOrderResult: () =>
      set({
        outcome: null,
        snapshot: null,
        placedOrder: null,
        errorInfo: null,
        idempotencyKey: null,
      }),
  }),
);
