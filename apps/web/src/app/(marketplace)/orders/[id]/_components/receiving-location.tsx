import { MapPin, ShoppingBag, Utensils } from "lucide-react"
import type { FulfillmentMode, Place } from "../../../components/marketplace/place-card"

interface ReceivingLocationProps {
  mode: FulfillmentMode
  place: Place
}

const modeMeta = {
  "dine-in": {
    heading: "Dining at",
    icon: Utensils,
    actionLabel: "Directions",
  },
  "takeaway": {
    heading: "Pick up at",
    icon: ShoppingBag,
    actionLabel: "Directions",
  },
} as const

export function ReceivingLocation({ mode, place }: ReceivingLocationProps) {
  const meta = modeMeta[mode]
  const Icon = meta.icon

  const primaryLine = place.name
  const secondaryLine = place.address ?? "Victoria Island, Lagos"
  const tagLabel = place.type

  return (
    <section className="overflow-hidden rounded-2xl bg-card ring-1 ring-border/50 shadow-[0_1px_2px_0_rgba(0,0,0,0.04)]">
      <header className="flex items-center justify-between gap-2 border-b border-border/60 px-4 py-3">
        <div className="flex items-center gap-1.5">
          <Icon size={12} strokeWidth={2.5} className="text-foreground/70" />
          <p className="text-[11px] font-semibold uppercase tracking-wider text-foreground">
            {meta.heading}
          </p>
        </div>
        <button
          type="button"
          className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-foreground hover:text-foreground/70 transition-colors"
        >
          {meta.actionLabel}
        </button>
      </header>

      <div className="space-y-3 p-4">
        {/* Address block */}
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-secondary ring-1 ring-inset ring-border/60">
            <MapPin size={14} strokeWidth={2.25} className="text-foreground/70" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <p className="truncate text-sm font-bold tracking-tight text-foreground">
                {primaryLine}
              </p>
              <span className="inline-flex shrink-0 items-center rounded-md bg-secondary px-1.5 py-0.5 text-[9.5px] font-bold uppercase tracking-wider text-foreground/70">
                {tagLabel}
              </span>
            </div>
            <p className="mt-0.5 truncate text-[11.5px] text-muted-foreground">
              {secondaryLine}
            </p>
          </div>
        </div>

        {/* Hours info */}
        <div className="space-y-1 rounded-xl bg-secondary/40 p-3 ring-1 ring-inset ring-border/40">
          <p className="text-[10.5px] font-semibold uppercase tracking-wider text-muted-foreground">
            Today's hours
          </p>
          <p className="text-[12px] font-semibold text-foreground">
            {"8:00 AM – 10:00 PM"}
          </p>
          <p className="text-[11px] text-success">
            Open now · closes in 8h
          </p>
        </div>
      </div>
    </section>
  )
}
