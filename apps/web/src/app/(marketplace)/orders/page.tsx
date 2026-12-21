"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import {
  ArrowLeft,
  ArrowRight,
  Clock,
  Loader2,
  RotateCcw,
  ShoppingBag,
  Star,
  Utensils,
  type LucideIcon,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { Navbar } from "../components/navbar"
import { Footer } from "../components/marketplace/footer"
import { type OrderStatus, type OrderLite } from "../components/marketplace/_data/orders"
import type { FulfillmentMode } from "../components/marketplace/place-card"
import { useMyOrders } from "@/lib/hooks/use-orders"
import { publicOrderToLite, formatOrderNumber } from "@/lib/api/order-adapter"
import { useAuth } from "../components/marketplace/_auth/auth-context"

const modeMeta: Record<
  FulfillmentMode,
  { icon: LucideIcon; label: string }
> = {
  "dine-in": { icon: Utensils, label: "Dine-in" },
  "takeaway": { icon: ShoppingBag, label: "Takeaway" },
}

const tabs: { id: OrderStatus | "all"; label: string }[] = [
  { id: "all", label: "All" },
  { id: "active", label: "Active" },
  { id: "completed", label: "Completed" },
  { id: "cancelled", label: "Cancelled" },
]

export default function OrdersListPage() {
  const [tab, setTab] = useState<OrderStatus | "all">("all")
  const { isSignedIn, setSignInDialogOpen } = useAuth()
  const { orders: rawOrders, loading, loaded, error } = useMyOrders()

  // Adapt API orders → UI shape once
  const allOrders: OrderLite[] = useMemo(
    () => rawOrders.map(publicOrderToLite),
    [rawOrders],
  )

  const counts = useMemo(
    () => ({
      all: allOrders.length,
      active: allOrders.filter((o) => o.status === "active").length,
      completed: allOrders.filter((o) => o.status === "completed").length,
      cancelled: allOrders.filter((o) => o.status === "cancelled").length,
    }),
    [allOrders]
  )

  const filtered =
    tab === "all" ? allOrders : allOrders.filter((o) => o.status === tab)

  const activeOrders = filtered.filter((o) => o.status === "active")
  const restOrders = filtered.filter((o) => o.status !== "active")
  const showActiveSection = tab === "all" && activeOrders.length > 0

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <div className="pt-14">
        <main className="flex-1">
          <div className="mx-auto max-w-7xl px-4 py-6 lg:px-6 lg:py-8">
            {/* Header — back link + title + tabs all in one tight row on desktop */}
            <div className="mb-4">
              <Link
                href="/"
                className="inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors"
              >
                <ArrowLeft size={12} strokeWidth={2.5} />
                Back to home
              </Link>
            </div>

            <div className="mb-5 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
              <div>
                <h1 className="font-display text-2xl font-bold tracking-tight text-foreground md:text-3xl">
                  My orders
                </h1>
                <p className="mt-1 text-xs text-muted-foreground md:text-sm">
                  All orders from your account · {counts.all} total
                  {counts.active > 0 && (
                    <>
                      {" · "}
                      <span className="font-semibold text-success">
                        {counts.active} active
                      </span>
                    </>
                  )}
                </p>
              </div>

              {/* Tabs — inline with title on desktop */}
              <div className="flex items-center gap-1 overflow-x-auto hide-scrollbar rounded-full bg-secondary p-1 ring-1 ring-inset ring-border/50 w-fit">
                {tabs.map((t) => {
                  const isActive = tab === t.id
                  const count =
                    t.id === "all" ? counts.all : counts[t.id]
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setTab(t.id)}
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-all duration-150",
                        isActive
                          ? "bg-primary text-primary-foreground shadow-[0_2px_5px_-1px_rgba(0,0,0,0.2),inset_0_1px_0_rgba(255,255,255,0.1)]"
                          : "text-foreground/70 hover:text-foreground"
                      )}
                    >
                      {t.label}
                      <span
                        className={cn(
                          "inline-flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-bold tabular-nums",
                          isActive
                            ? "bg-background/15 text-primary-foreground"
                            : "bg-primary/10 text-foreground/60"
                        )}
                      >
                        {count}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Results */}
            {!isSignedIn ? (
              <SignedOutState onSignIn={() => setSignInDialogOpen(true)} />
            ) : !loaded && loading ? (
              <LoadingState />
            ) : error ? (
              <ErrorState message={error} />
            ) : filtered.length === 0 ? (
              <EmptyState />
            ) : showActiveSection ? (
              <div className="space-y-6">
                <section>
                  <SectionLabel
                    label="In progress"
                    count={activeOrders.length}
                    accent="success"
                  />
                  <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                    {activeOrders.map((order) => (
                      <OrderCard key={order.id} order={order} prominent />
                    ))}
                  </div>
                </section>

                {restOrders.length > 0 && (
                  <section>
                    <SectionLabel label="History" count={restOrders.length} />
                    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                      {restOrders.map((order) => (
                        <OrderCard key={order.id} order={order} />
                      ))}
                    </div>
                  </section>
                )}
              </div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {filtered.map((order) => (
                  <OrderCard key={order.id} order={order} />
                ))}
              </div>
            )}
          </div>
        </main>
        <Footer />
      </div>
    </div>
  )
}

// ── Section label ──────────────────────────────────────────────────

function SectionLabel({
  label,
  count,
  accent,
}: {
  label: string
  count: number
  accent?: "success"
}) {
  return (
    <div className="mb-2.5 flex items-center gap-2">
      <h2 className="font-display text-sm font-bold uppercase tracking-wider text-foreground/80">
        {label}
      </h2>
      <span
        className={cn(
          "inline-flex h-4 min-w-4 items-center justify-center rounded-full px-1.5 text-[10px] font-bold tabular-nums",
          accent === "success"
            ? "bg-success-muted text-success ring-1 ring-inset ring-success/20"
            : "bg-secondary text-foreground/60"
        )}
      >
        {count}
      </span>
      <div className="h-px flex-1 bg-border/50" />
    </div>
  )
}

// ── Order card — compact horizontal row ─────────────────────────────

function OrderCard({
  order,
  prominent = false,
}: {
  order: OrderLite
  prominent?: boolean
}) {
  const Mode = modeMeta[order.mode].icon
  const isActive = order.status === "active"
  const isCancelled = order.status === "cancelled"

  const cardHref = `/orders/${order.orderNumber ?? order.id}?mode=${order.mode}`

  return (
    <article
      className={cn(
        "group relative flex h-full flex-col overflow-hidden rounded-2xl bg-card transition-all duration-200",
        "shadow-[0_1px_2px_0_rgba(0,0,0,0.04)]",
        isActive
          ? "ring-1 ring-success/35 hover:ring-success/55"
          : "ring-1 ring-border/50 hover:ring-foreground/15",
        "hover:shadow-[0_8px_20px_-10px_rgba(0,0,0,0.15)]"
      )}
    >
      {/* Simple status banner — active only */}
      {isActive && (
        <div className="flex items-center justify-between gap-2 border-b border-success/15 bg-success-muted/50 px-3.5 py-1.5">
          <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.08em] text-success">
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inset-0 animate-ping rounded-full bg-success opacity-75" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-success" />
            </span>
            {order.statusLabel ?? "In progress"}
          </span>
          {order.eta && (
            <span className="text-[10px] font-bold tabular-nums text-success">
              ETA {order.eta}
            </span>
          )}
        </div>
      )}

      {/* Body — image + info column */}
      <div className="flex items-start gap-3.5 p-3.5">
        <Link
          href={`/places/${order.placeId}`}
          className={cn(
            "relative shrink-0 overflow-hidden rounded-xl bg-muted ring-1 ring-border/40",
            "h-16 w-16"
          )}
        >
          <img
            src={order.placeImage}
            alt={order.placeName}
            className={cn(
              "h-full w-full object-cover transition-transform duration-300 group-hover:scale-105",
              isCancelled && "grayscale"
            )}
            loading="lazy"
          />
        </Link>

        <div className="flex min-w-0 flex-1 flex-col gap-1">
          {/* Title + price */}
          <div className="flex items-baseline justify-between gap-2">
            <Link
              href={`/places/${order.placeId}`}
              className="min-w-0 truncate font-display text-[15.5px] font-bold tracking-tight text-foreground hover:underline underline-offset-2 decoration-foreground/40"
            >
              {order.placeName}
            </Link>
            <p className="shrink-0 whitespace-nowrap font-display text-[15.5px] font-bold tabular-nums text-foreground">
              ₦{order.total.toLocaleString()}
            </p>
          </div>

          {/* Mode chip + order id */}
          <div className="flex items-center gap-1.5">
            <span className="inline-flex items-center gap-1 rounded-md bg-secondary px-1.5 py-0.5 text-[9.5px] font-bold uppercase tracking-[0.06em] text-foreground/75 ring-1 ring-inset ring-border/40">
              <Mode size={9} strokeWidth={2.5} />
              {modeMeta[order.mode].label}
            </span>
            {isCancelled && (
              <span className="inline-flex items-center rounded-md bg-destructive/10 px-1.5 py-0.5 text-[9.5px] font-bold uppercase tracking-[0.06em] text-destructive">
                Cancelled
              </span>
            )}
            <span className="ml-auto whitespace-nowrap text-[10px] font-medium uppercase tracking-[0.06em] text-muted-foreground/55 tabular-nums">
              {formatOrderNumber(order.orderNumber)}
            </span>
          </div>

          {/* Items summary */}
          <p className="mt-0.5 line-clamp-1 text-[12.5px] leading-snug text-muted-foreground">
            {order.itemSummary}
          </p>

          {/* Time + items meta */}
          <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
            <span className="inline-flex items-center gap-1 whitespace-nowrap">
              <Clock size={10} strokeWidth={2.25} />
              {order.placedAt}
            </span>
            <span className="text-border">·</span>
            <span className="whitespace-nowrap tabular-nums">
              {order.itemCount} {order.itemCount === 1 ? "item" : "items"}
            </span>
          </div>

          {/* Action — inline below meta */}
          <div className="mt-0.5 flex items-center gap-2 justify-end">
            {isActive ? (
              <Link
                href={cardHref}
                className="group/cta inline-flex items-center gap-1.5 rounded-full bg-primary px-3.5 py-1.5 text-[11.5px] font-semibold text-primary-foreground shadow-[0_1px_3px_-1px_rgba(0,0,0,0.2),inset_0_1px_0_rgba(255,255,255,0.1)] hover:shadow-[0_3px_8px_-2px_rgba(0,0,0,0.25)] hover:brightness-110 transition-all duration-150 active:scale-[0.97]"
              >
                Track order
                <ArrowRight
                  size={11}
                  strokeWidth={2.5}
                  className="transition-transform duration-150 group-hover/cta:translate-x-0.5"
                />
              </Link>
            ) : order.status === "completed" ? (
              <>
                <Link
                  href={`/orders/${order.orderNumber ?? order.id}`}
                  className="inline-flex items-center gap-1 rounded-full bg-secondary px-3 py-1.5 text-[11px] font-semibold text-foreground/70 ring-1 ring-inset ring-border/40 hover:text-foreground hover:bg-secondary/70 transition-all duration-150"
                >
                  <Star size={10} strokeWidth={2.5} className="fill-amber-400 text-amber-400" />
                  Rate
                </Link>
                <Link
                  href={`/places/${order.placeId}`}
                  className="group/cta inline-flex items-center gap-1.5 rounded-full bg-accent px-3.5 py-1.5 text-[11.5px] font-semibold text-accent-foreground shadow-[0_1px_3px_-1px_rgba(0,0,0,0.2),inset_0_1px_0_rgba(255,255,255,0.15)] hover:shadow-[0_3px_8px_-2px_rgba(0,0,0,0.25)] hover:brightness-110 transition-all duration-150 active:scale-[0.97]"
                >
                  <RotateCcw
                    size={11}
                    strokeWidth={2.5}
                    className="transition-transform duration-300 group-hover/cta:-rotate-90"
                  />
                  Reorder
                </Link>
              </>
            ) : (
              <Link
                href={`/places/${order.placeId}`}
                className="group/cta inline-flex items-center gap-1.5 rounded-full bg-accent px-3.5 py-1.5 text-[11.5px] font-semibold text-accent-foreground shadow-[0_1px_3px_-1px_rgba(0,0,0,0.2),inset_0_1px_0_rgba(255,255,255,0.15)] hover:shadow-[0_3px_8px_-2px_rgba(0,0,0,0.25)] hover:brightness-110 transition-all duration-150 active:scale-[0.97]"
              >
                <RotateCcw
                  size={11}
                  strokeWidth={2.5}
                  className="transition-transform duration-300 group-hover/cta:-rotate-90"
                />
                Reorder
              </Link>
            )}
          </div>
        </div>
      </div>
    </article>
  )
}


function EmptyState() {
  return (
    <div className="rounded-2xl bg-card p-8 text-center ring-1 ring-border/50 md:p-12">
      <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-secondary">
        <ShoppingBag size={22} strokeWidth={1.75} className="text-foreground/60" />
      </div>
      <h3 className="font-display text-lg font-bold tracking-tight text-foreground">
        No orders yet
      </h3>
      <p className="mt-1 max-w-sm mx-auto text-sm text-muted-foreground">
        When you place an order, it'll show up here.
      </p>
      <Link
        href="/"
        className="mt-5 inline-flex items-center gap-1 rounded-full bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground shadow-[0_2px_5px_-1px_rgba(0,0,0,0.2),inset_0_1px_0_rgba(255,255,255,0.1)] hover:shadow-[0_4px_10px_-2px_rgba(0,0,0,0.25)] transition-all"
      >
        Start browsing
        <ArrowRight size={12} strokeWidth={2.5} />
      </Link>
    </div>
  )
}

function LoadingState() {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl bg-card p-12 ring-1 ring-border/50">
      <Loader2 size={20} className="animate-spin text-foreground/55" />
      <p className="mt-3 text-sm font-semibold text-foreground">Loading your orders…</p>
    </div>
  )
}

function ErrorState({ message }: { message: string }) {
  return (
    <div className="rounded-2xl bg-destructive/5 p-8 text-center ring-1 ring-inset ring-destructive/20">
      <p className="text-sm font-semibold text-destructive">Couldn't load orders</p>
      <p className="mt-1 text-xs text-foreground/70">{message}</p>
    </div>
  )
}

function SignedOutState({ onSignIn }: { onSignIn: () => void }) {
  return (
    <div className="rounded-2xl bg-card p-10 text-center ring-1 ring-border/50 md:p-12">
      <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-secondary">
        <ShoppingBag size={22} strokeWidth={1.75} className="text-foreground/60" />
      </div>
      <h3 className="font-display text-lg font-bold tracking-tight text-foreground">
        Sign in to see your orders
      </h3>
      <p className="mt-1 max-w-sm mx-auto text-sm text-muted-foreground">
        Your order history syncs across devices once you sign in.
      </p>
      <button
        type="button"
        onClick={onSignIn}
        className="mt-5 inline-flex items-center gap-1 rounded-full bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground shadow-[0_2px_5px_-1px_rgba(0,0,0,0.2),inset_0_1px_0_rgba(255,255,255,0.1)] hover:shadow-[0_4px_10px_-2px_rgba(0,0,0,0.25)] transition-all"
      >
        Sign in
        <ArrowRight size={12} strokeWidth={2.5} />
      </button>
    </div>
  )
}
