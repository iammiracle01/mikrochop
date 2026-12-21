"use client"

import { SectionRail } from "./section-rail"
import { PlaceCard } from "./place-card"
import { usePlaces } from "@/lib/hooks/use-marketplace-feed"

function getMaxPrepMinutes(prepTime: string | null): number {
  if (!prepTime) return Infinity
  const numbers = prepTime.match(/\d+/g)
  if (!numbers || numbers.length === 0) return Infinity
  return Math.max(...numbers.map(Number))
}

export function Under30Min() {
  const all = usePlaces()
  const places = all.filter(
    (p) => getMaxPrepMinutes(p.prepTime) <= 30,
  )
  if (places.length === 0) return null

  return (
    <SectionRail
      title="Ready in 30 minutes"
      subtitle="Hungry? These places turn orders around fast"
      viewAllHref="/places?ready=under-30"
    >
      {places.map((place) => (
        <PlaceCard key={place.id} place={place} layout="rail" />
      ))}
    </SectionRail>
  )
}
