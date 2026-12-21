"use client"

import { useMemo, useState } from "react"
import { Search } from "lucide-react"
import { cn } from "@/lib/utils"
import { MenuItemCard } from "./menu-item-card"
import type { Place } from "../../../components/marketplace/place-card"
import type { Dish } from "../../../components/marketplace/_data/dishes"

interface Category {
  id: string
  name: string
  sortOrder: number
}

interface PlaceMenuProps {
  place: Place
  dishes: Dish[]
  categories: Category[]
}

function groupByCategory(dishes: Dish[], categories: Category[]) {
  const groups: Record<string, Dish[]> = {}

  if (categories.length > 0) {
    const ordered = [...categories].sort((a, b) => a.sortOrder - b.sortOrder)
    const catMap = new Map(ordered.map((c) => [c.id, c.name]))

    for (const dish of dishes) {
      const catName =
        (dish.categoryId && catMap.get(dish.categoryId)) ?? "Other"
      if (!groups[catName]) groups[catName] = []
      groups[catName].push(dish)
    }

    // Return in backend sort order, uncategorised at end
    const result: Record<string, Dish[]> = {}
    for (const c of ordered) {
      if (groups[c.name]?.length) result[c.name] = groups[c.name]
    }
    if (groups["Other"]?.length) result["Other"] = groups["Other"]
    return result
  }

  // Fallback when backend returns no categories
  const all: Record<string, Dish[]> = {}
  for (const dish of dishes) {
    if (!all["All dishes"]) all["All dishes"] = []
    all["All dishes"].push(dish)
  }
  return all
}

export function PlaceMenu({ place, dishes, categories }: PlaceMenuProps) {
  const [query, setQuery] = useState("")

  const grouped = useMemo(
    () => groupByCategory(dishes, categories),
    [dishes, categories],
  )
  const categoryNames = Object.keys(grouped)
  const [activeCat, setActiveCat] = useState<string>(categoryNames[0] ?? "")

  const filtered = useMemo(() => {
    if (!query.trim()) return grouped
    const q = query.toLowerCase()
    const result: Record<string, Dish[]> = {}
    for (const [cat, list] of Object.entries(grouped)) {
      const matches = list.filter(
        (d) =>
          d.name.toLowerCase().includes(q) ||
          d.description.toLowerCase().includes(q),
      )
      if (matches.length) result[cat] = matches
    }
    return result
  }, [query, grouped])

  const visibleCategories = Object.keys(filtered)

  return (
    <section>
      {/* Heading */}
      <div className="mb-4 flex items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold tracking-tight text-foreground md:text-2xl">
            Menu
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground md:text-sm">
            {dishes.length} {dishes.length === 1 ? "item" : "items"} from{" "}
            {place.name}
          </p>
        </div>
      </div>

      {/* Search */}
      <div className="mb-4 flex h-10 items-center gap-2 rounded-xl border border-border bg-card px-3 focus-within:border-foreground/40">
        <Search size={15} className="shrink-0 text-muted-foreground" strokeWidth={2.25} />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search the menu..."
          className="w-full bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
        />
      </div>

      {/* Sticky category nav */}
      {categoryNames.length > 1 && (
        <div className="sticky top-14 z-20 -mx-4 mb-4 border-b border-border/60 bg-background/95 px-4 py-2 backdrop-blur md:mx-0 md:rounded-xl md:border md:px-2">
          <nav className="hide-scrollbar -mx-1 flex gap-1 overflow-x-auto">
            {categoryNames.map((cat) => {
              const isActive = cat === activeCat
              const count = grouped[cat].length
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setActiveCat(cat)
                    document
                      .getElementById(`menu-section-${cat}`)
                      ?.scrollIntoView({ behavior: "smooth", block: "start" })
                  }}
                  className={cn(
                    "shrink-0 whitespace-nowrap rounded-full px-3 py-1 text-xs font-medium transition-colors duration-150",
                    isActive
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground hover:bg-secondary/60",
                  )}
                >
                  {cat}
                  <span
                    className={cn(
                      "ml-1.5 text-[10px] font-semibold",
                      isActive ? "opacity-70" : "opacity-50",
                    )}
                  >
                    {count}
                  </span>
                </button>
              )
            })}
          </nav>
        </div>
      )}

      {/* Sections */}
      {visibleCategories.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border/70 px-6 py-12 text-center">
          <p className="text-sm text-muted-foreground">
            No items match &ldquo;{query}&rdquo;.
          </p>
        </div>
      ) : (
        <div className="space-y-8">
          {visibleCategories.map((cat) => (
            <div key={cat} id={`menu-section-${cat}`}>
              <h3 className="mb-3 flex items-baseline gap-2 font-display text-base font-bold tracking-tight text-foreground md:text-lg">
                {cat}
                <span className="text-xs font-normal text-muted-foreground">
                  {filtered[cat].length} {filtered[cat].length === 1 ? "item" : "items"}
                </span>
              </h3>
              <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
                {filtered[cat].map((dish) => (
                  <MenuItemCard key={dish.id} dish={dish} />
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  )
}
