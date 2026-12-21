/**
 * Store (tenant) hooks for the consumer marketplace.
 *
 *   - `useStore(slug)`        → /storefront/:slug
 *   - `useStoreMenu(slug)`    → /storefront/:slug/menu (tenant + categories + products)
 *   - `useStoreReviews(slug)` → /storefront/:slug/reviews (paginated)
 *
 * Server-fetched; client-cached for the lifetime of the component tree.
 */

"use client"

import { useCallback, useEffect, useState } from "react"
import {
  storeApi,
  type PublicTenant,
  type PublicReview,
  type StoreMenuResponse,
} from "../api/tenant-api"

interface AsyncState<T> {
  data: T | null
  loading: boolean
  loaded: boolean
  error: string | null
}

function useAsyncFetch<T>(
  key: string | null | undefined,
  fetcher: () => Promise<T>,
): AsyncState<T> & { refresh: () => Promise<void> } {
  const [state, setState] = useState<AsyncState<T>>({
    data: null,
    loading: false,
    loaded: false,
    error: null,
  })

  const refresh = useCallback(async () => {
    if (!key) return
    setState((s) => ({ ...s, loading: true, error: null }))
    try {
      const data = await fetcher()
      setState({ data, loading: false, loaded: true, error: null })
    } catch (err: any) {
      setState((s) => ({
        ...s,
        loading: false,
        error: err?.response?.data?.message ?? err?.message ?? "Request failed",
      }))
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  useEffect(() => {
    if (!key) {
      setState({ data: null, loading: false, loaded: false, error: null })
      return
    }
    refresh()
  }, [key, refresh])

  return { ...state, refresh }
}

export function useStore(slug: string | null | undefined) {
  return useAsyncFetch<PublicTenant>(slug ?? null, () => storeApi.getStoreBySlug(slug!))
}

export function useStoreMenu(slug: string | null | undefined) {
  return useAsyncFetch<StoreMenuResponse>(slug ?? null, () => storeApi.getStoreMenu(slug!))
}

export function useStoreReviews(
  slug: string | null | undefined,
  params?: { page?: number; limit?: number },
) {
  const key = slug ? `${slug}|${params?.page ?? 1}|${params?.limit ?? 20}` : null
  return useAsyncFetch<{ data: PublicReview[]; meta: { total: number; totalPages: number } }>(
    key,
    () => storeApi.getStoreReviews(slug!, params),
  )
}

export function useSubmitReview() {
  const [loading, setLoading] = useState(false)
  const [error, setError]     = useState<string | null>(null)
  const [done, setDone]       = useState(false)

  const submit = useCallback(async (payload: {
    tenantId: string
    orderId:  string
    rating:   number
    comment?: string
  }) => {
    setLoading(true)
    setError(null)
    try {
      await storeApi.submitReview(payload)
      setDone(true)
    } catch (err: any) {
      setError(err?.response?.data?.message ?? err?.message ?? "Failed to submit review")
    } finally {
      setLoading(false)
    }
  }, [])

  return { submit, loading, error, done }
}

export function useSendMessage(slug: string) {
  const [loading, setLoading] = useState(false)
  const [error, setError]     = useState<string | null>(null)
  const [done, setDone]       = useState(false)

  const submit = useCallback(async (payload: {
    senderName:  string
    senderEmail: string
    senderPhone?: string
    subject?:    string
    message:     string
  }) => {
    setLoading(true)
    setError(null)
    try {
      await storeApi.sendMessage(slug, payload)
      setDone(true)
    } catch (err: any) {
      setError(err?.response?.data?.message ?? err?.message ?? "Failed to send message")
    } finally {
      setLoading(false)
    }
  }, [slug])

  return { submit, loading, error, done, reset: () => { setDone(false); setError(null) } }
}
