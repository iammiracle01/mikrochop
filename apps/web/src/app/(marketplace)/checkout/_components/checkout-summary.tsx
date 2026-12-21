"use client"

import {
  ArrowRight,
  Loader2,
  Lock,
  ShieldCheck,
  ShoppingBag,
  Utensils,
  type LucideIcon,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { useCart, type CartItem } from "../../components/marketplace/_cart/cart-context"
import type { FulfillmentMode } from "../../components/marketplace/place-card"

interface Group {
  placeId: string
  placeName: string
  image?: string
  items: CartItem[]
  subtotal: number
}

interface CheckoutSummaryProps {
  groups: Group[]
  subtotal: number
  total: number
  placingOrder: boolean
  isSignedIn: boolean
  onPlaceOrder: () => void
}

const modeMeta: Record<
  FulfillmentMode,
  { icon: LucideIcon; label: string; cta: string }
> = {
  "dine-in": { icon: Utensils, label: "Dine-in", cta: "Place order" },
  "takeaway": { icon: ShoppingBag, label: "Takeaway", cta: "Place order" },
}

export function CheckoutSummary({
  groups,
  subtotal,
  total,
  placingOrder,
  isSignedIn,
  onPlaceOrder,
}: CheckoutSummaryProps) {
  const { fulfillmentMode } = useCart()
  const meta = modeMeta[fulfillmentMode]
  const ModeIcon = meta.icon

  return (
    <aside className="space-y-4 lg:sticky lg:top-20 lg:self-start">
      <div className="overflow-hidden rounded-2xl bg-card ring-1 ring-border/50 shadow-[0_1px_2px_0_rgba(0,0,0,0.04)]">
        {/* Order header with mode chip */}
        <header className="border-b border-border/60 px-5 py-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-lg font-bold tracking-tight">
              Order summary
            </h2>
            <span className="inline-flex items-center gap-1 rounded-full bg-secondary px-2 py-0.5 text-[10.5px] font-bold uppercase tracking-wider text-foreground ring-1 ring-inset ring-border/40">
              <ModeIcon size={11} strokeWidth={2.5} />
              {meta.label}
            </span>
          </div>
        </header>

        {/* Compact item list grouped by place */}
        <div className="divide-y divide-border/60 max-h-72 overflow-y-auto hide-scrollbar">
          {groups.map((g) => (
            <div key={g.placeId} className="p-4">
              <div className="mb-2 flex items-center gap-2">
                {g.image && (
                  <div className="relative h-7 w-7 shrink-0 overflow-hidden rounded-md bg-muted">
                    <img
                      src={g.image}
                      alt={g.placeName}
                      className="h-full w-full object-cover"
                      loading="lazy"
                    />
                  </div>
                )}
                <p className="truncate text-xs font-bold tracking-tight text-foreground">
                  {g.placeName}
                </p>
              </div>
              <ul className="space-y-1">
                {g.items.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-center justify-between gap-2 text-[12px]"
                  >
                    <span className="truncate text-muted-foreground">
                      <span className="font-semibold text-foreground/80 tabular-nums">
                        {item.qty}×
                      </span>{" "}
                      {item.name}
                    </span>
                    <span className="shrink-0 font-medium text-foreground tabular-nums">
                      ₦{(item.price * item.qty).toLocaleString()}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Breakdown */}
        <div className="space-y-1.5 border-t border-border/60 p-5 text-sm">
          <Row label="Subtotal" value={subtotal} muted />
          <div className="my-2 h-px bg-border/60" />
          <Row label="Total" value={total} emphasized />
        </div>

        {/* CTA */}
        <div className="border-t border-border/60 bg-secondary/30 p-5 space-y-2.5">
          <Button
            size="lg"
            className="w-full gap-2 font-semibold bg-primary text-primary-foreground hover:bg-primary/90 shadow-[0_2px_5px_-1px_rgba(0,0,0,0.2),inset_0_1px_0_rgba(255,255,255,0.1)]"
            onClick={onPlaceOrder}
            disabled={placingOrder}
          >
            {placingOrder ? (
              <>
                <Loader2 size={14} strokeWidth={2.5} className="animate-spin" />
                Placing order...
              </>
            ) : !isSignedIn ? (
              <>
                <Lock size={13} strokeWidth={2.5} />
                Sign in to place order
                <ArrowRight size={13} strokeWidth={2.5} className="ml-auto" />
              </>
            ) : (
              <>
                <Lock size={13} strokeWidth={2.5} />
                {meta.cta}
                <ArrowRight size={13} strokeWidth={2.5} className="ml-auto" />
              </>
            )}
          </Button>
          <p className="text-center text-[11px] text-muted-foreground">
            {isSignedIn
              ? "By placing this order you agree to our terms · Secure checkout"
              : "You must be signed in to complete your order"}
          </p>
        </div>
      </div>

      {/* Trust strip */}
      <div className="rounded-2xl bg-card p-4 ring-1 ring-border/50 shadow-[0_1px_2px_0_rgba(0,0,0,0.04)]">
        <div className="flex items-start gap-3">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-success-muted">
            <ShieldCheck size={14} strokeWidth={2.25} className="text-success" />
          </div>
          <div>
            <p className="text-sm font-semibold tracking-tight text-foreground">
              Mikrochop guarantee
            </p>
            <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
              Full refund if anything goes wrong with your order.
            </p>
          </div>
        </div>
      </div>
    </aside>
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
      className={cn(
        "flex items-center justify-between",
        muted && "text-muted-foreground",
        emphasized && "text-foreground"
      )}
    >
      <span className={cn(emphasized && "font-semibold")}>{label}</span>
      <span
        className={cn(
          "tabular-nums",
          emphasized && "text-lg font-bold tracking-tight text-foreground"
        )}
      >
        ₦{value.toLocaleString()}
      </span>
    </div>
  )
}
