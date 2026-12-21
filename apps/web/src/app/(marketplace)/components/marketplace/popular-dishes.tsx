"use client"

import { SectionRail } from "./section-rail"
import { DishCard } from "./dish-card"
import { useDishes } from "@/lib/hooks/use-marketplace-feed"

export function PopularDishes() {
  const all = useDishes()
  const dishes = [...all].sort(
    (a, b) => Number(b.popular ?? 0) - Number(a.popular ?? 0),
  )
  if (dishes.length === 0) return null

  return (
    <SectionRail
      title="Popular dishes near you"
      subtitle="What everyone's ordering right now"
      viewAllHref="/dishes"
    >
      {dishes.map((dish) => (
        <DishCard key={dish.id} dish={dish} layout="rail" />
      ))}
    </SectionRail>
  )
}
