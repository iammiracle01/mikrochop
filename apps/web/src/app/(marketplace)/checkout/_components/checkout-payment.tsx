"use client"

import { Check, CreditCard, Wallet } from "lucide-react"
import { cn } from "@/lib/utils"
import { usePaymentMethods } from "@/lib/hooks/use-payment-methods"
import { useAuth } from "../../components/marketplace/_auth/auth-context"
import type { PaymentMethod } from "@mikrochop/shared"

// Paystack and Flutterwave SVG logos inlined to avoid external image deps
function PaystackLogo({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect width="32" height="32" rx="8" fill="#00C3F7" />
      <path d="M6 12.5h20M6 16h20M6 19.5h20" stroke="white" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  )
}

function FlutterwaveLogo({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect width="32" height="32" rx="8" fill="#F5A623" />
      <path d="M8 16c2-4 5-6 8-6s6 2 8 6c-2 4-5 6-8 6s-6-2-8-6z" stroke="white" strokeWidth="2" fill="none" />
      <circle cx="16" cy="16" r="3" fill="white" />
    </svg>
  )
}

export type PaymentProvider = "paystack" | "flutterwave" | "wallet"

interface ProviderOption {
  id: PaymentProvider
  label: string
  description: string
  logo: React.ComponentType<{ className?: string }>
}

const PROVIDERS: ProviderOption[] = [
  {
    id: "paystack",
    label: "Paystack",
    description: "Card · Bank transfer · USSD",
    logo: PaystackLogo,
  },
  {
    id: "flutterwave",
    label: "Flutterwave",
    description: "Card · Mobile money · Bank",
    logo: FlutterwaveLogo,
  },
  {
    id: "wallet",
    label: "Wallet",
    description: "Pay with your Mikrochop balance",
    logo: ({ className }) => <Wallet size={18} strokeWidth={2} className={cn("text-foreground/75", className)} />,
  },
]

export interface PaymentSelection {
  provider: PaymentProvider
  savedMethodId?: string
}

interface CheckoutPaymentProps {
  provider: PaymentProvider
  savedMethodId?: string
  onChange: (selection: PaymentSelection) => void
}

function savedMethodLabel(m: PaymentMethod): string {
  if (m.type === "CARD" && m.brand && m.last4) {
    const brand = m.brand.charAt(0).toUpperCase() + m.brand.slice(1).toLowerCase()
    return `${brand} ····${m.last4}`
  }
  if (m.type === "WALLET" && m.walletLabel) return m.walletLabel
  if (m.type === "BANK" && m.bankName && m.bankAccountLast4) {
    return `${m.bankName} ····${m.bankAccountLast4}`
  }
  return m.nickname ?? "Saved card"
}

function savedMethodSub(m: PaymentMethod): string {
  if (m.type === "CARD" && m.expMonth && m.expYear) {
    return `Expires ${String(m.expMonth).padStart(2, "0")}/${String(m.expYear).slice(-2)} · ${m.provider}`
  }
  if (m.nickname) return m.provider
  return m.provider
}

function cardBrandLogo(brand: string | null): React.ReactNode {
  // Minimal card brand visual — just a coloured chip with brand initials
  const b = (brand ?? "").toLowerCase()
  const color =
    b === "visa" ? "bg-blue-600" :
    b === "mastercard" ? "bg-red-500" :
    b === "verve" ? "bg-green-600" :
    "bg-foreground/70"
  return (
    <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[9px] font-black uppercase tracking-wide text-white", color)}>
      {b === "visa" ? "VISA" : b === "mastercard" ? "MC" : b === "verve" ? "VV" : <CreditCard size={15} />}
    </span>
  )
}

export function CheckoutPayment({ provider, savedMethodId, onChange }: CheckoutPaymentProps) {
  const { isSignedIn } = useAuth()
  const { methods, loaded } = usePaymentMethods()

  const activeMethods = methods.filter((m) => m.isActive)

  return (
    <section className="rounded-2xl bg-card p-4 ring-1 ring-border/50 shadow-[0_1px_2px_0_rgba(0,0,0,0.04)] md:p-5">
      <header className="mb-3">
        <h2 className="font-display text-base font-bold tracking-tight text-foreground md:text-lg">
          Payment
        </h2>
        <p className="mt-0.5 text-xs text-muted-foreground">
          Choose how you want to pay
        </p>
      </header>

      {/* Saved payment methods — shown only when signed in and have saved cards */}
      {isSignedIn && loaded && activeMethods.length > 0 && (
        <div className="mb-3">
          <p className="mb-2 text-[10.5px] font-semibold uppercase tracking-wider text-muted-foreground">
            Saved methods
          </p>
          <div className="space-y-1.5">
            {activeMethods.map((m) => {
              const isActive = savedMethodId === m.id
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() =>
                    onChange({
                      provider: (m.provider as PaymentProvider) ?? "paystack",
                      savedMethodId: m.id,
                    })
                  }
                  className={cn(
                    "relative flex w-full items-center gap-3 rounded-xl p-3 text-left transition-all duration-150",
                    isActive
                      ? "bg-card ring-2 ring-foreground shadow-[0_2px_5px_-1px_rgba(0,0,0,0.08)]"
                      : "bg-secondary/40 ring-1 ring-inset ring-border/50 hover:bg-secondary/70 hover:ring-foreground/15",
                  )}
                >
                  {isActive && (
                    <span className="absolute -right-1.5 -top-1.5 inline-flex h-5 w-5 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-[0_2px_5px_-1px_rgba(0,0,0,0.25)] ring-2 ring-card">
                      <Check size={11} strokeWidth={3} />
                    </span>
                  )}
                  {m.type === "CARD" ? cardBrandLogo(m.brand ?? null) : (
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-card ring-1 ring-inset ring-border/40">
                      <Wallet size={16} strokeWidth={2} className="text-foreground/70" />
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold leading-tight text-foreground">
                      {savedMethodLabel(m)}
                    </p>
                    <p className="mt-0.5 text-[11px] leading-tight text-muted-foreground capitalize">
                      {savedMethodSub(m)}
                    </p>
                  </div>
                  {m.isDefault && (
                    <span className="shrink-0 rounded-md bg-primary/10 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-primary">
                      Default
                    </span>
                  )}
                </button>
              )
            })}
          </div>

          <div className="my-3 flex items-center gap-2">
            <div className="h-px flex-1 bg-border/60" />
            <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              or pay with
            </span>
            <div className="h-px flex-1 bg-border/60" />
          </div>
        </div>
      )}

      {/* Provider selector */}
      <div className="grid gap-1.5 sm:grid-cols-3">
        {PROVIDERS.map((p) => {
          const Logo = p.logo
          const isActive = !savedMethodId && provider === p.id

          return (
            <button
              key={p.id}
              type="button"
              onClick={() => onChange({ provider: p.id, savedMethodId: undefined })}
              className={cn(
                "relative flex items-start gap-3 rounded-xl p-3 text-left transition-all duration-150",
                isActive
                  ? "bg-card ring-2 ring-foreground shadow-[0_2px_5px_-1px_rgba(0,0,0,0.08)]"
                  : "bg-secondary/40 ring-1 ring-inset ring-border/50 hover:bg-secondary/70 hover:ring-foreground/15",
              )}
            >
              {isActive && (
                <span className="absolute -right-1.5 -top-1.5 inline-flex h-5 w-5 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-[0_2px_5px_-1px_rgba(0,0,0,0.25)] ring-2 ring-card">
                  <Check size={11} strokeWidth={3} />
                </span>
              )}
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-card ring-1 ring-inset ring-border/40 overflow-hidden">
                <Logo className="h-[22px] w-[22px]" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold leading-tight text-foreground">
                  {p.label}
                </p>
                <p className="mt-0.5 text-[11px] leading-tight text-muted-foreground">
                  {p.description}
                </p>
              </div>
            </button>
          )
        })}
      </div>
    </section>
  )
}
