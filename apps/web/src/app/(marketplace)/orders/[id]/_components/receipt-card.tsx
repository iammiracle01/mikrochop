"use client"

import Link from "next/link"
import { CheckCircle2, Mail, Receipt } from "lucide-react"
import type { PublicOrder } from "@/lib/api/tenant-api"
import { useAuth } from "../../../components/marketplace/_auth/auth-context"

interface ReceiptCardProps {
  order: PublicOrder
}

function fmt(amount: number, currency: string) {
  try {
    return new Intl.NumberFormat("en-NG", { style: "currency", currency }).format(amount)
  } catch {
    return `${currency} ${Number(amount).toLocaleString()}`
  }
}

export function ReceiptCard({ order }: ReceiptCardProps) {
  const { user } = useAuth()
  const receipt = order.receipt
  if (!receipt) return null

  const hasEmail = Boolean(user?.email)

  const currency = receipt.currency ?? "NGN"
  const paidAt   = receipt.paidAt
    ? new Date(receipt.paidAt).toLocaleString("en-NG", { dateStyle: "medium", timeStyle: "short" })
    : null

  return (
    <section className="overflow-hidden rounded-2xl bg-card ring-1 ring-border/50 shadow-[0_1px_2px_0_rgba(0,0,0,0.04)]">
      {/* Header */}
      <header className="flex items-center justify-between gap-3 border-b border-border/60 p-4 md:p-5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-green-50 text-green-600 dark:bg-green-950/40 dark:text-green-400">
            <Receipt size={16} strokeWidth={2} />
          </div>
          <div>
            <p className="text-sm font-bold tracking-tight text-foreground">Receipt</p>
            <p className="text-[11px] text-muted-foreground">{receipt.receiptNumber}</p>
          </div>
        </div>
        <div className="flex items-center gap-1.5 rounded-full bg-green-50 px-2.5 py-1 text-xs font-bold text-green-700 dark:bg-green-950/40 dark:text-green-400">
          <CheckCircle2 size={12} strokeWidth={2.5} />
          Paid
        </div>
      </header>

      {/* Items */}
      {receipt.items && receipt.items.length > 0 && (
        <ul className="divide-y divide-border/60">
          {receipt.items.map((item) => (
            <li key={item.id} className="flex items-baseline justify-between gap-3 px-4 py-3 md:px-5">
              <div className="min-w-0">
                <span className="text-sm text-foreground">{item.description}</span>
                {item.quantity > 1 && (
                  <span className="ml-1.5 text-xs text-muted-foreground">×{item.quantity}</span>
                )}
              </div>
              <span className="shrink-0 text-sm font-semibold tabular-nums text-foreground">
                {fmt(item.total, currency)}
              </span>
            </li>
          ))}
        </ul>
      )}

      {/* Totals */}
      <div className="space-y-1.5 border-t border-border/60 bg-secondary/30 p-4 text-sm md:px-5">
        {Number(receipt.tax) > 0 && (
          <>
            <div className="flex items-center justify-between text-muted-foreground">
              <span>Subtotal</span>
              <span className="tabular-nums">{fmt(receipt.subtotal, currency)}</span>
            </div>
            <div className="flex items-center justify-between text-muted-foreground">
              <span>Tax (VAT)</span>
              <span className="tabular-nums">{fmt(receipt.tax, currency)}</span>
            </div>
          </>
        )}
        <div className="my-1.5 h-px bg-border/60" />
        <div className="flex items-center justify-between">
          <span className="font-semibold text-foreground">Total paid</span>
          <span className="text-base font-bold tabular-nums text-foreground">
            {fmt(receipt.total, currency)}
          </span>
        </div>
        {paidAt && (
          <p className="pt-0.5 text-[11px] text-muted-foreground">
            Payment confirmed {paidAt}
          </p>
        )}
      </div>

      {/* Prompt phone-only users to add an email */}
      {!hasEmail && (
        <div className="flex items-center gap-3 border-t border-border/60 px-4 py-3 md:px-5">
          <Mail size={14} strokeWidth={2} className="shrink-0 text-muted-foreground" />
          <p className="min-w-0 flex-1 text-[12px] text-muted-foreground">
            Add an email to receive receipts in your inbox.{" "}
            <Link href="/profile" className="font-semibold text-foreground underline-offset-2 hover:underline">
              Update profile →
            </Link>
          </p>
        </div>
      )}
    </section>
  )
}
