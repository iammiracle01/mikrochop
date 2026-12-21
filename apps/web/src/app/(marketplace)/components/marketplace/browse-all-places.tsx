"use client"

import { useMemo } from "react"
import { PlaceCard } from "./place-card"
import { useMarketplaceFeed } from "@/lib/hooks/use-marketplace-feed"
import { useFilters } from "./filters-sidebar"

function parsePrepMinutes(prepTime: string | null): number {
  if (!prepTime) return Infinity
  const nums = prepTime.match(/\d+/g)?.map(Number) ?? []
  return nums.length ? Math.min(...nums) : Infinity
}

export function BrowseAllPlaces() {
  const { places: allPlaces, loading, loaded } = useMarketplaceFeed()
  const {
    sort,
    rating,
    selectedFulfillment,
  } = useFilters()

  const filtered = useMemo(() => {
    let list = [...allPlaces]

    // Rating filter
    if (rating !== null) {
      list = list.filter((p) => p.rating >= rating)
    }

    // Fulfillment filter
    if (selectedFulfillment.length > 0) {
      list = list.filter((p) =>
        selectedFulfillment.some((f) => p.fulfillment.includes(f as any))
      )
    }

    // Sort
    switch (sort) {
      case "top-rated":
        list.sort((a, b) => b.rating - a.rating)
        break
      case "fastest":
        list.sort(
          (a, b) =>
            parsePrepMinutes(a.prepTime) -
            parsePrepMinutes(b.prepTime)
        )
        break
      case "nearest":
        list.sort(
          (a, b) =>
            parsePrepMinutes(a.prepTime) -
            parsePrepMinutes(b.prepTime)
        )
        break
      default:
        list.sort(
          (a, b) =>
            Number(b.promoted ?? 0) - Number(a.promoted ?? 0) ||
            b.rating - a.rating
        )
    }
    return list
  }, [allPlaces, sort, rating, selectedFulfillment])

  return (
    <section className="py-6 md:py-10">
      <div className="mb-4 md:mb-6">
        <h2 className="font-display text-xl font-bold tracking-tight text-foreground md:text-2xl">
          Browse all places
        </h2>
        <p className="mt-0.5 text-xs text-muted-foreground md:text-sm">
          {filtered.length} {filtered.length === 1 ? "place" : "places"}
        </p>
      </div>

      {!loaded && loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="rounded-2xl overflow-hidden bg-card ring-1 ring-border/50 animate-pulse">
              <div className="aspect-[16/9] bg-muted" />
              <div className="p-3.5 space-y-2">
                <div className="h-3.5 w-3/4 rounded-md bg-muted" />
                <div className="h-2.5 w-1/2 rounded-md bg-muted" />
                <div className="h-2.5 w-2/3 rounded-md bg-muted" />
              </div>
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border/70 px-6 py-12 text-center">
          <p className="text-sm text-muted-foreground">No places match those filters.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((place) => (
            <PlaceCard key={place.id} place={place} layout="grid" />
          ))}
        </div>
      )}
    </section>
  )
}
