"use client"

import { SectionRail } from "./section-rail"
import { PlaceCard } from "./place-card"
import { useMarketplaceFeed } from "@/lib/hooks/use-marketplace-feed"
import { cn } from "@/lib/utils"

function PlaceCardSkeleton() {
  return (
    <div className={cn(
      "shrink-0 w-[210px] sm:w-[230px] rounded-2xl overflow-hidden bg-card ring-1 ring-border/50 animate-pulse"
    )}>
      <div className="aspect-[16/9] bg-muted" />
      <div className="p-3.5 space-y-2">
        <div className="h-3.5 w-3/4 rounded-md bg-muted" />
        <div className="h-2.5 w-1/2 rounded-md bg-muted" />
        <div className="h-2.5 w-2/3 rounded-md bg-muted" />
      </div>
    </div>
  )
}

export function PlacesNearYou() {
  const { places: all, loading, loaded } = useMarketplaceFeed()
  const places = [...all].sort((a, b) => b.rating - a.rating).slice(0, 8)

  // Show skeletons while loading (only on first load, not background refresh)
  if (!loaded && loading) {
    return (
      <SectionRail
        title="Places near you"
        subtitle="Top-rated restaurants, cafes, bars and stores around your area"
        viewAllHref="/places"
      >
        {Array.from({ length: 6 }).map((_, i) => (
          <PlaceCardSkeleton key={i} />
        ))}
      </SectionRail>
    )
  }

  if (places.length === 0) return null

  return (
    <SectionRail
      title="Places near you"
      subtitle="Top-rated restaurants, cafes, bars and stores around your area"
      viewAllHref="/places"
    >
      {places.map((place) => (
        <PlaceCard key={place.id} place={place} layout="rail" />
      ))}
    </SectionRail>
  )
}
