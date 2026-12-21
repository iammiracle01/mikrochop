"use client"

import { Mail, MessageSquare } from "lucide-react"
import { useCart } from "../../components/marketplace/_cart/cart-context"

interface GroupLite {
  placeId: string
  placeName: string
}

interface CheckoutModeFormProps {
  groups:          GroupLite[]
  customerNotes:   string
  onNotesChange:   (v: string) => void
  receiptEmail:    string
  onEmailChange:   (v: string) => void
}

export function CheckoutModeForm({
  groups,
  customerNotes,
  onNotesChange,
  receiptEmail,
  onEmailChange,
}: CheckoutModeFormProps) {
  const { fulfillmentMode } = useCart()

  const placeholder = fulfillmentMode === "dine-in"
    ? "Window seat, high chair for a child, allergy notes…"
    : "Pack utensils, no straws, extra napkins…"

  return (
    <section className="space-y-4">
      {groups.length > 1 && (
        <div className="rounded-xl bg-info-muted px-3 py-2.5 ring-1 ring-inset ring-info/20 text-xs leading-relaxed text-foreground/80">
          <p className="font-semibold text-foreground">
            {fulfillmentMode === "dine-in"
              ? "Visiting multiple places?"
              : `Pickup from ${groups.length} places`}
          </p>
          <ul className="mt-1 space-y-0.5">
            {groups.map((g) => (
              <li key={g.placeId} className="text-[11px]">· {g.placeName}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Receipt email */}
      <div className="rounded-2xl bg-card p-4 ring-1 ring-border/50 shadow-[0_1px_2px_0_rgba(0,0,0,0.04)] md:p-5">
        <header className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <Mail size={13} strokeWidth={2.25} className="text-foreground/70" />
            <h3 className="text-xs font-semibold uppercase tracking-wider text-foreground">
              Receipt email
            </h3>
          </div>
          <span className="text-[10.5px] text-muted-foreground">Optional</span>
        </header>
        <input
          type="email"
          value={receiptEmail}
          onChange={(e) => onEmailChange(e.target.value)}
          placeholder="you@example.com"
          className="w-full rounded-xl bg-secondary px-3 py-2 text-sm text-foreground ring-1 ring-inset ring-border/70 placeholder:text-muted-foreground outline-none focus:bg-background focus:ring-foreground/30 transition-all"
        />
        <p className="mt-2 text-[11px] text-muted-foreground">
          We'll send your receipt here after payment is confirmed.
        </p>
      </div>

      {/* Special requests */}
      <div className="rounded-2xl bg-card p-4 ring-1 ring-border/50 shadow-[0_1px_2px_0_rgba(0,0,0,0.04)] md:p-5">
        <header className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <MessageSquare size={13} strokeWidth={2.25} className="text-foreground/70" />
            <h3 className="text-xs font-semibold uppercase tracking-wider text-foreground">
              Special requests
            </h3>
          </div>
          <span className="text-[10.5px] text-muted-foreground">Optional</span>
        </header>
        <textarea
          value={customerNotes}
          onChange={(e) => onNotesChange(e.target.value.slice(0, 200))}
          placeholder={placeholder}
          rows={3}
          className="w-full resize-none rounded-xl bg-secondary px-3 py-2 text-sm text-foreground ring-1 ring-inset ring-border/70 placeholder:text-muted-foreground outline-none focus:bg-background focus:ring-foreground/30 transition-all"
        />
      </div>
    </section>
  )
}
