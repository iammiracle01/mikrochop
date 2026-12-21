"use client"

import { useMemo, useState } from "react"
import { Check, Minus, Plus } from "lucide-react"
import { cn } from "@/lib/utils"
import type {
  Dish,
  DishExtra,
  DishSize,
} from "../../../components/marketplace/_data/dishes"
import { useCart } from "../../../components/marketplace/_cart/cart-context"

interface DishCustomizerProps {
  dish: Dish
}

// Sensible demo sizes/extras when not in data
const defaultSizes: DishSize[] = [
  { id: "regular", label: "Regular", priceDelta: 0, description: "Single portion" },
  { id: "large", label: "Large", priceDelta: 800, description: "Adds ~30% more" },
  {
    id: "family",
    label: "Family",
    priceDelta: 2200,
    description: "Serves 2-3 people",
  },
]

const defaultExtras: DishExtra[] = [
  { id: "extra-meat", label: "Extra meat", price: 700 },
  { id: "extra-plantain", label: "Side of plantain", price: 500 },
  { id: "extra-sauce", label: "Extra sauce", price: 200 },
  { id: "soft-drink", label: "Soft drink", price: 400 },
]

export function DishCustomizer({ dish }: DishCustomizerProps) {
  const sizes = dish.sizes ?? defaultSizes
  const extras = dish.extras ?? defaultExtras

  const [sizeId, setSizeId] = useState(sizes[0].id)
  const [pickedExtras, setPickedExtras] = useState<string[]>([])
  const [instructions, setInstructions] = useState("")
  const [qty, setQty] = useState(1)
  const [justAdded, setJustAdded] = useState(false)

  const { add } = useCart()

  const sizeData = sizes.find((s) => s.id === sizeId)!
  const extrasTotal = useMemo(
    () =>
      pickedExtras.reduce((sum, id) => {
        const e = extras.find((x) => x.id === id)
        return sum + (e?.price ?? 0)
      }, 0),
    [pickedExtras, extras]
  )

  const unitPrice = dish.price + sizeData.priceDelta + extrasTotal
  const lineTotal = unitPrice * qty

  const toggleExtra = (id: string) =>
    setPickedExtras((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    )

  const handleAdd = () => {
    // For demo we just add the base dish — full builder would persist customizations
    for (let i = 0; i < qty; i++) {
      add({
        id: dish.id,
        name: dish.name,
        price: unitPrice,
        image: dish.image,
        placeName: dish.placeName,
        placeId: dish.placeId,
      })
    }
    setJustAdded(true)
    setTimeout(() => setJustAdded(false), 1800)
  }

  return (
    <aside className="space-y-4 lg:sticky lg:top-20 lg:self-start">
      {/* Customize card */}
      <div className="overflow-hidden rounded-2xl bg-card ring-1 ring-border/50 shadow-[0_1px_2px_0_rgba(0,0,0,0.04)]">
        {/* Size picker */}
        <section className="border-b border-border/60 p-4 md:p-5">
          <header className="mb-3 flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-foreground">
              Choose size
            </h3>
            <span className="rounded-md bg-secondary px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-foreground/70">
              Required
            </span>
          </header>
          <div className="space-y-1.5">
            {sizes.map((s) => {
              const isActive = sizeId === s.id
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSizeId(s.id)}
                  className={cn(
                    "flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-left transition-all duration-150",
                    isActive
                      ? "bg-primary text-primary-foreground shadow-[0_2px_5px_-1px_rgba(0,0,0,0.2),inset_0_1px_0_rgba(255,255,255,0.1)]"
                      : "hover:bg-secondary/60"
                  )}
                >
                  <div className="min-w-0 flex-1">
                    <p
                      className={cn(
                        "text-sm font-semibold",
                        isActive ? "text-primary-foreground" : "text-foreground"
                      )}
                    >
                      {s.label}
                    </p>
                    {s.description && (
                      <p
                        className={cn(
                          "mt-0.5 text-[11px]",
                          isActive
                            ? "text-primary-foreground/70"
                            : "text-muted-foreground"
                        )}
                      >
                        {s.description}
                      </p>
                    )}
                  </div>
                  <span
                    className={cn(
                      "shrink-0 text-sm font-bold tabular-nums",
                      isActive ? "text-primary-foreground" : "text-foreground"
                    )}
                  >
                    {s.priceDelta === 0
                      ? "Included"
                      : `+₦${s.priceDelta.toLocaleString()}`}
                  </span>
                </button>
              )
            })}
          </div>
        </section>

        {/* Extras */}
        <section className="border-b border-border/60 p-4 md:p-5">
          <header className="mb-3 flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-foreground">
              Add extras
            </h3>
            <span className="text-[11px] text-muted-foreground">Optional</span>
          </header>
          <div className="space-y-1">
            {extras.map((e) => {
              const checked = pickedExtras.includes(e.id)
              return (
                <button
                  key={e.id}
                  type="button"
                  onClick={() => toggleExtra(e.id)}
                  className={cn(
                    "flex w-full items-center justify-between gap-3 rounded-lg px-2 py-2 text-left transition-colors",
                    "hover:bg-secondary/60"
                  )}
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className={cn(
                        "flex h-4 w-4 shrink-0 items-center justify-center rounded transition-all duration-150",
                        checked
                          ? "bg-primary text-primary-foreground shadow-[inset_0_1px_0_rgba(255,255,255,0.1)]"
                          : "ring-1 ring-inset ring-border/80 bg-background"
                      )}
                    >
                      {checked && <Check size={10} strokeWidth={3} />}
                    </span>
                    <span className="text-sm font-medium text-foreground">
                      {e.label}
                    </span>
                  </div>
                  <span className="shrink-0 text-sm font-semibold tabular-nums text-foreground/70">
                    +₦{e.price.toLocaleString()}
                  </span>
                </button>
              )
            })}
          </div>
        </section>

        {/* Special instructions */}
        <section className="border-b border-border/60 p-4 md:p-5">
          <header className="mb-2 flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-foreground">
              Special instructions
            </h3>
            <span className="tabular-nums text-[11px] text-muted-foreground">
              {instructions.length}/140
            </span>
          </header>
          <textarea
            value={instructions}
            onChange={(e) =>
              setInstructions(e.target.value.slice(0, 140))
            }
            placeholder="No onions, extra spicy, allergic to peanuts..."
            rows={3}
            className="w-full resize-none rounded-lg bg-secondary px-3 py-2 text-sm text-foreground ring-1 ring-inset ring-border/70 placeholder:text-muted-foreground outline-none focus:bg-background focus:ring-foreground/30 transition-all"
          />
        </section>

        {/* Qty + Add to cart */}
        <section className="bg-secondary/40 p-4 md:p-5">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Quantity
            </span>
            <div className="inline-flex items-center rounded-full bg-background ring-1 ring-inset ring-border shadow-[inset_0_1px_2px_rgba(0,0,0,0.04)]">
              <button
                type="button"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                aria-label="Decrease quantity"
                disabled={qty <= 1}
                className="flex h-8 w-8 items-center justify-center rounded-full text-foreground/70 transition-all duration-150 hover:text-foreground active:scale-90 disabled:opacity-30"
              >
                <Minus size={13} strokeWidth={2.5} />
              </button>
              <span className="min-w-7 text-center text-sm font-bold tabular-nums text-foreground">
                {qty}
              </span>
              <button
                type="button"
                onClick={() => setQty((q) => q + 1)}
                aria-label="Increase quantity"
                className="flex h-8 w-8 items-center justify-center rounded-full text-foreground/70 transition-all duration-150 hover:text-foreground active:scale-90"
              >
                <Plus size={13} strokeWidth={2.5} />
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={handleAdd}
            className={cn(
              "group flex w-full items-center justify-between gap-2 rounded-full px-4 py-3",
              "bg-primary text-primary-foreground font-semibold text-sm",
              "shadow-[0_2px_5px_-1px_rgba(0,0,0,0.2),inset_0_1px_0_rgba(255,255,255,0.1)]",
              "hover:shadow-[0_4px_10px_-2px_rgba(0,0,0,0.25),inset_0_1px_0_rgba(255,255,255,0.12)]",
              "transition-all duration-150 active:scale-[0.98]"
            )}
          >
            <span className="inline-flex items-center gap-1.5">
              {justAdded ? (
                <>
                  <Check size={14} strokeWidth={2.75} />
                  Added to cart
                </>
              ) : (
                <>
                  <Plus size={14} strokeWidth={2.75} />
                  Add to cart
                </>
              )}
            </span>
            <span className="tabular-nums">
              ₦{lineTotal.toLocaleString()}
            </span>
          </button>
        </section>
      </div>
    </aside>
  )
}
