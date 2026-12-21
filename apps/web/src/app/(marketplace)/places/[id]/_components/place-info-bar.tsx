import { Clock, ShoppingBag, MapPin } from "lucide-react"
import type { Place } from "../../../components/marketplace/place-card"

interface PlaceInfoBarProps {
  place: Place
}

export function PlaceInfoBar({ place }: PlaceInfoBarProps) {
  const minOrderLabel = place.minOrderAmount
    ? `${place.currency ?? ""}${Number(place.minOrderAmount).toLocaleString()}`
    : null

  const items = [
    place.prepTime
      ? { icon: Clock, label: "Avg. prep time", value: place.prepTime }
      : null,
    minOrderLabel
      ? { icon: ShoppingBag, label: "Min. order", value: minOrderLabel }
      : null,
    place.distance
      ? { icon: MapPin, label: "Distance", value: place.distance }
      : null,
  ].filter(Boolean) as { icon: typeof Clock; label: string; value: string }[]

  if (items.length === 0) return null

  return (
    <div className="mt-5 grid grid-cols-2 gap-2 rounded-2xl border border-border/70 bg-card p-2 md:grid-cols-3 md:gap-0 md:p-0">
      {items.map((item, idx) => {
        const Icon = item.icon
        return (
          <div
            key={item.label}
            className={cn_borderClasses(idx)}
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-secondary">
              <Icon size={15} strokeWidth={2.25} className="text-foreground/70" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                {item.label}
              </p>
              <p className="truncate text-sm font-semibold text-foreground">
                {item.value}
              </p>
            </div>
          </div>
        )
      })}
    </div>
  )
}

function cn_borderClasses(idx: number) {
  const base =
    "flex items-center gap-2.5 rounded-xl p-2.5 md:rounded-none md:p-4"
  if (idx > 0) {
    return `${base} md:border-l md:border-border/60`
  }
  return base
}
