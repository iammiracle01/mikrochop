"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { ChevronLeft, Heart, Share2, Star, Timer, Banknote, MapPin, Utensils, ShoppingBag } from "lucide-react"
import { cn } from "@/lib/utils"
import type { Place } from "../../../components/marketplace/place-card"

interface PlaceDetailHeroProps {
  place: Place
}

const FALLBACK_IMAGE = "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=900&h=600&fit=crop"

function sanitizeImageUrl(url: string): string {
  if (!url) return FALLBACK_IMAGE
  if (url.startsWith("blob:") || url.startsWith("data:")) return FALLBACK_IMAGE
  if (!url.startsWith("http://") && !url.startsWith("https://")) return FALLBACK_IMAGE
  return url
}

export function PlaceDetailHero({ place }: PlaceDetailHeroProps) {
  const [liked, setLiked]   = useState(false)
  const [imgSrc, setImgSrc] = useState(() => sanitizeImageUrl(place.image))
  const router = useRouter()

  const handleBack = () => {
    if (typeof window !== "undefined" && window.history.length > 1) router.back()
    else router.push("/")
  }

  const minOrderLabel = place.minOrderAmount
    ? `₦${Number(place.minOrderAmount).toLocaleString()}`
    : null

  const metaItems = [
    place.prepTime  ? { icon: Timer,    label: place.prepTime }           : null,
    minOrderLabel   ? { icon: Banknote, label: `Min. ${minOrderLabel}` }  : null,
    place.distance  ? { icon: MapPin,   label: place.distance }           : null,
  ].filter(Boolean) as { icon: typeof Timer; label: string }[]

  return (
    <section className="pt-4">
      <div className="relative overflow-hidden rounded-2xl bg-muted">
        {/* Cover image — taller so there's room for the overlay */}
        <div className="relative aspect-[16/7] w-full sm:aspect-[16/6] md:aspect-[16/5]">
          <img
            src={imgSrc}
            alt={place.name}
            className="h-full w-full object-cover"
            onError={() => setImgSrc(FALLBACK_IMAGE)}
          />

          {/* Strong bottom-up gradient so white text reads cleanly */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
        </div>

        {/* ── Top-left: back ── */}
        <button
          type="button"
          onClick={handleBack}
          className={cn(
            "absolute left-3 top-3 inline-flex items-center gap-1 rounded-full",
            "bg-black/40 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-sm",
            "transition-all duration-150 hover:bg-black/60 active:scale-95"
          )}
        >
          <ChevronLeft size={14} strokeWidth={2.5} />
          Back
        </button>

        {/* ── Top-right: save + share ── */}
        <div className="absolute right-3 top-3 flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setLiked((l) => !l)}
            aria-label={liked ? "Remove from favourites" : "Save"}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-sm transition hover:bg-black/60 active:scale-90"
          >
            <Heart
              size={15}
              strokeWidth={2.25}
              className={cn("transition-colors duration-200", liked && "fill-rose-400 text-rose-400")}
            />
          </button>
          <button
            type="button"
            aria-label="Share"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-sm transition hover:bg-black/60 active:scale-90"
          >
            <Share2 size={14} strokeWidth={2.25} />
          </button>
        </div>

        {/* ── Promo / new badges top-left corner of image (below back btn) ── */}
        {(place.promoted || place.discount || place.isNew) && (
          <div className="absolute left-3 top-12 flex flex-wrap gap-1.5">
            {place.promoted && (
              <span className="rounded-md bg-black/50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white backdrop-blur-sm">
                Promoted
              </span>
            )}
            {place.discount && (
              <span className="rounded-md bg-attention px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-attention-foreground">
                {place.discount}
              </span>
            )}
            {place.isNew && (
              <span className="rounded-md bg-success px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-success-foreground">
                New
              </span>
            )}
          </div>
        )}

        {/* ── Bottom overlay: all identity info ── */}
        <div className="absolute bottom-0 left-0 right-0 px-4 pb-4 pt-10">
          {/* Type label — small badge so it stands out against gradient */}
          <span className="mb-2 inline-block rounded-md bg-white/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest text-white backdrop-blur-sm">
            {place.type}
          </span>

          {/* Name + rating on same line */}
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <h1 className="font-display text-2xl font-bold leading-tight tracking-tight text-white sm:text-3xl">
              {place.name}
            </h1>
            {place.reviewCount > 0 && (
              <span className="flex items-center gap-1 text-sm text-white/90">
                <Star size={12} className="fill-amber-400 text-amber-400" />
                <span className="font-bold">{place.rating.toFixed(1)}</span>
                <span className="text-white/55">({place.reviewCount})</span>
              </span>
            )}
          </div>

          {/* One row: fulfillment badges · separator · meta items */}
          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5">
            {place.fulfillment.map((mode) => {
              const Icon = mode === "dine-in" ? Utensils : ShoppingBag
              const label = mode === "dine-in" ? "Dine-in" : "Takeaway"
              return (
                <span key={mode} className="flex items-center gap-1 text-xs font-semibold text-white/90">
                  <Icon size={11} strokeWidth={2.25} className="text-white/70" />
                  {label}
                </span>
              )
            })}
            {metaItems.map((item) => {
              const Icon = item.icon
              return (
                <span key={item.label} className="flex items-center gap-1 text-xs text-white/70">
                  <span className="text-white/30">·</span>
                  <Icon size={11} strokeWidth={2} />
                  {item.label}
                </span>
              )
            })}
          </div>
        </div>
      </div>
    </section>
  )
}
