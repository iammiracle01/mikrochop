"use client"

import { useMemo } from "react"
import { AlertTriangle, Check, ShoppingBag, Utensils, type LucideIcon } from "lucide-react"
import { cn } from "@/lib/utils"
import { useCart } from "../../components/marketplace/_cart/cart-context"
import { usePlaces } from "@/lib/hooks/use-marketplace-feed"
import type { FulfillmentMode } from "../../components/marketplace/place-card"

const modes: {
  id: FulfillmentMode
  label: string
  description: string
  icon: LucideIcon
}[] = [
  {
    id: "dine-in",
    label: "Dine-in",
    description: "Order ahead, eat there",
    icon: Utensils,
  },
  {
    id: "takeaway",
    label: "Takeaway",
    description: "Order online, pick it up yourself",
    icon: ShoppingBag,
  },
]

interface CheckoutModeSelectorProps {
  unsupportedPlaces: string[]
  placeIds: string[]
}

export function CheckoutModeSelector({
  unsupportedPlaces,
  placeIds,
}: CheckoutModeSelectorProps) {
  const { fulfillmentMode, setFulfillmentMode } = useCart()
  const places = usePlaces()
  const placeMap = useMemo(
    () => new Map(places.map((p) => [p.id, p])),
    [places],
  )

  return (
    <section className="rounded-2xl bg-card p-4 ring-1 ring-border/50 shadow-[0_1px_2px_0_rgba(0,0,0,0.04)] md:p-5">
      <header className="mb-3">
        <h2 className="font-display text-base font-bold tracking-tight text-foreground md:text-lg">
          How do you want it?
        </h2>
        <p className="mt-0.5 text-xs text-muted-foreground">
          Choose how you'd like to receive your order
        </p>
      </header>

      <div className="grid grid-cols-2 gap-2">
        {modes.map((m) => {
          const Icon = m.icon
          const isActive = fulfillmentMode === m.id

          // Count how many places in cart support this mode
          const supportCount = placeIds.filter((id) => {
            const place = placeMap.get(id)
            return place?.fulfillment.includes(m.id)
          }).length

          const allSupport = supportCount === placeIds.length
          const noneSupport = supportCount === 0

          return (
            <button
              key={m.id}
              type="button"
              onClick={() => setFulfillmentMode(m.id)}
              disabled={noneSupport}
              className={cn(
                "group relative flex flex-col items-start gap-1.5 rounded-xl p-3 text-left text-foreground transition-all duration-150",
                isActive
                  ? "bg-card ring-2 ring-foreground shadow-[0_2px_5px_-1px_rgba(0,0,0,0.08)]"
                  : "bg-secondary/40 ring-1 ring-inset ring-border/50 hover:bg-secondary/70 hover:ring-foreground/15",
                noneSupport && "opacity-40 cursor-not-allowed hover:bg-secondary/40 hover:ring-border/50"
              )}
            >
              {/* Checkmark badge — top-right */}
              {isActive && (
                <span className="absolute -right-1.5 -top-1.5 inline-flex h-5 w-5 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-[0_2px_5px_-1px_rgba(0,0,0,0.25)] ring-2 ring-card">
                  <Check size={11} strokeWidth={3} />
                </span>
              )}

              <div className="flex w-full items-center justify-between">
                <Icon size={16} strokeWidth={2.25} className="text-foreground/85" />
                {!allSupport && !noneSupport && (
                  <span className="text-[9.5px] font-bold uppercase tracking-wider text-attention">
                    {supportCount}/{placeIds.length}
                  </span>
                )}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold leading-tight">{m.label}</p>
                <p className="mt-0.5 text-[10.5px] leading-tight text-muted-foreground">
                  {noneSupport ? "Not available" : m.description}
                </p>
              </div>
            </button>
          )
        })}
      </div>

      {/* Warning when current mode isn't supported by all places */}
      {unsupportedPlaces.length > 0 && (
        <div className="mt-3 flex items-start gap-2 rounded-xl bg-attention-muted p-3 ring-1 ring-inset ring-attention/20">
          <AlertTriangle
            size={14}
            strokeWidth={2.25}
            className="mt-0.5 shrink-0 text-attention"
          />
          <div className="text-xs text-foreground/80 leading-relaxed">
            <p className="font-semibold text-foreground">
              {unsupportedPlaces.length}{" "}
              {unsupportedPlaces.length === 1 ? "place doesn't" : "places don't"}{" "}
              offer this option
            </p>
            <p className="mt-0.5">
              {unsupportedPlaces.join(", ")} — pick another order type or remove
              these items from your cart.
            </p>
          </div>
        </div>
      )}
    </section>
  )
}
