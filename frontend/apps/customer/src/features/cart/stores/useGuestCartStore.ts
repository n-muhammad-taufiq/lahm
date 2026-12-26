import { create } from 'zustand';
import { useCustomerHomeStore } from '../../home/stores/useCustomerHomeStore';

export type GuestCartItem = {
  key: string;
  outletProductId: string;
  productId: string;
  variantId: string;
  name: string;
  variantLabel?: string | null;
  imageUrl?: string | null;
  unitPrice: number;
  quantity: number;
  isAvailable: boolean;
  minOrderQty: number;
  maxOrderQty: number | null;
  orderQtyStep: number;
  availableStock: number | null;
};

export type GuestCartAddInput = Omit<GuestCartItem, 'quantity'> & {
  quantity: number;
};

export type GuestCartOutletRef = {
  id: string;
  name: string;
};

export type GuestCartAddResult = 'added' | 'conflict' | 'limit_reached';

type GuestCartState = {
  outletId: string | null;
  outletName: string | null;
  items: GuestCartItem[];
  addItem: (outlet: GuestCartOutletRef, item: GuestCartAddInput) => GuestCartAddResult;
  clearAndAdd: (outlet: GuestCartOutletRef, item: GuestCartAddInput) => void;
  updateQuantity: (key: string, nextQuantity: number) => void;
  clearCart: () => void;
};

function syncDistinctCount(items: readonly GuestCartItem[]): void {
  useCustomerHomeStore.getState().setGuestDistinctCartCount(items.length);
}

function roundToThousandths(value: number): number {
  return Math.round(value * 1000) / 1000;
}

function clampToMax(
  desired: number,
  maxOrderQty: number | null,
  availableStock: number | null,
): number {
  let cap = Number.POSITIVE_INFINITY;
  if (maxOrderQty !== null && Number.isFinite(maxOrderQty) && maxOrderQty > 0) {
    cap = Math.min(cap, maxOrderQty);
  }
  if (availableStock !== null && Number.isFinite(availableStock) && availableStock >= 0) {
    cap = Math.min(cap, availableStock);
  }
  return roundToThousandths(Math.min(desired, cap));
}

/**
 * In-memory local guest cart store (single outlet at a time).
 * Prices are informational only until backend checkout verification.
 * Note: Persist with AsyncStorage in a dedicated follow-up before CUS-CART-001.
 */
export const useGuestCartStore = create<GuestCartState>((set, get) => ({
  outletId: null,
  outletName: null,
  items: [],

  addItem: (outlet, input) => {
    const state = get();
    if (
      state.outletId !== null &&
      state.outletId !== outlet.id &&
      state.items.length > 0
    ) {
      return 'conflict';
    }

    const existing = state.items.find((item) => item.key === input.key);
    const maxAllowed = clampToMax(
      existing ? roundToThousandths(existing.quantity + input.quantity) : input.quantity,
      input.maxOrderQty,
      input.availableStock,
    );

    if (existing && maxAllowed <= existing.quantity) {
      return 'limit_reached';
    }
    if (!existing && maxAllowed <= 0) {
      return 'limit_reached';
    }

    const nextItems = existing
      ? state.items.map((item) =>
          item.key === input.key
            ? {
                ...item,
                quantity: maxAllowed,
                variantLabel: input.variantLabel ?? item.variantLabel ?? null,
                imageUrl: input.imageUrl ?? item.imageUrl ?? null,
                unitPrice: input.unitPrice,
                isAvailable: input.isAvailable,
                minOrderQty: input.minOrderQty,
                maxOrderQty: input.maxOrderQty,
                orderQtyStep: input.orderQtyStep,
                availableStock: input.availableStock,
              }
            : item,
        )
      : [
          ...state.items,
          {
            key: input.key,
            outletProductId: input.outletProductId,
            productId: input.productId,
            variantId: input.variantId,
            name: input.name,
            variantLabel: input.variantLabel ?? null,
            imageUrl: input.imageUrl ?? null,
            unitPrice: input.unitPrice,
            quantity: maxAllowed,
            isAvailable: input.isAvailable,
            minOrderQty: input.minOrderQty,
            maxOrderQty: input.maxOrderQty,
            orderQtyStep: input.orderQtyStep,
            availableStock: input.availableStock,
          },
        ];

    set({
      outletId: outlet.id,
      outletName: outlet.name,
      items: nextItems,
    });
    syncDistinctCount(nextItems);
    return 'added';
  },

  clearAndAdd: (outlet, input) => {
    const cappedQty = clampToMax(
      input.quantity,
      input.maxOrderQty,
      input.availableStock,
    );
    if (cappedQty <= 0) {
      set({ outletId: null, outletName: null, items: [] });
      syncDistinctCount([]);
      return;
    }

    const nextItems: GuestCartItem[] = [
      {
        key: input.key,
        outletProductId: input.outletProductId,
        productId: input.productId,
        variantId: input.variantId,
        name: input.name,
        variantLabel: input.variantLabel ?? null,
        imageUrl: input.imageUrl ?? null,
        unitPrice: input.unitPrice,
        quantity: cappedQty,
        isAvailable: input.isAvailable,
        minOrderQty: input.minOrderQty,
        maxOrderQty: input.maxOrderQty,
        orderQtyStep: input.orderQtyStep,
        availableStock: input.availableStock,
      },
    ];

    set({
      outletId: outlet.id,
      outletName: outlet.name,
      items: nextItems,
    });
    syncDistinctCount(nextItems);
  },

  updateQuantity: (key, nextQuantity) => {
    const state = get();
    const target = state.items.find((item) => item.key === key);
    if (!target) {
      return;
    }

    if (nextQuantity <= 0) {
      const nextItems = state.items.filter((item) => item.key !== key);
      const isEmpty = nextItems.length === 0;
      set({
        outletId: isEmpty ? null : state.outletId,
        outletName: isEmpty ? null : state.outletName,
        items: nextItems,
      });
      syncDistinctCount(nextItems);
      return;
    }

    const cappedQty = clampToMax(
      nextQuantity,
      target.maxOrderQty,
      target.availableStock,
    );
    const nextItems = state.items.map((item) =>
      item.key === key ? { ...item, quantity: cappedQty } : item,
    );
    set({ items: nextItems });
    syncDistinctCount(nextItems);
  },

  clearCart: () => {
    set({ outletId: null, outletName: null, items: [] });
    syncDistinctCount([]);
  },
}));

/** Distinct product count (includes unavailable items) per CUS-F07. */
export function getGuestDistinctCount(items: readonly GuestCartItem[]): number {
  return items.length;
}

/** Informational guest subtotal only — backend recomputes authoritative totals at checkout. */
export function getGuestSubtotal(items: readonly GuestCartItem[]): number {
  return items.reduce((sum, item) => {
    if (!item.isAvailable) {
      return sum;
    }
    return sum + item.unitPrice * item.quantity;
  }, 0);
}
