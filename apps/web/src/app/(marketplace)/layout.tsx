import type { ReactNode } from "react"
import { StickyCartBar } from "./components/marketplace/_cart/sticky-cart-bar"
import { AuthProvider } from "./components/marketplace/_auth/auth-context"
import { SignInDialog } from "./components/marketplace/_auth/sign-in-dialog"
import { SearchProvider } from "./components/marketplace/_search/search-provider"
import { MarketplaceFeedProvider, type MarketplaceFeedInitialData } from "@/lib/hooks/use-marketplace-feed"

// Server-side prefetch so the first paint has places data.
// Uses Next.js fetch cache (revalidate: 30s) — no extra round-trip cost.
async function prefetchFeedData(): Promise<MarketplaceFeedInitialData | undefined> {
  try {
    // Use internal URL in server context (no NEXT_PUBLIC_ prefix needed)
    const base = process.env.API_URL ?? process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api"
    const [storesRes, productsRes] = await Promise.all([
      fetch(`${base}/storefront?limit=24`, { next: { revalidate: 30 } }),
      fetch(`${base}/marketplace/products?limit=48&storeLimit=12`, { next: { revalidate: 30 } }),
    ])
    if (!storesRes.ok || !productsRes.ok) return undefined
    const [stores, products] = await Promise.all([storesRes.json(), productsRes.json()])
    return {
      tenants: stores?.data ?? [],
      products: Array.isArray(products) ? products : [],
    }
  } catch {
    return undefined
  }
}

export default async function MarketplaceLayout({ children }: { children: ReactNode }) {
  const initialData = await prefetchFeedData()

  return (
    <AuthProvider>
      <MarketplaceFeedProvider initialData={initialData}>
        <SearchProvider>
          {children}
          <StickyCartBar />
          <SignInDialog />
        </SearchProvider>
      </MarketplaceFeedProvider>
    </AuthProvider>
  )
}
