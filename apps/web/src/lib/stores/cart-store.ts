// lib/stores/cart-store.ts
import { create }                     from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { PublicProduct }         from '../api/tenant-api';

/**
 * Cart items now carry their own tenant info so a single cart can hold
 * items from multiple places (multi-vendor marketplace pattern).
 * The business / single-tenant dashboards can still filter by tenantId
 * when they only care about one vendor at a time.
 */
export interface CartItem {
  productId:   string;
  name:        string;
  price:       number;
  image:       string | null;
  quantity:    number;
  notes:       string;
  categoryId:  string | null;
  // Per-item tenant tracking
  tenantId:    string;
  tenantName:  string;
}

export type OrderType = 'DINE_IN' | 'TAKEAWAY';

/** Shape used by callers when adding a new item to the cart */
export interface AddCartItemInput {
  product:    PublicProduct;
  tenantId:   string;
  tenantName: string;
  quantity?:  number;
  notes?:     string;
}

interface CartState {
  // ── Order-level state ──────────────────────────────────────────
  orderType:   OrderType;
  tableId:     string | null;
  notes:       string;
  items:       CartItem[];

  // ── Computed ───────────────────────────────────────────────────
  itemCount:   number;
  subtotal:    number;

  // ── Actions ────────────────────────────────────────────────────
  addItem:        (input: AddCartItemInput) => void;
  removeItem:     (productId: string) => void;
  updateQty:      (productId: string, qty: number) => void;
  updateNotes:    (productId: string, notes: string) => void;
  setOrderType:   (type: OrderType) => void;
  setTableId:     (tableId: string | null) => void;
  setCartNotes:   (notes: string) => void;
  clearCart:      () => void;
  /** Remove every item belonging to a given tenant */
  clearTenant:    (tenantId: string) => void;
}

function computeTotals(items: CartItem[]) {
  return {
    itemCount: items.reduce((s, i) => s + i.quantity, 0),
    subtotal:  items.reduce((s, i) => s + i.price * i.quantity, 0),
  };
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      orderType:  'TAKEAWAY',
      tableId:    null,
      notes:      '',
      items:      [],
      itemCount:  0,
      subtotal:   0,

      addItem: ({ product, tenantId, tenantName, quantity = 1, notes = '' }) => {
        const items = [...get().items];
        // Match by productId AND tenantId — same dish from different
        // tenants stays as two separate cart lines.
        const idx = items.findIndex(
          (i) => i.productId === product.id && i.tenantId === tenantId,
        );

        if (idx >= 0) {
          items[idx] = {
            ...items[idx],
            quantity: items[idx].quantity + quantity,
          };
        } else {
          items.push({
            productId:  product.id,
            name:       product.name,
            price:      product.price,
            image:      product.images?.[0] ?? null,
            quantity,
            notes,
            categoryId: product.categoryId,
            tenantId,
            tenantName,
          });
        }

        set({ items, ...computeTotals(items) });
      },

      removeItem: (productId) => {
        const items = get().items.filter((i) => i.productId !== productId);
        set({ items, ...computeTotals(items) });
      },

      updateQty: (productId, qty) => {
        if (qty < 1) { get().removeItem(productId); return; }
        const items = get().items.map((i) =>
          i.productId === productId ? { ...i, quantity: qty } : i,
        );
        set({ items, ...computeTotals(items) });
      },

      updateNotes: (productId, notes) => {
        const items = get().items.map((i) =>
          i.productId === productId ? { ...i, notes } : i,
        );
        set({ items });
      },

      setOrderType:  (orderType)  => set({ orderType }),
      setTableId:    (tableId)    => set({ tableId }),
      setCartNotes:  (notes)      => set({ notes }),

      clearCart: () =>
        set({ items: [], itemCount: 0, subtotal: 0, notes: '', tableId: null }),

      clearTenant: (tenantId) => {
        const items = get().items.filter((i) => i.tenantId !== tenantId);
        set({ items, ...computeTotals(items) });
      },
    }),
    {
      name:    'mikrochop-cart',
      storage: createJSONStorage(() => localStorage),
      // Bump when the cart shape changes. Old persisted state is
      // discarded by returning a fresh empty cart from the migrator.
      version: 2,
      migrate: () => ({
        orderType:  'TAKEAWAY' as OrderType,
        tableId:    null,
        notes:      '',
        items:      [],
        itemCount:  0,
        subtotal:   0,
      }),
    },
  ),
);

// ── Selectors ─────────────────────────────────────────────────────────────────

export const useCartItems    = () => useCartStore((s) => s.items);
export const useCartCount    = () => useCartStore((s) => s.itemCount);
export const useCartSubtotal = () => useCartStore((s) => s.subtotal);

/** Items belonging to a specific tenant — useful for single-tenant dashboards */
export const useTenantCartItems = (tenantId: string) =>
  useCartStore((s) => s.items.filter((i) => i.tenantId === tenantId));

/** Distinct tenant IDs currently represented in the cart */
export const useCartTenants = () =>
  useCartStore((s) => Array.from(new Set(s.items.map((i) => i.tenantId))));

/** Quantity of a specific product from a specific tenant in the cart */
export const useItemQty = (productId: string, tenantId: string) =>
  useCartStore(
    (s) =>
      s.items.find((i) => i.productId === productId && i.tenantId === tenantId)
        ?.quantity ?? 0,
  );
