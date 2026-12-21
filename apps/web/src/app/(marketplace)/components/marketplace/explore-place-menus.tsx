"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Clock,
  Star,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { DishCard } from "./dish-card"
import { useDishes, usePlaces } from "@/lib/hooks/use-marketplace-feed"
import type { Place } from "./place-card"

const MAX_DISHES_PER_PLACE = 6
const PLACES_PER_PAGE = 3

export function ExplorePlaceMenus() {
  const allPlaces = usePlaces()
  const allDishes = useDishes()
  // All places that actually have dishes, sorted by rating
  const places = [...allPlaces]
    .filter((p) => allDishes.some((d) => d.placeId === p.id))
    .sort((a, b) => b.rating - a.rating)

  const [page, setPage] = useState(0)
  const totalPages = Math.max(1, Math.ceil(places.length / PLACES_PER_PAGE))
  const pageStart = page * PLACES_PER_PAGE
  const visible = places.slice(pageStart, pageStart + PLACES_PER_PAGE)
  const canPrev = page > 0
  const canNext = page < totalPages - 1

  if (places.length === 0) return null

  return (
    <section className="py-6 md:py-8">
      {/* Section header */}
      <div className="mb-5 flex items-end justify-between gap-4">
        <div className="min-w-0">
          <h2 className="font-display text-xl font-bold tracking-tight text-foreground md:text-2xl">
            Order without leaving
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground md:text-sm">
            Browse menus from top places, tap{" "}
            <span className="font-semibold text-foreground">+</span> to add to cart
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {/* Page navigation — only shown when there's more than one page */}
          {totalPages > 1 && (
            <div className="flex items-center gap-1 rounded-full bg-secondary p-0.5 ring-1 ring-inset ring-border/60">
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                disabled={!canPrev}
                aria-label="Previous places"
                className={cn(
                  "flex h-7 w-7 items-center justify-center rounded-full text-foreground/70",
                  "transition-all duration-150",
                  "hover:bg-background hover:text-foreground hover:shadow-sm active:scale-90",
                  "disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-transparent disabled:hover:shadow-none"
                )}
              >
                <ChevronLeft size={14} strokeWidth={2.75} />
              </button>
              <span className="px-1.5 text-[11px] font-semibold tabular-nums text-foreground">
                {page + 1}
                <span className="text-muted-foreground"> / {totalPages}</span>
              </span>
              <button
                type="button"
                onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                disabled={!canNext}
                aria-label="Next places"
                className={cn(
                  "flex h-7 w-7 items-center justify-center rounded-full text-foreground/70",
                  "transition-all duration-150",
                  "hover:bg-background hover:text-foreground hover:shadow-sm active:scale-90",
                  "disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-transparent disabled:hover:shadow-none"
                )}
              >
                <ChevronRight size={14} strokeWidth={2.75} />
              </button>
            </div>
          )}

          <Link
            href="/places"
            className="hidden shrink-0 items-center gap-0.5 text-xs font-semibold text-foreground hover:text-foreground/70 transition-colors sm:inline-flex md:text-sm"
          >
            See all
            <ArrowRight size={12} strokeWidth={2.75} />
          </Link>
        </div>
      </div>

      {/* Place menu rows — current page only */}
      <div className="space-y-6 animate-in fade-in duration-300" key={page}>
        {visible.map((place) => (
          <PlaceMenuRow key={place.id} place={place} />
        ))}
      </div>
    </section>
  )
}

// ── Single place row ────────────────────────────────────────────────

const FALLBACK_PLACE = "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=900&h=600&fit=crop"

function PlaceMenuRow({ place }: { place: Place }) {
  const allDishes = useDishes()
  const dishes = allDishes
    .filter((d) => d.placeId === place.id)
    .slice(0, MAX_DISHES_PER_PLACE)

  const scrollRef = useRef<HTMLDivElement>(null)
  const [canScrollLeft, setCanScrollLeft] = useState(false)
  const [canScrollRight, setCanScrollRight] = useState(true)
  const [placeImgSrc, setPlaceImgSrc] = useState(() => {
    const url = place.image
    if (!url || url.startsWith("blob:") || url.startsWith("data:")) return FALLBACK_PLACE
    if (!url.startsWith("http://") && !url.startsWith("https://")) return FALLBACK_PLACE
    return url
  })

  const checkScroll = () => {
    if (!scrollRef.current) return
    const { scrollLeft, scrollWidth, clientWidth } = scrollRef.current
    setCanScrollLeft(scrollLeft > 4)
    setCanScrollRight(scrollLeft < scrollWidth - clientWidth - 4)
  }

  useEffect(() => {
    checkScroll()
    const el = scrollRef.current
    el?.addEventListener("scroll", checkScroll, { passive: true })
    window.addEventListener("resize", checkScroll)
    return () => {
      el?.removeEventListener("scroll", checkScroll)
      window.removeEventListener("resize", checkScroll)
    }
  }, [])

  const scroll = (direction: "left" | "right") => {
    if (!scrollRef.current) return
    const amount = Math.round(scrollRef.current.clientWidth * 0.85)
    scrollRef.current.scrollBy({
      left: direction === "left" ? -amount : amount,
      behavior: "smooth",
    })
  }

  if (dishes.length === 0) return null

  return (
    <article className="overflow-hidden rounded-2xl bg-card ring-1 ring-border/50 shadow-[0_1px_2px_0_rgba(0,0,0,0.04)]">
      {/* Place header */}
      <header className="flex items-center gap-3 border-b border-border/60 p-3 md:p-4">
        <Link
          href={`/places/${place.id}`}
          className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-muted ring-1 ring-border/50 md:h-14 md:w-14"
        >
          <img
            src={placeImgSrc}
            alt={place.name}
            className="absolute inset-0 h-full w-full object-cover"
            onError={() => setPlaceImgSrc(FALLBACK_PLACE)}
            loading="lazy"
          />
        </Link>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <Link
              href={`/places/${place.id}`}
              className="truncate font-display text-base font-bold tracking-tight text-foreground transition-colors hover:text-foreground/70 md:text-lg"
            >
              {place.name}
            </Link>
            <span className="hidden sm:inline-flex shrink-0 items-center gap-0.5 rounded-md bg-foreground/[0.08] px-1.5 py-0.5 text-[10px] font-bold text-foreground ring-1 ring-inset ring-border/50">
              <Star size={9} className="fill-amber-400 text-amber-400" />
              {place.rating}
            </span>
          </div>
          <p className="mt-0.5 truncate text-[11px] text-muted-foreground md:text-xs">
            {place.cuisine.slice(0, 3).join(" · ")}
          </p>
          <div className="mt-1 flex items-center gap-2 text-[11px] text-muted-foreground">
            {place.prepTime && (
              <span className="inline-flex items-center gap-1">
                <Clock size={10} strokeWidth={2.25} />
                {place.prepTime}
              </span>
            )}
          </div>
        </div>

        {/* Scroll + view full menu */}
        <div className="flex shrink-0 items-center gap-1">
          <div className="hidden sm:flex items-center gap-0.5">
            <button
              type="button"
              onClick={() => scroll("left")}
              disabled={!canScrollLeft}
              aria-label="Scroll left"
              className={cn(
                "flex h-7 w-7 items-center justify-center rounded-md",
                "text-foreground/70 hover:text-foreground hover:bg-secondary/60",
                "transition-all duration-150 active:scale-90",
                "disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-transparent"
              )}
            >
              <ChevronLeft size={16} strokeWidth={2.75} />
            </button>
            <button
              type="button"
              onClick={() => scroll("right")}
              disabled={!canScrollRight}
              aria-label="Scroll right"
              className={cn(
                "flex h-7 w-7 items-center justify-center rounded-md",
                "text-foreground/70 hover:text-foreground hover:bg-secondary/60",
                "transition-all duration-150 active:scale-90",
                "disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-transparent"
              )}
            >
              <ChevronRight size={16} strokeWidth={2.75} />
            </button>
          </div>
          <Link
            href={`/places/${place.id}`}
            className="inline-flex items-center gap-0.5 rounded-full bg-secondary px-3 py-1.5 text-[11px] font-semibold text-foreground ring-1 ring-inset ring-border/40 hover:bg-primary hover:text-primary-foreground hover:ring-foreground transition-all duration-150"
          >
            Full menu
            <ArrowRight size={11} strokeWidth={2.5} />
          </Link>
        </div>
      </header>

      {/* Dishes scroll */}
      <div className="bg-secondary/30 p-3 md:p-4">
        <div
          ref={scrollRef}
          className={cn(
            "hide-scrollbar -mx-3 flex gap-3 overflow-x-auto scroll-smooth px-3",
            "snap-x snap-mandatory *:snap-start",
            "md:-mx-4 md:px-4"
          )}
        >
          {dishes.map((dish) => (
            <DishCard key={dish.id} dish={dish} layout="rail" />
          ))}
        </div>
      </div>
    </article>
  )
}
