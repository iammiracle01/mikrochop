import Link from "next/link"
import { MapPin, Phone, RotateCcw, ShoppingBag, Utensils } from "lucide-react"
import type { FulfillmentMode, Place } from "../../../components/marketplace/place-card"

interface OrderActionsProps {
  mode: FulfillmentMode
  place: Place
}

export function OrderActions({ mode, place }: OrderActionsProps) {
  const actions: {
    icon: typeof Phone
    label: string
    sublabel: string
    href?: string
    primary?: boolean
  }[] = []

  actions.push(
    {
      icon: MapPin,
      label: "Get directions",
      sublabel: place.address ?? "Victoria Island, Lagos",
      primary: true,
    },
    {
      icon: Phone,
      label: "Call the place",
      sublabel: place.name,
    },
    {
      icon: mode === "dine-in" ? Utensils : ShoppingBag,
      label: mode === "dine-in" ? "Place details" : "Pickup details",
      sublabel: "Hours · Map · More",
      href: `/places/${place.id}`,
    }
  )

  return (
    <section className="grid grid-cols-1 gap-2 sm:grid-cols-3">
      {actions.map((a, i) => {
        const Icon = a.icon
        const content = (
          <div
            className={`group flex items-center gap-3 rounded-2xl p-3.5 ring-1 ring-border/50 shadow-[0_1px_2px_0_rgba(0,0,0,0.04)] transition-all duration-150 hover:ring-foreground/15 hover:shadow-[0_3px_8px_-2px_rgba(0,0,0,0.08)] ${a.primary ? "bg-primary text-primary-foreground ring-primary" : "bg-card text-foreground"}`}
          >
            <div
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${a.primary ? "bg-primary-foreground/15" : "bg-secondary"}`}
            >
              <Icon
                size={14}
                strokeWidth={2.25}
                className={a.primary ? "text-primary-foreground" : "text-foreground/70"}
              />
            </div>
            <div className="min-w-0 flex-1">
              <p className={`text-sm font-semibold leading-tight ${a.primary ? "text-background" : "text-foreground"}`}>
                {a.label}
              </p>
              <p
                className={`mt-0.5 truncate text-[11px] leading-tight ${a.primary ? "text-background/70" : "text-muted-foreground"}`}
              >
                {a.sublabel}
              </p>
            </div>
          </div>
        )

        return a.href ? (
          <Link key={i} href={a.href} className="block">
            {content}
          </Link>
        ) : (
          <button key={i} type="button" className="block text-left">
            {content}
          </button>
        )
      })}

      {/* Reorder full-width below */}
      <Link
        href={`/places/${place.id}`}
        className="col-span-full mt-1 flex items-center justify-center gap-1.5 rounded-2xl bg-secondary py-3 text-xs font-semibold text-foreground ring-1 ring-inset ring-border/40 transition-colors hover:bg-secondary/70"
      >
        <RotateCcw size={12} strokeWidth={2.5} />
        Order this again
      </Link>
    </section>
  )
}
