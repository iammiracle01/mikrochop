"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { AlertCircle, ArrowLeft, ArrowRight, Loader2, ShoppingBag, UserCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Navbar } from "../components/navbar"
import { Footer } from "../components/marketplace/footer"
import { useCart } from "../components/marketplace/_cart/cart-context"
import { useAuth } from "../components/marketplace/_auth/auth-context"
import { usePlaces } from "@/lib/hooks/use-marketplace-feed"
import { CheckoutModeSelector } from "./_components/checkout-mode-selector"
import { CheckoutModeForm } from "./_components/checkout-mode-form"
import { CheckoutPayment, type PaymentProvider, type PaymentSelection } from "./_components/checkout-payment"
import { CheckoutSummary } from "./_components/checkout-summary"
import { storeApi, type PlaceOrderPayload, type PublicOrder } from "@/lib/api/tenant-api"
import { useAuthStore as useAuthStoreRaw } from "@/lib/stores/auth-store"
import type { FulfillmentMode } from "../components/marketplace/place-card"

function modeToBackendType(mode: FulfillmentMode): PlaceOrderPayload["type"] {
  switch (mode) {
    case "dine-in":
      return "DINE_IN"
    case "takeaway":
      return "TAKEAWAY"
  }
}

export default function CheckoutPage() {
  const router = useRouter()
  const { items, subtotal, count, fulfillmentMode, clear } = useCart()
  const { isSignedIn, promptSignIn, user } = useAuth()
  const places = usePlaces()
  const placeMap = useMemo(() => new Map(places.map((p) => [p.id, p])), [places])
  const [placingOrder, setPlacingOrder] = useState(false)
  const [redirecting, setRedirecting] = useState(false)
  const [orderError, setOrderError] = useState<string | null>(null)
  const [customerNotes, setCustomerNotes] = useState("")
  const [receiptEmail,  setReceiptEmail]  = useState(() => user?.email ?? "")
  const [paymentProvider, setPaymentProvider] = useState<PaymentProvider>("paystack")
  const [savedMethodId, setSavedMethodId] = useState<string | undefined>()

  // Group items by place
  const groups = useMemo(() => {
    const map = new Map<
      string,
      { placeId: string; placeName: string; image?: string; items: typeof items; subtotal: number }
    >()
    for (const item of items) {
      const placeData = placeMap.get(item.placeId)
      let g = map.get(item.placeId)
      if (!g) {
        g = {
          placeId: item.placeId,
          placeName: item.placeName,
          image: placeData?.image,
          items: [],
          subtotal: 0,
        }
        map.set(item.placeId, g)
      }
      g.items.push(item)
      g.subtotal += item.price * item.qty
    }
    return Array.from(map.values())
  }, [items, placeMap])

  const placeIds = useMemo(() => groups.map((g) => g.placeId), [groups])

  // Detect places that don't support the chosen mode
  const unsupportedPlaces = useMemo(() => {
    return placeIds
      .map((id) => placeMap.get(id))
      .filter((p) => p && !p.fulfillment.includes(fulfillmentMode))
      .map((p) => p!.name)
  }, [placeIds, fulfillmentMode, placeMap])

  const total = subtotal

  const handlePlaceOrder = async () => {
    // Strictly require sign-in — open the dialog and wait for the user to
    // complete auth. If they close without signing in the promise never
    // resolves, so we re-check isSignedIn immediately after and bail out.
    if (!isSignedIn) {
      await promptSignIn()
      // Re-read the store directly — the React state may not have updated yet.
      const nowSignedIn = useAuthStoreRaw.getState().isAuthenticated
      if (!nowSignedIn) return   // user dismissed dialog without signing in
    }

    setOrderError(null)
    setPlacingOrder(true)

    try {
      const backendType = modeToBackendType(fulfillmentMode)

      // Cart can contain items from multiple tenants — issue one order per place.
      // Each group's placeId is treated as the tenant slug for the backend.
      const placed: PublicOrder[] = []
      for (const group of groups) {
        const payload: PlaceOrderPayload = {
          slug:          group.placeId,
          type:          backendType,
          items:         group.items.map((item) => ({
            productId: item.id,
            quantity:  item.qty,
          })),
          customerNotes: customerNotes.trim() || undefined,
          customerEmail: receiptEmail.trim() || undefined,
          guestCount:    undefined,
        }

        const res = await storeApi.placeOrder(payload)
        placed.push(res.order)
      }

      // Kick off online payment for the first order before clearing the cart,
      // so we can show a "redirecting" screen instead of the empty-cart state.
      const first = placed[0]
      const slug = groups[0]?.placeId
      if (first && slug && paymentProvider !== "wallet") {
        try {
          const origin = window.location.origin
          const verifyUrl = `${origin}/checkout/verify?slug=${encodeURIComponent(slug)}&orderId=${encodeURIComponent(first.id)}`
          const init = await storeApi.initOrderPayment(slug, first.id, {
            callbackUrl: verifyUrl,
            provider: paymentProvider,
            ...(savedMethodId ? { authorizationCode: savedMethodId } : {}),
          } as any)
          if (init?.authorizationUrl) {
            // Show redirecting screen, clear cart, then navigate — in that order
            setRedirecting(true)
            clear()
            window.location.href = init.authorizationUrl
            return
          }
        } catch {
          // Online payment unavailable (e.g. not configured) — fall through.
        }
      }

      // Success — clear local cart.
      clear()

      if (placed.length === 1) {
        const o = placed[0]!
        const slug = o.orderNumber || o.id
        router.push(`/orders/${slug}?mode=${fulfillmentMode}`)
      } else {
        router.push(`/orders`)
      }
    } catch (err: any) {
      const message =
        err?.response?.data?.message ??
        err?.message ??
        "Couldn't place your order. Please try again."
      setOrderError(message)
    } finally {
      setPlacingOrder(false)
    }
  }

  // Redirecting to payment gateway — show this BEFORE checking cart length
  // so clearing the cart doesn't flash the empty-cart screen.
  if (redirecting) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background">
        <div className="flex flex-col items-center gap-3 text-center">
          <Loader2 size={32} className="animate-spin text-primary" />
          <h2 className="font-display text-lg font-bold tracking-tight text-foreground">
            Redirecting to payment gateway…
          </h2>
          <p className="text-sm text-muted-foreground">
            You'll be taken to {paymentProvider === "paystack" ? "Paystack" : "Flutterwave"} to complete your payment.
          </p>
        </div>
      </div>
    )
  }

  // Empty cart fallback
  if (items.length === 0) {
    return (
      <div className="flex min-h-screen flex-col">
        <Navbar />
        <div className="pt-14">
          <main className="flex-1">
            <div className="mx-auto max-w-7xl px-4 py-16 lg:px-6">
              <div className="mx-auto max-w-md rounded-2xl bg-card p-8 text-center ring-1 ring-border/50">
                <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-secondary">
                  <ShoppingBag size={22} strokeWidth={1.75} className="text-foreground/60" />
                </div>
                <h2 className="font-display text-lg font-bold tracking-tight">
                  Your cart is empty
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Add items to your cart before checking out.
                </p>
                <Button asChild className="mt-5 bg-primary text-primary-foreground hover:bg-primary/90">
                  <Link href="/">Browse places</Link>
                </Button>
              </div>
            </div>
          </main>
          <Footer />
        </div>
      </div>
    )
  }

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <div className="pt-14">
        <main className="flex-1 pb-32">
          <div className="mx-auto max-w-7xl px-4 py-6 lg:px-6 lg:py-8">
            {/* Header */}
            <div className="mb-5 md:mb-6">
              <Link
                href="/cart"
                className="inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors"
              >
                <ArrowLeft size={12} strokeWidth={2.5} />
                Back to cart
              </Link>
              <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-foreground md:text-3xl">
                Checkout
              </h1>
              <p className="mt-1 text-xs text-muted-foreground md:text-sm">
                {count} {count === 1 ? "item" : "items"} from {groups.length}{" "}
                {groups.length === 1 ? "place" : "places"} · review and confirm your order
              </p>
            </div>

            <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-8">
              {/* Left — forms */}
              <div className="min-w-0 space-y-4">
                {/* Sign-in gate banner — only when not signed in */}
                {!isSignedIn && (
                  <button
                    type="button"
                    onClick={() => promptSignIn()}
                    className="group flex w-full items-center gap-3 rounded-2xl bg-primary p-4 text-left text-primary-foreground ring-1 ring-primary/30 shadow-[0_3px_8px_-2px_rgba(0,0,0,0.25),inset_0_1px_0_rgba(255,255,255,0.1)] transition-all duration-150 hover:shadow-[0_5px_12px_-2px_rgba(0,0,0,0.3)] md:p-5"
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-background/15">
                      <UserCircle size={18} strokeWidth={2.25} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold tracking-tight">
                        Sign in to place this order
                      </p>
                      <p className="mt-0.5 text-[11.5px] text-background/70 leading-relaxed">
                        We'll save your address, payment and order history for next time
                      </p>
                    </div>
                    <div className="flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-background px-3.5 text-[12px] font-semibold text-foreground shadow-[0_2px_5px_-1px_rgba(0,0,0,0.2),inset_0_1px_0_rgba(255,255,255,0.5)] transition-transform duration-150 group-hover:translate-x-0.5">
                      Sign in
                      <ArrowRight size={12} strokeWidth={2.5} />
                    </div>
                  </button>
                )}

                <CheckoutModeSelector
                  unsupportedPlaces={unsupportedPlaces}
                  placeIds={placeIds}
                />
                <CheckoutModeForm
                  groups={groups}
                  customerNotes={customerNotes}
                  onNotesChange={setCustomerNotes}
                  receiptEmail={receiptEmail}
                  onEmailChange={setReceiptEmail}
                />
                <CheckoutPayment
                  provider={paymentProvider}
                  savedMethodId={savedMethodId}
                  onChange={(sel: PaymentSelection) => {
                    setPaymentProvider(sel.provider)
                    setSavedMethodId(sel.savedMethodId)
                  }}
                />
              </div>

              {/* Right — summary (+ inline order error) */}
              <div className="min-w-0 space-y-3">
                {orderError && (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-2xl bg-destructive/8 p-3 ring-1 ring-inset ring-destructive/25"
                  >
                    <AlertCircle
                      size={14}
                      strokeWidth={2.25}
                      className="mt-0.5 shrink-0 text-destructive"
                    />
                    <div className="text-[12.5px] text-destructive leading-snug">
                      <p className="font-semibold">Couldn't place your order</p>
                      <p className="text-destructive/85">{orderError}</p>
                    </div>
                  </div>
                )}
                <CheckoutSummary
                  groups={groups}
                  subtotal={subtotal}
                  total={total}
                  placingOrder={placingOrder}
                  isSignedIn={isSignedIn}
                  onPlaceOrder={handlePlaceOrder}
                />
              </div>
            </div>
          </div>
        </main>
        <Footer />
      </div>
    </div>
  )
}
