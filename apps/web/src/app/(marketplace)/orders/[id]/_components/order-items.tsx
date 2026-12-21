import Link from "next/link"
import { ArrowRight, ShoppingBag } from "lucide-react"
import type { FulfillmentMode, Place } from "../../../components/marketplace/place-card"
import type { PublicOrder } from "@/lib/api/tenant-api"

interface OrderItemsProps {
  mode: FulfillmentMode
  place: Place
  order: PublicOrder
}

export function OrderItems({ place, order }: OrderItemsProps) {
  const subtotal = Number(order.subtotal) || 0
  const total = Number(order.total) || 0

  return (
    <section className="overflow-hidden rounded-2xl bg-card ring-1 ring-border/50 shadow-[0_1px_2px_0_rgba(0,0,0,0.04)]">
      {/* Place header */}
      <header className="flex items-center gap-3 border-b border-border/60 p-4 md:p-5">
        <Link
          href={`/places/${place.id}`}
          className="relative h-11 w-11 shrink-0 overflow-hidden rounded-xl bg-muted ring-1 ring-border/50"
        >
          {place.image ? (
            <img
              src={place.image}
              alt={place.name}
              className="h-full w-full object-cover"
              loading="lazy"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-secondary">
              <ShoppingBag size={14} strokeWidth={1.75} className="text-foreground/30" />
            </div>
          )}
        </Link>
        <div className="min-w-0 flex-1">
          <Link
            href={`/places/${place.id}`}
            className="block truncate font-display text-base font-bold tracking-tight text-foreground hover:text-foreground/70 transition-colors"
          >
            {place.name}
          </Link>
          {place.cuisine?.length > 0 && (
            <p className="mt-0.5 truncate text-[11.5px] text-muted-foreground">
              {place.cuisine.slice(0, 3).join(" · ")}
            </p>
          )}
        </div>
        <Link
          href={`/places/${place.id}`}
          className="hidden sm:inline-flex shrink-0 items-center gap-0.5 text-[11px] font-semibold text-foreground hover:text-foreground/70 transition-colors"
        >
          Visit
          <ArrowRight size={11} strokeWidth={2.5} />
        </Link>
      </header>

      {/* Items */}
      <ul className="divide-y divide-border/60">
        {order.items.map((item) => {
          const name = item.productName ?? item.product?.name ?? "Item"
          const image = item.product?.images?.[0] ?? ""
          const qty = item.quantity ?? 1
          const unitPrice = Number(item.unitPrice) || 0
          const itemTotal = Number(item.total) || unitPrice * qty
          const notes = item.notes

          return (
            <li key={item.id} className="flex items-center gap-3 p-4 md:px-5">
              <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-muted">
                {image ? (
                  <img
                    src={image}
                    alt={name}
                    className="h-full w-full object-cover"
                    loading="lazy"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-secondary">
                    <ShoppingBag size={16} strokeWidth={1.75} className="text-foreground/30" />
                  </div>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline gap-1.5">
                  <span className="shrink-0 text-[11px] font-bold tabular-nums text-muted-foreground">
                    {qty}×
                  </span>
                  <p className="line-clamp-1 text-sm font-semibold tracking-tight text-foreground">
                    {name}
                  </p>
                </div>
                {notes && (
                  <p className="mt-0.5 line-clamp-1 text-[11px] text-muted-foreground">
                    {notes}
                  </p>
                )}
                {qty > 1 && (
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    ₦{unitPrice.toLocaleString()} each
                  </p>
                )}
              </div>
              <span className="shrink-0 text-sm font-bold tabular-nums text-foreground">
                ₦{itemTotal.toLocaleString()}
              </span>
            </li>
          )
        })}
      </ul>

      {/* Totals */}
      <div className="space-y-1.5 border-t border-border/60 bg-secondary/30 p-4 text-sm md:px-5">
        <Row label="Subtotal" value={subtotal} muted />
        {order.tax > 0 && <Row label="Tax" value={order.tax} muted />}
        {order.tip != null && order.tip > 0 && <Row label="Tip" value={order.tip} muted />}
        <div className="my-1.5 h-px bg-border/60" />
        <Row label="Total paid" value={total} emphasized />
      </div>
    </section>
  )
}

function Row({
  label,
  value,
  muted,
  emphasized,
}: {
  label: string
  value: number
  muted?: boolean
  emphasized?: boolean
}) {
  return (
    <div
      className={`flex items-center justify-between ${muted ? "text-muted-foreground" : ""} ${emphasized ? "text-foreground" : ""}`}
    >
      <span className={emphasized ? "font-semibold" : ""}>{label}</span>
      <span
        className={`tabular-nums ${emphasized ? "text-base font-bold tracking-tight text-foreground" : ""}`}
      >
        ₦{value.toLocaleString()}
      </span>
    </div>
  )
}
