/**
 * Orders — the customer's own orders across every tenant.
 *
 * Reads `GET /orders/me` for the list and `GET /orders/:id` for the detail.
 * Both endpoints come from `storeApi` in `tenant-api.ts`.
 *
 * Hooks:
 *   - `useMyOrders({ page?, limit? })` — paginated list
 *   - `useOrder(orderId)` — single order detail
 */

"use client"

import { useCallback, useEffect, useState } from "react"
import { storeApi, type PublicOrder } from "../api/tenant-api"
import { useAuthStore, useAuthHasHydrated } from "../stores/auth-store"

export interface OrdersMeta {
  total: number
  totalPages: number
}

// ─── List ──────────────────────────────────────────────────────────

export interface UseMyOrdersOptions {
  page?: number
  limit?: number
  tenantId?: string
}

export function useMyOrders(opts: UseMyOrdersOptions = {}) {
  const { page = 1, limit = 50, tenantId } = opts

  const hasHydrated = useAuthHasHydrated()
  const isSignedIn  = useAuthStore((s) => s.isAuthenticated)
  const [orders, setOrders] = useState<PublicOrder[]>([])
  const [meta,   setMeta]   = useState<OrdersMeta>({ total: 0, totalPages: 0 })
  const [loading, setLoading] = useState(false)
  const [loaded,  setLoaded]  = useState(false)
  const [error,   setError]   = useState<string | null>(null)

  const refresh = useCallback(async () => {
    if (!isSignedIn) return
    setLoading(true)
    setError(null)
    try {
      const res = await storeApi.getMyOrders({ page, limit, tenantId })
      setOrders(res.data)
      setMeta({ total: res.meta.total, totalPages: res.meta.totalPages })
      setLoaded(true)
    } catch (err: any) {
      setError(err?.response?.data?.message ?? "Could not load orders")
    } finally {
      setLoading(false)
    }
  }, [isSignedIn, page, limit, tenantId])

  useEffect(() => {
    // Wait for Zustand to rehydrate from localStorage before checking auth state
    if (!hasHydrated) return
    if (!isSignedIn) {
      setOrders([])
      setLoaded(false)
      return
    }
    refresh()
  }, [hasHydrated, isSignedIn, refresh])

  return { orders, meta, loading, loaded, error, refresh }
}

// ─── Detail ────────────────────────────────────────────────────────

export function useOrder(orderId: string | undefined | null) {
  const hasHydrated = useAuthHasHydrated()
  const isSignedIn  = useAuthStore((s) => s.isAuthenticated)
  const [order, setOrder] = useState<PublicOrder | null>(null)
  const [loading, setLoading] = useState(true) // start loading so we don't flash "not found"
  const [loaded,  setLoaded]  = useState(false)
  const [error,   setError]   = useState<string | null>(null)

  const refresh = useCallback(async () => {
    if (!orderId || !isSignedIn) return
    setLoading(true)
    setError(null)
    try {
      const data = await storeApi.getOrder(orderId)
      setOrder(data)
      setLoaded(true)
    } catch (err: any) {
      const status = err?.response?.status
      if (status === 401 || status === 403) {
        // Token expired or order belongs to a different account — treat as
        // auth error, not "not found", so the page prompts re-sign-in.
        setError("auth")
      } else {
        setError(err?.response?.data?.message ?? "Could not load order")
      }
    } finally {
      setLoading(false)
    }
  }, [orderId, isSignedIn])

  useEffect(() => {
    // Wait for Zustand to rehydrate from localStorage before checking auth state
    if (!hasHydrated) return
    if (!orderId || !isSignedIn) {
      setOrder(null)
      setLoaded(false)
      setLoading(false)
      return
    }
    refresh()
  }, [hasHydrated, orderId, isSignedIn, refresh])

  return { order, loading, loaded, error, refresh }
}
