"use client"

import { SectionRail } from "./section-rail"
import { PlaceCard } from "./place-card"
import { usePlaces } from "@/lib/hooks/use-marketplace-feed"

export function OnSale() {
  const all = usePlaces()
  const places = all.filter((p) => p.discount)
  if (places.length === 0) return null

  return (
    <SectionRail
      title="On sale"
      subtitle="Limited-time deals you don't want to miss"
      viewAllHref="/deals"
    >
      {places.map((place) => (
        <PlaceCard key={place.id} place={place} layout="rail" />
      ))}
    </SectionRail>
  )
}
