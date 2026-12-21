/**
 * Favorites — global hook backed by the gateway `/user/favorites` endpoints.
 *
 * Pattern: a tiny in-memory store (zustand) keeps the full list + lookup
 * sets for O(1) "is this place saved?" checks from cards. The hook exposes:
 *
 *   - `favorites` — the full list as returned by the server
 *   - `placeIds` / `productIds` — Sets for fast contains-checks
 *   - `loading`, `error` — UI state
 *   - `refresh()` — manual reload (rarely needed)
 *   - `togglePlace(tenantId, snapshot?)` / `toggleDish(productId, snapshot?)`
 *
 * Add/remove are optimistic — UI updates instantly, rolls back on failure.
 */

"use client"

import { useCallback, useEffect } from "react"
import { create } from "zustand"
import { favoriteApi } from "../api/user-api"
import type { Favorite, FavoriteType } from "@mikrochop/shared"
import { useAuthStore } from "../stores/auth-store"

interface FavoritesState {
  favorites: Favorite[]
  placeIds: Set<string>
  productIds: Set<string>
  loading: boolean
  loaded: boolean
  error: string | null
  // Internal setters
  _setLoading: (v: boolean) => void
  _setError: (e: string | null) => void
  _setAll: (list: Favorite[]) => void
  _addOptimistic: (f: Favorite) => void
  _removeOptimistic: (predicate: (f: Favorite) => boolean) => void
  _reset: () => void
}

const useFavoritesStore = create<FavoritesState>((set) => ({
  favorites: [],
  placeIds: new Set(),
  productIds: new Set(),
  loading: false,
  loaded: false,
  error: null,

  _setLoading: (loading) => set({ loading }),
  _setError: (error) => set({ error }),

  _setAll: (favorites) =>
    set({
      favorites,
      placeIds: new Set(favorites.filter((f) => f.tenantId).map((f) => f.tenantId!)),
      productIds: new Set(favorites.filter((f) => f.productId).map((f) => f.productId!)),
      loaded: true,
    }),

  _addOptimistic: (f) =>
    set((s) => {
      const placeIds = new Set(s.placeIds)
      const productIds = new Set(s.productIds)
      if (f.tenantId) placeIds.add(f.tenantId)
      if (f.productId) productIds.add(f.productId)
      return { favorites: [f, ...s.favorites], placeIds, productIds }
    }),

  _removeOptimistic: (predicate) =>
    set((s) => {
      const remaining = s.favorites.filter((f) => !predicate(f))
      return {
        favorites: remaining,
        placeIds: new Set(remaining.filter((f) => f.tenantId).map((f) => f.tenantId!)),
        productIds: new Set(remaining.filter((f) => f.productId).map((f) => f.productId!)),
      }
    }),

  _reset: () =>
    set({
      favorites: [],
      placeIds: new Set(),
      productIds: new Set(),
      loading: false,
      loaded: false,
      error: null,
    }),
}))

// ── Public hook ───────────────────────────────────────────────────────────────

/**
 * Use this anywhere — favorites are fetched once per session after sign-in.
 *
 * The first consuming component triggers the fetch; subsequent mounts just
 * read from the in-memory store. The `eager` flag is kept for backwards
 * compatibility but ignored — fetch dedup happens via `loading` / `loaded`
 * flags inside `refresh`.
 */
export function useFavorites(_opts: { eager?: boolean } = {}) {
  const isSignedIn  = useAuthStore((s) => s.isAuthenticated)
  const favorites   = useFavoritesStore((s) => s.favorites)
  const placeIds    = useFavoritesStore((s) => s.placeIds)
  const productIds  = useFavoritesStore((s) => s.productIds)
  const loading     = useFavoritesStore((s) => s.loading)
  const loaded      = useFavoritesStore((s) => s.loaded)
  const error       = useFavoritesStore((s) => s.error)

  // ── Actions ──
  const refresh = useCallback(async () => {
    const st = useFavoritesStore.getState()
    if (st.loading) return // dedup concurrent requests
    st._setLoading(true)
    st._setError(null)
    try {
      const data = await favoriteApi.list()
      st._setAll(data.favorites)
    } catch (err: any) {
      st._setError(err?.response?.data?.message ?? "Could not load favorites")
      // Mark loaded so the useEffect doesn't refetch in a tight loop on
      // persistent errors. Caller can use refresh() explicitly to retry.
      st._setAll([])
    } finally {
      st._setLoading(false)
    }
  }, [])

  // ── Load once per session after sign-in (any consuming component triggers) ──
  useEffect(() => {
    if (!isSignedIn) {
      useFavoritesStore.getState()._reset()
      return
    }
    if (loaded || loading) return
    refresh()
  }, [isSignedIn, loaded, loading, refresh])

  const togglePlace = useCallback(
    async (
      tenantId: string,
      snapshot?: { name?: string; image?: string },
    ): Promise<{ added: boolean }> => {
      if (!isSignedIn) throw new Error("Sign in to save favorites")

      const st = useFavoritesStore.getState()
      const isSaved = st.placeIds.has(tenantId)

      if (isSaved) {
        // Optimistic remove
        const previous = [...st.favorites]
        st._removeOptimistic((f) => f.type === "PLACE" && f.tenantId === tenantId)
        try {
          await favoriteApi.removeByTarget({ tenantId })
        } catch (err) {
          st._setAll(previous) // rollback
          throw err
        }
        return { added: false }
      }

      // Optimistic add
      const optimistic: Favorite = {
        id: "tmp_" + Math.random().toString(36).slice(2, 8),
        type: "PLACE" as FavoriteType,
        tenantId,
        productId: null,
        snapshotName: snapshot?.name ?? null,
        snapshotImage: snapshot?.image ?? null,
        createdAt: new Date().toISOString(),
      }
      st._addOptimistic(optimistic)
      try {
        const { favorite } = await favoriteApi.add({
          type: "PLACE",
          tenantId,
          snapshotName: snapshot?.name,
          snapshotImage: snapshot?.image,
        })
        // Replace temp with real
        st._removeOptimistic((f) => f.id === optimistic.id)
        st._addOptimistic(favorite)
      } catch (err) {
        st._removeOptimistic((f) => f.id === optimistic.id)
        throw err
      }
      return { added: true }
    },
    [isSignedIn],
  )

  const toggleDish = useCallback(
    async (
      productId: string,
      snapshot?: { name?: string; image?: string },
    ): Promise<{ added: boolean }> => {
      if (!isSignedIn) throw new Error("Sign in to save favorites")

      const st = useFavoritesStore.getState()
      const isSaved = st.productIds.has(productId)

      if (isSaved) {
        const previous = [...st.favorites]
        st._removeOptimistic((f) => f.type === "DISH" && f.productId === productId)
        try {
          await favoriteApi.removeByTarget({ productId })
        } catch (err) {
          st._setAll(previous)
          throw err
        }
        return { added: false }
      }

      const optimistic: Favorite = {
        id: "tmp_" + Math.random().toString(36).slice(2, 8),
        type: "DISH" as FavoriteType,
        tenantId: null,
        productId,
        snapshotName: snapshot?.name ?? null,
        snapshotImage: snapshot?.image ?? null,
        createdAt: new Date().toISOString(),
      }
      st._addOptimistic(optimistic)
      try {
        const { favorite } = await favoriteApi.add({
          type: "DISH",
          productId,
          snapshotName: snapshot?.name,
          snapshotImage: snapshot?.image,
        })
        st._removeOptimistic((f) => f.id === optimistic.id)
        st._addOptimistic(favorite)
      } catch (err) {
        st._removeOptimistic((f) => f.id === optimistic.id)
        throw err
      }
      return { added: true }
    },
    [isSignedIn],
  )

  const remove = useCallback(
    async (favoriteId: string) => {
      const st = useFavoritesStore.getState()
      const previous = [...st.favorites]
      st._removeOptimistic((f) => f.id === favoriteId)
      try {
        await favoriteApi.remove(favoriteId)
      } catch (err) {
        st._setAll(previous)
        throw err
      }
    },
    [],
  )

  return {
    favorites,
    placeIds,
    productIds,
    loading,
    loaded,
    error,
    refresh,
    togglePlace,
    toggleDish,
    remove,
    isPlaceSaved: (tenantId: string) => placeIds.has(tenantId),
    isDishSaved: (productId: string) => productIds.has(productId),
  }
}
