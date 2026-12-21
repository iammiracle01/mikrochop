"use client"

import { Clock, ShoppingBag, Store, Utensils } from "lucide-react"
import type { Place, FulfillmentMode } from "../../../components/marketplace/place-card"

interface OrderHeroProps {
  mode: FulfillmentMode
  place: Place
  createdAt?: string
  estimatedReady?: string | null
  orderStatus?: string
}

const modeMeta = {
  "dine-in": {
    badge: "Dine-in",
    icon: Utensils,
    readyLabel: "Your table will be ready",
    doneLabel: "Enjoying your meal",
  },
  "takeaway": {
    badge: "Takeaway",
    icon: ShoppingBag,
    readyLabel: "Ready for pickup at",
    doneLabel: "Picked up",
  },
} as const

function formatTime(iso?: string | null): string | null {
  if (!iso) return null
  try {
    return new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
  } catch {
    return null
  }
}

export function OrderHero({
  mode,
  place,
  createdAt,
  estimatedReady,
  orderStatus,
}: OrderHeroProps) {
  const meta = modeMeta[mode]
  const Icon = meta.icon

  const status = orderStatus?.toUpperCase()
  const isDone = status === "COMPLETED" || status === "CANCELLED"
  const isReady = status === "READY"

  const etaTime = formatTime(estimatedReady)
  const placedTime = formatTime(createdAt)

  // Only show ETA if the backend actually returned one.
  // If there's no ETA yet, show "Order placed at <createdAt>" instead of
  // misleadingly displaying createdAt as the ready/pickup time.
  const showEta = !!etaTime && !isDone
  const timeDisplay = showEta ? etaTime! : placedTime ?? "—"
  const labelDisplay = isDone
    ? meta.doneLabel
    : isReady
      ? (mode === "dine-in" ? "Your table is ready" : "Ready for pickup!")
      : showEta
        ? meta.readyLabel
        : "Order placed"

  const subLine = showEta
    ? "Estimated ready time"
    : placedTime
      ? "Placed at"
      : ""

  return (
    <section className="overflow-hidden rounded-2xl bg-card ring-1 ring-border/50 shadow-[0_1px_2px_0_rgba(0,0,0,0.04)]">
      <div className="flex items-stretch">
        {/* Image */}
        <div className="relative h-28 w-28 shrink-0 overflow-hidden bg-secondary sm:h-32 sm:w-36 md:h-36 md:w-44">
          {place.image ? (
            <img
              src={place.image}
              alt={place.name}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-secondary">
              <Store size={28} strokeWidth={1.5} className="text-foreground/20" />
            </div>
          )}

          {/* Mode badge */}
          <div className="absolute bottom-2 left-2 inline-flex items-center gap-1 rounded-md bg-black/50 px-1.5 py-0.5 text-[9.5px] font-bold uppercase tracking-[0.06em] text-white backdrop-blur-sm shadow-[inset_0_1px_0_rgba(255,255,255,0.1)]">
            <Icon size={10} strokeWidth={2.5} />
            {meta.badge}
          </div>
        </div>

        {/* Info */}
        <div className="flex min-w-0 flex-1 flex-col justify-center gap-1 p-3 sm:p-4 md:p-5">
          <p className="text-[10.5px] font-semibold uppercase tracking-wider text-muted-foreground">
            {labelDisplay}
          </p>
          <p className="font-display text-xl font-bold tracking-tight text-foreground md:text-2xl">
            {timeDisplay}
          </p>
          <div className="flex items-center gap-1.5 text-[11.5px] text-muted-foreground">
            <Clock size={11} strokeWidth={2.25} />
            <span>{subLine || "At"}</span>
            <span className="text-border">·</span>
            <span className="truncate">{place.name}</span>
          </div>
        </div>
      </div>
    </section>
  )
}
