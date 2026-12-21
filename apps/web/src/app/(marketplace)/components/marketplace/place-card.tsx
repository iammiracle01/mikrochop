"use client"

import { useState } from "react"
import Link from "next/link"
import { Star, Clock, Heart } from "lucide-react"
import { cn } from "@/lib/utils"
import { FulfillmentBadges } from "./fulfillment-badges"
import { useFavorites } from "@/lib/hooks/use-favorites"
import { useAuth } from "./_auth/auth-context"

export type PlaceType = "Restaurant" | "Cafe" | "Bar" | "Store"

export type FulfillmentMode = "dine-in" | "takeaway"

export interface Place {
  id: string
  name: string
  image: string
  /** Store logo, shown as a badge over the cover. */
  logo?: string | null
  type: PlaceType
  rating: number
  reviewCount: number
  /** Avg prep time label e.g. "25 min", or null if not set */
  prepTime: string | null
  deliveryFee: string
  cuisine: string[]
  /** What ordering options this place supports */
  fulfillment: FulfillmentMode[]
  promoted?: boolean
  discount?: string
  isNew?: boolean
  href?: string
  // Detail-page extras (optional so list-view data still works)
  description?: string
  address?: string
  /** Raw openingHours JSON from tenant */
  openingHours?: Record<string, { open: string; close: string }[]> | null
  phone?: string | null
  email?: string | null
  website?: string | null
  whatsapp?: string | null
  currency?: string
  minOrderAmount?: number | null
  latitude?: number | null
  longitude?: number | null
  distance?: string
  gallery?: string[]
}

interface PlaceCardProps {
  place: Place
  /** Layout mode: 'rail' uses fixed width, 'grid' is fluid */
  layout?: "rail" | "grid"
  className?: string
}

const FALLBACK_IMAGE = "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=900&h=600&fit=crop"

function sanitizeImageUrl(url: string): string {
  if (!url) return FALLBACK_IMAGE
  if (url.startsWith("blob:") || url.startsWith("data:")) return FALLBACK_IMAGE
  if (!url.startsWith("http://") && !url.startsWith("https://")) return FALLBACK_IMAGE
  return url
}

export function PlaceCard({ place, layout = "grid", className }: PlaceCardProps) {
  const { isPlaceSaved, togglePlace } = useFavorites({ eager: false })
  const { isSignedIn, setSignInDialogOpen } = useAuth()
  const liked = isPlaceSaved(place.id)
  const [busy, setBusy] = useState(false)
  const [imgSrc, setImgSrc] = useState(() => sanitizeImageUrl(place.image))

  return (
    <Link
      href={place.href ?? `/places/${place.id}`}
      className={cn(
        "group relative block overflow-hidden rounded-2xl bg-card",
        "ring-1 ring-border/50",
        "shadow-[0_1px_2px_0_rgba(0,0,0,0.04)]",
        "transition-all duration-300 ease-out",
        "hover:ring-foreground/20 hover:-translate-y-0.5",
        "hover:shadow-[0_12px_28px_-12px_rgba(0,0,0,0.18),0_4px_8px_-4px_rgba(0,0,0,0.08)]",
        layout === "rail" && [
          "shrink-0",
          "w-[210px]",
          "sm:w-[230px]",
          "md:w-[calc((100%-2rem)/3)]",
        ].join(" "),
        className
      )}
    >
      {/* Image — use plain img to bypass Next.js optimization which fails on
           external URLs (gateway, imagekit, etc.) until they're cached */}
      <div className="relative aspect-[16/9] overflow-hidden bg-muted">
        <img
          src={imgSrc}
          alt={place.name}
          className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
          onError={() => setImgSrc(FALLBACK_IMAGE)}
          loading="lazy"
        />
        {/* Subtle dark gradient at bottom for text legibility on hover */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/30 via-black/0 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />

        {/* Top-left badges */}
        <div className="absolute left-2.5 top-2.5 flex flex-col gap-1">
          {place.promoted && (
            <span className="inline-flex items-center rounded-md bg-foreground/80 px-1.5 py-0.5 text-[9.5px] font-bold uppercase tracking-[0.06em] text-background shadow-[0_1px_2px_rgba(0,0,0,0.2),inset_0_1px_0_rgba(255,255,255,0.1)] backdrop-blur-sm">
              Promoted
            </span>
          )}
          {place.isNew && (
            <span className="inline-flex items-center rounded-md bg-success px-1.5 py-0.5 text-[9.5px] font-bold uppercase tracking-[0.06em] text-success-foreground shadow-sm">
              New
            </span>
          )}
        </div>

        {/* Top-right: discount */}
        {place.discount && (
          <span className="absolute right-2.5 top-2.5 inline-flex items-center rounded-md bg-attention px-1.5 py-0.5 text-[9.5px] font-bold uppercase tracking-[0.06em] text-attention-foreground shadow-[0_1px_2px_rgba(0,0,0,0.15),inset_0_1px_0_rgba(255,255,255,0.2)]">
            {place.discount}
          </span>
        )}

        {/* Heart button */}
        <button
          type="button"
          disabled={busy}
          onClick={async (e) => {
            e.preventDefault()
            e.stopPropagation()
            if (busy) return
            if (!isSignedIn) {
              setSignInDialogOpen(true)
              return
            }
            setBusy(true)
            try {
              await togglePlace(place.id, { name: place.name, image: place.image })
            } catch {
              /* hook handles rollback */
            } finally {
              setBusy(false)
            }
          }}
          aria-label={liked ? "Remove from favorites" : "Add to favorites"}
          aria-pressed={liked}
          className={cn(
            "absolute bottom-2.5 right-2.5 flex h-8 w-8 items-center justify-center rounded-full",
            "bg-background/95 backdrop-blur-sm",
            "shadow-[0_2px_6px_-1px_rgba(0,0,0,0.15),inset_0_1px_0_rgba(255,255,255,0.4)]",
            "ring-1 ring-foreground/[0.04]",
            "transition-all duration-150 ease-out",
            "hover:bg-background hover:shadow-[0_4px_10px_-2px_rgba(0,0,0,0.18)] active:scale-90",
            "disabled:cursor-not-allowed",
          )}
        >
          <Heart
            size={14}
            strokeWidth={2.25}
            className={cn(
              "transition-colors duration-200",
              liked ? "fill-destructive text-destructive" : "text-foreground/70",
            )}
          />
        </button>
      </div>

      {/* Content */}
      <div className="p-3.5">
        <div className="mb-1.5 flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <h3 className="truncate text-[15px] font-semibold tracking-tight text-foreground">
              {place.name}
            </h3>
            <p className="mt-0.5 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
              {place.type}
            </p>
          </div>
          {place.reviewCount > 0 && place.rating > 0 ? (
            <div className="shrink-0 flex items-center gap-1 rounded-md bg-foreground/[0.08] px-1.5 py-0.5 ring-1 ring-inset ring-border/50">
              <Star size={10} className="fill-amber-400 text-amber-400" />
              <span className="text-[11px] font-bold text-foreground">{place.rating.toFixed(1)}</span>
            </div>
          ) : (
            <span className="shrink-0 rounded-md bg-muted px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
              New
            </span>
          )}
        </div>

        {place.cuisine.length > 0 && (
          <p className="mb-2 truncate text-xs text-muted-foreground">
            {place.cuisine.join(" · ")}
          </p>
        )}

        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-[11px] font-medium text-muted-foreground">
            {place.prepTime && (
              <div className="flex items-center gap-1">
                <Clock size={11} strokeWidth={2.25} />
                <span>{place.prepTime}</span>
              </div>
            )}
          </div>
          <FulfillmentBadges modes={place.fulfillment} />
        </div>
      </div>
    </Link>
  )
}
