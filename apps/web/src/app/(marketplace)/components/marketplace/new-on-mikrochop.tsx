"use client"

import { SectionRail } from "./section-rail"
import { PlaceCard } from "./place-card"
import { usePlaces } from "@/lib/hooks/use-marketplace-feed"

export function NewOnMikrochop() {
  const all = usePlaces()
  const places = all.filter((p) => p.isNew)
  if (places.length === 0) return null

  return (
    <SectionRail
      title="New on Mikrochop"
      subtitle="Just joined the platform — be among the first to try"
      viewAllHref="/places?filter=new"
    >
      {places.map((place) => (
        <PlaceCard key={place.id} place={place} layout="rail" />
      ))}
    </SectionRail>
  )
}
