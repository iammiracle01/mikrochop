"use client"

import { useState } from "react"
import Link from "next/link"
import { ArrowRight, Lock, Tag, ShieldCheck } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

interface OrderSummaryProps {
  subtotal: number
}

export function OrderSummary({
  subtotal,
}: OrderSummaryProps) {
  const [promo, setPromo] = useState("")
  const [promoApplied, setPromoApplied] = useState<number | null>(null)

  const discount = promoApplied ?? 0
  const total = subtotal - discount

  const applyPromo = () => {
    // Demo logic — only "WELCOME20" is accepted
    if (promo.toUpperCase() === "WELCOME20") {
      setPromoApplied(Math.round(subtotal * 0.2))
    } else if (promo.length > 0) {
      setPromoApplied(0) // invalid
    }
  }

  return (
    <aside className="space-y-4 lg:sticky lg:top-20 lg:self-start">
      <div className="rounded-2xl border border-border/60 bg-card">
        <header className="border-b border-border/60 px-5 py-4">
          <h2 className="font-display text-lg font-bold tracking-tight text-foreground">
            Order summary
          </h2>
        </header>

        {/* Promo code */}
        <div className="border-b border-border/60 p-5">
          <label className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            <Tag size={11} strokeWidth={2.25} />
            Promo code
          </label>
          <div className="flex h-10 items-center gap-1 rounded-xl border border-border bg-background px-1 pl-3 focus-within:border-foreground/40">
            <input
              type="text"
              value={promo}
              onChange={(e) => setPromo(e.target.value)}
              placeholder="Try WELCOME20"
              className="flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
            />
            <button
              type="button"
              onClick={applyPromo}
              disabled={!promo.trim()}
              className={cn(
                "rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors",
                "bg-primary text-primary-foreground hover:bg-primary/90",
                "disabled:bg-secondary disabled:text-muted-foreground"
              )}
            >
              Apply
            </button>
          </div>
          {promoApplied !== null && promoApplied > 0 && (
            <p className="mt-2 inline-flex items-center gap-1 rounded-md bg-success-muted px-2 py-0.5 text-[11px] font-semibold text-success">
              <ShieldCheck size={11} strokeWidth={2.5} />
              Saved ₦{promoApplied.toLocaleString()}
            </p>
          )}
          {promoApplied === 0 && (
            <p className="mt-2 text-[11px] font-medium text-destructive">
              That code isn't valid.
            </p>
          )}
        </div>

        {/* Breakdown */}
        <div className="space-y-2 p-5 text-sm">
          <Row label="Subtotal" value={subtotal} muted />
          {discount > 0 && (
            <Row label="Promo discount" value={-discount} positive />
          )}
          <div className="my-3 h-px bg-border/60" />
          <Row label="Total" value={total} emphasized />
        </div>

        {/* CTA */}
        <div className="border-t border-border/60 bg-secondary/30 p-5">
          <Button asChild size="lg" className="w-full gap-2 font-semibold bg-primary text-primary-foreground hover:bg-primary/90 shadow-[0_2px_5px_-1px_rgba(0,0,0,0.2),inset_0_1px_0_rgba(255,255,255,0.1)]">
            <Link href="/checkout">
              <Lock size={14} strokeWidth={2.5} />
              Proceed to checkout
              <ArrowRight size={14} strokeWidth={2.5} className="ml-auto" />
            </Link>
          </Button>
          <p className="mt-2.5 text-center text-[11px] text-muted-foreground">
            Secure checkout · Pay with cash, card or transfer
          </p>
        </div>
      </div>

      {/* Trust strip */}
      <div className="rounded-2xl border border-border/60 bg-card p-4">
        <div className="flex items-start gap-3">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-success-muted">
            <ShieldCheck
              size={14}
              strokeWidth={2.25}
              className="text-success"
            />
          </div>
          <div>
            <p className="text-sm font-semibold tracking-tight text-foreground">
              100% order guarantee
            </p>
            <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
              Full refund if your order isn't as expected.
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
  positive,
}: {
  label: string
  value: number
  muted?: boolean
  emphasized?: boolean
  positive?: boolean
}) {
  return (
    <div
      className={cn(
        "flex items-center justify-between",
        muted && "text-muted-foreground",
        emphasized && "text-foreground",
        positive && "text-success"
      )}
    >
      <span className={cn(emphasized && "font-semibold")}>{label}</span>
      <span
        className={cn(
          "tabular-nums",
          emphasized && "text-lg font-bold tracking-tight text-foreground"
        )}
      >
        {value < 0 ? "-" : ""}₦{Math.abs(value).toLocaleString()}
      </span>
    </div>
  )
}
