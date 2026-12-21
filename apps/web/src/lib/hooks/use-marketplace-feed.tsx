/**
 * Marketplace feed — single source of truth for the consumer home page.
 *
 * Data is fetched server-side in the page and passed as `initialData` so
 * places render on first paint with no client-side waterfall.
 * The provider also refetches on the client for freshness.
 */

"use client"

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react"
import { storeApi } from "../api/tenant-api"
import type {
  PublicTenant,
  MarketplaceProduct,
} from "../api/tenant-api"
import {
  publicProductToDish,
  publicTenantToPlace,
} from "../api/store-adapter"
import type { Place } from "@/app/(marketplace)/components/marketplace/place-card"
import type { Dish } from "@/app/(marketplace)/components/marketplace/_data/dishes"

interface FeedState {
  places: Place[]
  dishes: Dish[]
  rawTenants: PublicTenant[]
  rawProducts: MarketplaceProduct[]
  loading: boolean
  loaded: boolean
  error: string | null
}

export interface MarketplaceFeedInitialData {
  tenants: PublicTenant[]
  products: MarketplaceProduct[]
}

const DEFAULT_STATE: FeedState = {
  places: [],
  dishes: [],
  rawTenants: [],
  rawProducts: [],
  loading: true,
  loaded: false,
  error: null,
}

function buildFeedState(tenants: PublicTenant[], products: MarketplaceProduct[]): FeedState {
  return {
    places: tenants.map(publicTenantToPlace),
    dishes: products.map((p) =>
      publicProductToDish(p, { name: p.store.name, slug: p.store.slug }),
    ),
    rawTenants: tenants,
    rawProducts: products,
    loading: false,
    loaded: true,
    error: null,
  }
}

const MarketplaceFeedContext = createContext<FeedState>(DEFAULT_STATE)

export function MarketplaceFeedProvider({
  children,
  initialData,
}: {
  children: ReactNode
  initialData?: MarketplaceFeedInitialData
}) {
  const [state, setState] = useState<FeedState>(() =>
    initialData
      ? buildFeedState(initialData.tenants, initialData.products)
      : DEFAULT_STATE,
  )

  useEffect(() => {
    // If we already have server data, do a background refresh after 30s to
    // pick up any new tenants/products without a blocking waterfall.
    const delay = initialData ? 30_000 : 0
    let cancelled = false

    const run = () => {
      if (!initialData) setState((s) => ({ ...s, loading: true, error: null }))

      Promise.all([
        storeApi.listStores({ limit: 24 }),
        storeApi.listFeaturedProducts({ limit: 48, storeLimit: 12 }),
      ])
        .then(([stores, products]) => {
          if (cancelled) return
          setState(buildFeedState(stores.data, products))
        })
        .catch((err) => {
          if (cancelled || initialData) return // silently skip background refresh errors
          setState((s) => ({
            ...s,
            loading: false,
            error:
              err?.response?.data?.message ??
              err?.message ??
              "Couldn't load marketplace",
          }))
        })
    }

    const timer = setTimeout(run, delay)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <MarketplaceFeedContext.Provider value={state}>
      {children}
    </MarketplaceFeedContext.Provider>
  )
}

export function useMarketplaceFeed(): FeedState {
  return useContext(MarketplaceFeedContext)
}

// ── Derived selectors — keep the per-rail logic colocated ────────────────────

export function usePlaces() {
  return useMarketplaceFeed().places
}

export function useDishes() {
  return useMarketplaceFeed().dishes
}

/** Places that support a given fulfillment mode */
export function usePlacesByMode(mode: "dine-in" | "takeaway") {
  const places = usePlaces()
  return useMemo(
    () => places.filter((p) => p.fulfillment.includes(mode)),
    [places, mode],
  )
}
