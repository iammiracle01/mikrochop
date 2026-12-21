"use client"

import { Suspense, use, useMemo, useState } from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import {
  ArrowLeft,
  Check,
  HelpCircle,
  Loader2,
  ShoppingBag,
  Star,
  Utensils,
  type LucideIcon,
} from "lucide-react"
import { Navbar } from "../../components/navbar"
import { Footer } from "../../components/marketplace/footer"
import type { Place, FulfillmentMode } from "../../components/marketplace/place-card"
import { OrderHero } from "./_components/order-hero"
import { OrderTimeline } from "./_components/order-timeline"
import { OrderItems } from "./_components/order-items"
import { OrderActions } from "./_components/order-actions"
import { ReceivingLocation } from "./_components/receiving-location"
import { ReviewDialog } from "./_components/review-dialog"
import { ReceiptCard }  from "./_components/receipt-card"
import { useOrder } from "@/lib/hooks/use-orders"
import { formatOrderNumber } from "@/lib/api/order-adapter"
import { useAuth } from "../../components/marketplace/_auth/auth-context"
import { useAuthHasHydrated } from "@/lib/stores/auth-store"

const modeMeta: Record<FulfillmentMode, { label: string; icon: LucideIcon }> = {
  "dine-in": { label: "Dine-in",  icon: Utensils    },
  "takeaway": { label: "Takeaway", icon: ShoppingBag },
}

const PLACEHOLDER_IMAGE =
  "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=600&h=450&fit=crop"

function backendTypeToMode(type: string): FulfillmentMode {
  if (type === "DINE_IN") return "dine-in"
  return "takeaway"
}

function OrderDetailPageInner({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = use(params)
  const searchParams = useSearchParams()
  const { isSignedIn, setSignInDialogOpen } = useAuth()

  const hasHydrated = useAuthHasHydrated()
  const { order, loading, loaded, error } = useOrder(id)

  // Derive fulfillment mode from order type, fall back to URL param
  const mode: FulfillmentMode = useMemo(() => {
    if (order) return backendTypeToMode(order.type)
    const modeParam = searchParams.get("mode")
    return modeParam === "dine-in" || modeParam === "takeaway" ? modeParam : "takeaway"
  }, [order, searchParams])

  // Synthesize a Place-shaped object for subcomponents
  const place: Place = useMemo(() => {
    const tenant = order?.tenant
    return {
      id: tenant?.slug ?? tenant?.id ?? order?.tenantId ?? "unknown",
      name: tenant?.name ?? "Vendor",
      image: tenant?.coverImage ?? tenant?.logo ?? PLACEHOLDER_IMAGE,
      logo: tenant?.logo ?? null,
      type: "Restaurant",
      rating: 0,
      reviewCount: 0,
      prepTime: null,
      deliveryFee: "—",
      cuisine: [],
      fulfillment: ["dine-in", "takeaway"],
      href: tenant?.slug ? `/places/${tenant.slug}` : undefined,
    }
  }, [order])

  const [reviewOpen, setReviewOpen] = useState(false)

  const ModeIcon = modeMeta[mode].icon
  const modeLabel = modeMeta[mode].label
  const orderNumber = formatOrderNumber(order?.orderNumber) ?? id
  const isCompleted = order?.status === "COMPLETED"

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <div className="pt-14">
        <main className="flex-1">
          <div className="mx-auto max-w-7xl px-4 py-6 lg:px-6 lg:py-8">
            {/* Breadcrumb */}
            <Link
              href="/orders"
              className="mb-3 inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors"
            >
              <ArrowLeft size={12} strokeWidth={2.5} />
              All orders
            </Link>

            {/* Gate everything on hydration first — auth state isn't
                reliable until Zustand has rehydrated from localStorage */}
            {!hasHydrated || (!loaded && loading) ? (
              <CenteredCard loading title="Loading order…" />
            ) : !isSignedIn || error === "auth" ? (
              <CenteredCard
                title="Sign in to view this order"
                body="Order details are private to the account that placed them."
                cta="Sign in"
                onClick={() => setSignInDialogOpen(true)}
              />
            ) : error || !order ? (
              <CenteredCard
                title="Order not found"
                body="We couldn't find this order on your account."
                cta="Back to orders"
                href="/orders"
              />
            ) : (
              <>
                {/* Success header */}
                <div className="mb-4 flex flex-wrap items-center gap-3 md:mb-5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-success text-success-foreground shadow-[0_2px_5px_-1px_rgba(0,0,0,0.15),inset_0_1px_0_rgba(255,255,255,0.18)]">
                    <Check size={18} strokeWidth={2.75} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h1 className="font-display text-xl font-bold tracking-tight text-foreground md:text-2xl">
                        Order placed
                      </h1>
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-foreground/10 px-3 py-1 text-[12px] font-bold uppercase tracking-[0.06em] text-foreground shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] ring-1 ring-inset ring-border/50">
                        <ModeIcon size={13} strokeWidth={2.5} />
                        {modeLabel}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      Order{" "}
                      <span className="font-semibold tabular-nums text-foreground">
                        {orderNumber}
                      </span>
                    </p>
                  </div>
                  <Link
                    href="/help"
                    className="hidden sm:inline-flex shrink-0 items-center gap-1 rounded-full bg-secondary px-3 py-1.5 text-xs font-semibold text-foreground ring-1 ring-inset ring-border/40 hover:bg-secondary/70 transition-colors"
                  >
                    <HelpCircle size={11} strokeWidth={2.5} />
                    Need help?
                  </Link>
                </div>

                {/* Status timeline */}
                <OrderTimeline mode={mode} orderStatus={order.status} />

                {/* Review prompt — shown only when order is completed */}
                {isCompleted && (
                  <button
                    type="button"
                    onClick={() => setReviewOpen(true)}
                    className="mt-4 flex w-full items-center gap-3 rounded-2xl bg-secondary ring-1 ring-border px-4 py-3.5 text-left transition-colors hover:bg-muted"
                  >
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10">
                      <Star size={16} strokeWidth={2} className="fill-primary text-primary" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-foreground">
                        How was your experience?
                      </p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        Tap to rate {place.name} and leave a review
                      </p>
                    </div>
                    <Star size={14} strokeWidth={2} className="shrink-0 text-primary" />
                  </button>
                )}

                {/* Two-column layout */}
                <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_380px] lg:gap-6">
                  <div className="space-y-4">
                    <OrderHero
                      mode={mode}
                      place={place}
                      createdAt={order.createdAt}
                      estimatedReady={order.estimatedReady}
                      orderStatus={order.status}
                    />
                    <OrderActions mode={mode} place={place} />
                  </div>

                  <aside className="space-y-4 lg:sticky lg:top-20 lg:self-start">
                    <ReceivingLocation mode={mode} place={place} />
                    <OrderItems mode={mode} place={place} order={order} />
                    <ReceiptCard order={order} />
                  </aside>
                </div>
              </>
            )}
          </div>
        </main>
        <Footer />
      </div>

      {/* Review dialog — mounted at root so it overlays everything */}
      {order && (
        <ReviewDialog
          open={reviewOpen}
          onClose={() => setReviewOpen(false)}
          tenantId={order.tenantId ?? order.tenant?.id ?? ""}
          orderId={order.id}
          placeName={place.name}
        />
      )}
    </div>
  )
}

export default function OrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  return (
    <Suspense>
      <OrderDetailPageInner params={params} />
    </Suspense>
  )
}

// ── Shared state card ─────────────────────────────────────────────

function CenteredCard({
  title,
  body,
  cta,
  href,
  onClick,
  loading,
}: {
  title: string
  body?: string
  cta?: string
  href?: string
  onClick?: () => void
  loading?: boolean
}) {
  return (
    <div className="rounded-2xl bg-card p-10 text-center ring-1 ring-border/50 md:p-14">
      {loading && (
        <Loader2 size={24} className="mx-auto mb-3 animate-spin text-foreground/55" />
      )}
      <h3 className="font-display text-lg font-bold tracking-tight text-foreground">
        {title}
      </h3>
      {body && (
        <p className="mx-auto mt-2 max-w-sm text-sm text-muted-foreground">{body}</p>
      )}
      {cta &&
        (href ? (
          <Link
            href={href}
            className="mt-5 inline-flex items-center gap-1 rounded-full bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground shadow-[0_2px_5px_-1px_rgba(0,0,0,0.2),inset_0_1px_0_rgba(255,255,255,0.1)] hover:brightness-110 transition-all"
          >
            {cta}
          </Link>
        ) : (
          <button
            type="button"
            onClick={onClick}
            className="mt-5 inline-flex items-center gap-1 rounded-full bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground shadow-[0_2px_5px_-1px_rgba(0,0,0,0.2),inset_0_1px_0_rgba(255,255,255,0.1)] hover:brightness-110 transition-all"
          >
            {cta}
          </button>
        ))}
    </div>
  )
}
