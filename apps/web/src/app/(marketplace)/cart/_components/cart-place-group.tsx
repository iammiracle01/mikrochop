"use client"

import Link from "next/link"
import { Minus, Plus, ShoppingBag, Store, X } from "lucide-react"
import { cn } from "@/lib/utils"
import { useCart, type CartItem } from "../../components/marketplace/_cart/cart-context"

export interface PlaceGroup {
  placeId: string
  placeName: string
  items: CartItem[]
  subtotal: number
  image?: string
}

export function CartPlaceGroup({ group }: { group: PlaceGroup }) {
  return (
    <article className="overflow-hidden rounded-2xl border border-border/60 bg-card">
      {/* Place header */}
      <header className="flex items-center gap-3 border-b border-border/60 px-4 py-3.5 md:px-5">
        {group.image ? (
          <Link
            href={`/places/${group.placeId}`}
            className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-muted"
          >
            <img
              src={group.image}
              alt={group.placeName}
              className="h-full w-full object-cover"
              loading="lazy"
            />
          </Link>
        ) : (
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-secondary">
            <Store
              size={17}
              strokeWidth={2.25}
              className="text-foreground/70"
            />
          </div>
        )}
        <div className="min-w-0 flex-1">
          <Link
            href={`/places/${group.placeId}`}
            className="block truncate font-display text-base font-bold tracking-tight text-foreground transition-colors hover:text-foreground/70"
          >
            {group.placeName}
          </Link>
        </div>
        <Link
          href={`/places/${group.placeId}`}
          className="shrink-0 text-[11px] font-semibold uppercase tracking-wider text-foreground hover:underline"
        >
          Add more
        </Link>
      </header>

      {/* Items */}
      <ul className="divide-y divide-border/60">
        {group.items.map((item) => (
          <CartPageLineItem key={item.id} item={item} />
        ))}
      </ul>

      {/* Per-place subtotal */}
      <footer className="flex items-center justify-between bg-secondary/40 px-4 py-3 md:px-5">
        <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Subtotal
        </span>
        <span className="text-base font-bold tracking-tight tabular-nums text-foreground">
          ₦{group.subtotal.toLocaleString()}
        </span>
      </footer>
    </article>
  )
}

function CartPageLineItem({ item }: { item: CartItem }) {
  const { increment, decrement, remove } = useCart()
  const baseName = item.name.split("§")[0]

  return (
    <li className="flex items-stretch gap-4 px-4 py-4 md:px-5">
      <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-muted">
        {item.image ? (
          <img
            src={item.image}
            alt={baseName}
            className="h-full w-full object-cover"
            loading="lazy"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-secondary">
            <ShoppingBag size={22} strokeWidth={1.75} className="text-foreground/30" />
          </div>
        )}
      </div>
      <div className="flex min-w-0 flex-1 flex-col">
        {(() => {
          const [baseName, variantLabel] = item.name.split("§")
          return (
            <>
              <div className="flex items-start justify-between gap-2">
                <h4 className="line-clamp-1 text-[15px] font-semibold tracking-tight text-foreground">
                  {baseName}
                </h4>
                <button
                  type="button"
                  onClick={() => remove(item.id)}
                  aria-label={`Remove ${baseName}`}
                  className="shrink-0 rounded-full p-1 text-muted-foreground transition-colors hover:bg-secondary hover:text-destructive"
                >
                  <X size={15} strokeWidth={2.25} />
                </button>
              </div>
              {variantLabel && (
                <div className="mt-1 flex items-center gap-1.5">
                  <div className="h-3 w-px rounded-full bg-border" />
                  <span className="text-[11px] font-medium text-muted-foreground">{variantLabel}</span>
                </div>
              )}
              <p className="mt-1 text-xs text-muted-foreground">
                ₦{item.price.toLocaleString()} each
              </p>
            </>
          )
        })()}

        <div className="mt-auto flex items-center justify-between pt-3">
          {/* Stepper */}
          <div className="inline-flex items-center rounded-full border border-border bg-background shadow-[inset_0_1px_2px_rgba(0,0,0,0.04)]">
            <button
              type="button"
              onClick={() => decrement(item.id)}
              aria-label={`Decrease ${baseName}`}
              className={cn(
                "flex h-8 w-8 items-center justify-center rounded-full text-foreground/70",
                "transition-all duration-150 hover:text-foreground active:scale-90"
              )}
            >
              <Minus size={13} strokeWidth={2.5} />
            </button>
            <span className="min-w-7 text-center text-sm font-bold tabular-nums text-foreground">
              {item.qty}
            </span>
            <button
              type="button"
              onClick={() => increment(item.id)}
              aria-label={`Increase ${baseName}`}
              className={cn(
                "flex h-8 w-8 items-center justify-center rounded-full text-foreground/70",
                "transition-all duration-150 hover:text-foreground active:scale-90"
              )}
            >
              <Plus size={13} strokeWidth={2.5} />
            </button>
          </div>
          <span className="text-base font-bold tracking-tight tabular-nums text-foreground">
            ₦{(item.price * item.qty).toLocaleString()}
          </span>
        </div>
      </div>
    </li>
  )
}
