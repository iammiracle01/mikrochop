import { DishCard } from "../../../components/marketplace/dish-card"
import type { Dish } from "../../../components/marketplace/_data/dishes"

interface RelatedDishesProps {
  dishes: Dish[]
  placeName: string
}

export function RelatedDishes({ dishes, placeName }: RelatedDishesProps) {
  if (dishes.length === 0) return null

  return (
    <section>
      <header className="mb-4">
        <h2 className="font-display text-lg font-bold tracking-tight text-foreground md:text-xl">
          More from {placeName}
        </h2>
        <p className="mt-0.5 text-xs text-muted-foreground md:text-sm">
          Often ordered together
        </p>
      </header>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3">
        {dishes.map((dish) => (
          <DishCard key={dish.id} dish={dish} layout="grid" />
        ))}
      </div>
    </section>
  )
}
