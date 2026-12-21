"use client"

/**
 * Marketplace cart hook — adapter over the production `useCartStore`.
 *
 * Marketplace UI talks in places + dishes; the underlying store talks in
 * tenants + products. This adapter:
 *  - maps my display shape ↔ the store's PublicProduct shape
 *  - maps FulfillmentMode ↔ OrderType (backend enum)
 *  - lets a single cart hold items from multiple places (multi-vendor)
 */

import { useCallback, useMemo } from "react"
import { useCartStore, type OrderType } from "@/lib/stores/cart-store"
import type { PublicProduct } from "@/lib/api/tenant-api"
import type { FulfillmentMode } from "../place-card"

// ── Display-shape types used by the marketplace UI ───────────────────

export interface CartItem {
  id: string
  name: string
  price: number
  image: string
  placeName: string
  placeId: string
  qty: number
}

export type AddCartItemInput = Omit<CartItem, "qty">

// ── Enum mapping ─────────────────────────────────────────────────────

function fulfillmentToOrderType(mode: FulfillmentMode): OrderType {
  switch (mode) {
    case "dine-in":
      return "DINE_IN"
    case "takeaway":
      return "TAKEAWAY"
  }
}

function orderTypeToFulfillment(type: OrderType): FulfillmentMode {
  switch (type) {
    case "DINE_IN":
      return "dine-in"
    case "TAKEAWAY":
      return "takeaway"
    default:
      // Stale persisted values (e.g. legacy "DELIVERY") fall back safely.
      return "takeaway"
  }
}

// ── Hook ─────────────────────────────────────────────────────────────

export function useCart() {
  // Selectors — each call subscribes only to the slice it reads.
  const storeItems = useCartStore((s) => s.items)
  const itemCount = useCartStore((s) => s.itemCount)
  const subtotal = useCartStore((s) => s.subtotal)
  const orderType = useCartStore((s) => s.orderType)

  const addItem = useCartStore((s) => s.addItem)
  const updateQty = useCartStore((s) => s.updateQty)
  const removeItem = useCartStore((s) => s.removeItem)
  const clearCart = useCartStore((s) => s.clearCart)
  const setOrderType = useCartStore((s) => s.setOrderType)

  // Re-shape store items into marketplace UI shape — each item carries
  // its own tenant info now, so multiple places coexist in the cart.
  const items: CartItem[] = useMemo(
    () =>
      storeItems.map((it) => ({
        id: it.productId,
        name: it.name,
        price: it.price,
        image: it.image ?? "",
        placeName: it.tenantName,
        placeId: it.tenantId,
        qty: it.quantity,
      })),
    [storeItems]
  )

  const fulfillmentMode = orderTypeToFulfillment(orderType)

  const setFulfillmentMode = useCallback(
    (mode: FulfillmentMode) => setOrderType(fulfillmentToOrderType(mode)),
    [setOrderType]
  )

  /**
   * Add an item from any place — the cart now happily holds items from
   * multiple tenants at the same time.
   */
  const add = useCallback(
    (item: AddCartItemInput) => {
      // Synthesize a minimal PublicProduct — only the fields the store
      // touches matter here. Rest are filler for typing.
      const product: PublicProduct = {
        id: item.id,
        name: item.name,
        description: null,
        price: item.price,
        compareAtPrice: null,
        images: item.image ? [item.image] : [],
        categoryId: null,
        category: null,
        isAvailable: true,
        isFeatured: false,
        status: "ACTIVE",
        prepTime: null,
        isVegan: false,
        isVegetarian: false,
        isGlutenFree: false,
        isHalal: false,
        isKosher: false,
        calories: null,
        sortOrder: 0,
      }
      addItem({
        product,
        tenantId: item.placeId,
        tenantName: item.placeName,
        quantity: 1,
      })
    },
    [addItem]
  )

  const increment = useCallback(
    (id: string) => {
      const current = useCartStore.getState().items.find((i) => i.productId === id)
      if (current) updateQty(id, current.quantity + 1)
    },
    [updateQty]
  )

  const decrement = useCallback(
    (id: string) => {
      const current = useCartStore.getState().items.find((i) => i.productId === id)
      if (current) updateQty(id, current.quantity - 1)
    },
    [updateQty]
  )

  const remove = useCallback((id: string) => removeItem(id), [removeItem])
  const clear = useCallback(() => clearCart(), [clearCart])

  return {
    items,
    count: itemCount,
    subtotal,
    fulfillmentMode,
    setFulfillmentMode,
    add,
    increment,
    decrement,
    remove,
    clear,
  }
}
