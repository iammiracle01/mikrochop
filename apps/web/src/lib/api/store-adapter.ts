/**
 * Maps API `PublicTenant` / `PublicProduct` shapes into the marketplace's
 * `Place` / `Dish` shapes so existing card and detail components keep
 * working without each one needing its own API type knowledge.
 */

import type { PublicTenant, PublicProduct } from "./tenant-api"
import type {
  Place,
  PlaceType,
  FulfillmentMode,
} from "@/app/(marketplace)/components/marketplace/place-card"
import type { Dish, DishSize } from "@/app/(marketplace)/components/marketplace/_data/dishes"

const FALLBACK_COVER =
  "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=900&h=600&fit=crop"
const FALLBACK_DISH =
  "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=400&h=300&fit=crop"

/** Reject blob: URLs and non-http(s) strings — they can't be served by Next.js image optimization */
function safeImageUrl(url: string | null | undefined, fallback: string): string {
  if (!url) return fallback
  if (url.startsWith("blob:") || url.startsWith("data:")) return fallback
  if (!url.startsWith("http://") && !url.startsWith("https://")) return fallback
  return url
}

// ── Tenant → Place ───────────────────────────────────────────────────────────

export function publicTenantToPlace(t: PublicTenant): Place {
  const fulfillment: FulfillmentMode[] = []
  if (t.enableDineIn) fulfillment.push("dine-in")
  if (t.enableTakeaway) fulfillment.push("takeaway")

  return {
    id: t.slug,
    name: t.name,
    image: safeImageUrl(t.coverImage, FALLBACK_COVER),
    logo: t.logo && !t.logo.startsWith("blob:") && !t.logo.startsWith("data:") ? t.logo : null,
    type: mapBusinessType(t.businessType),
    rating: t.avgRating,
    reviewCount: t.totalReviews,
    prepTime: t.avgPrepMinutes ? `${t.avgPrepMinutes} min` : null,
    deliveryFee: "—",
    cuisine: [],
    fulfillment: fulfillment.length ? fulfillment : ["takeaway"],
    href: `/places/${t.slug}`,
    description: t.description ?? undefined,
    address: [t.street, t.city, t.state].filter(Boolean).join(", ") || undefined,
    openingHours: t.openingHours ?? null,
    phone: t.phone ?? null,
    email: t.email ?? null,
    website: t.website ?? null,
    whatsapp: t.whatsapp ?? null,
    currency: t.currency,
    minOrderAmount: t.minOrderAmount ?? null,
    latitude: t.latitude ?? null,
    longitude: t.longitude ?? null,
  }
}

function mapBusinessType(t: string): PlaceType {
  const norm = t.toUpperCase()
  if (norm.includes("CAFE")) return "Cafe"
  if (norm.includes("BAR") || norm.includes("LOUNGE")) return "Bar"
  if (norm.includes("STORE") || norm.includes("RETAIL")) return "Store"
  return "Restaurant"
}

// ── Product → Dish ───────────────────────────────────────────────────────────

export function publicProductToDish(
  p: PublicProduct,
  tenant: { name: string; slug: string },
): Dish {
  const activeVariants = p.variants?.filter((v) => v.isActive) ?? []

  const sizes: DishSize[] = activeVariants.map((v) => ({
      id:         v.id,
      label:      v.name,
      priceDelta: Number(v.price) - (Number(p.price) || 0),
    }))

  return {
    id: p.id,
    name: p.name,
    description: p.description ?? "",
    price: Number(p.price) || 0,
    image: safeImageUrl(p.images?.[0], FALLBACK_DISH),
    placeName: tenant.name,
    placeId: tenant.slug,
    categoryId: p.categoryId ?? undefined,
    popular: p.isFeatured,
    vegetarian: p.isVegetarian,
    vegan: p.isVegan,
    glutenFree: p.isGlutenFree,
    halal: p.isHalal,
    kosher: p.isKosher,
    comparePrice: (() => {
      const cap = Number(p.compareAtPrice)
      const base = Number(p.price) || 0
      return cap > base ? cap : undefined
    })(),
    discount: (() => {
      const cap = Number(p.compareAtPrice)
      const base = Number(p.price) || 0
      return cap > base ? `${Math.round((1 - base / cap) * 100)}% off` : undefined
    })(),
    href: `/dishes/${p.id}`,
    longDescription: p.description ?? undefined,
    calories: p.calories ?? undefined,
    prepTime: p.prepTime ? `${p.prepTime} min` : undefined,
    sizes: sizes.length > 0 ? sizes : undefined,
    ingredients: p.ingredients?.length
      ? p.ingredients.map((pi) => pi.ingredient.name)
      : undefined,
    status: p.status as "ACTIVE" | "OUT_OF_STOCK" | "SEASONAL",
    isAvailable: p.isAvailable,
  }
}
