import { Info, AlertCircle, ShieldCheck } from "lucide-react"
import { cn } from "@/lib/utils"
import type { Dish } from "../../../components/marketplace/_data/dishes"

interface DishInfoProps {
  dish: Dish
}

const DIETARY_BADGES = [
  { key: "vegetarian", label: "Vegetarian", color: "bg-success text-success-foreground" },
  { key: "vegan",      label: "Vegan",      color: "bg-success text-success-foreground" },
  { key: "glutenFree", label: "Gluten-free", color: "bg-info text-info-foreground" },
  { key: "halal",      label: "Halal",      color: "bg-emerald-600 text-white" },
  { key: "kosher",     label: "Kosher",     color: "bg-secondary text-foreground" },
] as const

export function DishInfo({ dish }: DishInfoProps) {
  const allergens = dish.allergens ?? defaultAllergens(dish)
  const longDescription =
    dish.longDescription ??
    (dish.description
      ? `${dish.description} Made fresh to order at ${dish.placeName}.`
      : `Made fresh to order with quality ingredients by experienced chefs at ${dish.placeName}.`)

  const activeBadges = DIETARY_BADGES.filter((b) => dish[b.key as keyof Dish])

  return (
    <div className="space-y-4">
      {/* About */}
      <section className="rounded-2xl bg-card p-4 ring-1 ring-border/50 shadow-[0_1px_2px_0_rgba(0,0,0,0.04)] md:p-5">
        <header className="mb-3 flex items-center gap-1.5">
          <Info size={13} strokeWidth={2.25} className="text-foreground/70" />
          <h2 className="text-xs font-semibold uppercase tracking-wider text-foreground">
            About this dish
          </h2>
        </header>
        <p className="text-sm leading-relaxed text-muted-foreground">
          {longDescription}
        </p>
      </section>

      {/* Dietary info */}
      {activeBadges.length > 0 && (
        <section className="rounded-2xl bg-card p-4 ring-1 ring-border/50 shadow-[0_1px_2px_0_rgba(0,0,0,0.04)] md:p-5">
          <header className="mb-3 flex items-center gap-1.5">
            <ShieldCheck size={13} strokeWidth={2.25} className="text-success" />
            <h2 className="text-xs font-semibold uppercase tracking-wider text-foreground">
              Dietary info
            </h2>
          </header>
          <div className="flex flex-wrap gap-1.5">
            {activeBadges.map((b) => (
              <span
                key={b.key}
                className={cn(
                  "inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold",
                  b.color
                )}
              >
                {b.label}
              </span>
            ))}
          </div>
        </section>
      )}

      {/* Allergens */}
      {allergens.length > 0 && (
        <section className="rounded-2xl bg-attention-muted p-4 ring-1 ring-attention/20 md:p-5">
          <header className="mb-2 flex items-center gap-1.5">
            <AlertCircle size={13} strokeWidth={2.25} className="text-attention" />
            <h2 className="text-xs font-semibold uppercase tracking-wider text-foreground">
              Contains allergens
            </h2>
          </header>
          <p className="mb-2 text-xs text-muted-foreground leading-relaxed">
            This dish may contain the following common allergens. Please check before ordering.
          </p>
          <div className="flex flex-wrap gap-1.5">
            {allergens.map((a) => (
              <span
                key={a}
                className="inline-flex items-center rounded-full bg-background px-2.5 py-1 text-xs font-semibold text-foreground/80 ring-1 ring-inset ring-attention/30"
              >
                {a}
              </span>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}

// ── Fallback allergen detection ──────────────────────────────────────

function defaultAllergens(dish: Dish): string[] {
  const name = dish.name.toLowerCase()
  const list: string[] = []
  if (/fish|shrimp|prawn|seafood/.test(name)) list.push("Seafood")
  if (/peanut|groundnut/.test(name)) list.push("Peanuts")
  if (/milk|cheese|cream|butter/.test(name)) list.push("Dairy")
  if (/wheat|bread|pasta|noodle/.test(name)) list.push("Gluten")
  if (/egg/.test(name)) list.push("Eggs")
  if (list.length === 0 && !dish.vegetarian) list.push("Gluten")
  return list
}
