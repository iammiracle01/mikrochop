"use client"

import { useMemo } from "react"
import Link from "next/link"
import { ArrowLeft, ShoppingBag, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Navbar } from "../components/navbar"
import { Footer } from "../components/marketplace/footer"
import { useCart } from "../components/marketplace/_cart/cart-context"
import { usePlaces } from "@/lib/hooks/use-marketplace-feed"
import { CartPlaceGroup, type PlaceGroup } from "./_components/cart-place-group"
import { OrderSummary } from "./_components/order-summary"

export default function CartPage() {
  const { items, subtotal, count, clear } = useCart()
  const places = usePlaces()
  const placeMap = useMemo(
    () => new Map(places.map((p) => [p.id, p])),
    [places],
  )

  const groups: PlaceGroup[] = useMemo(() => {
    const map = new Map<string, PlaceGroup>()
    for (const item of items) {
      const placeData = placeMap.get(item.placeId)
      let group = map.get(item.placeId)
      if (!group) {
        group = {
          placeId: item.placeId,
          placeName: item.placeName,
          items: [],
          subtotal: 0,
          image: placeData?.image,
        }
        map.set(item.placeId, group)
      }
      group.items.push(item)
      group.subtotal += item.price * item.qty
    }
    return Array.from(map.values())
  }, [items, placeMap])

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <div className="pt-14">
        <main className="flex-1">
          <div className="mx-auto max-w-7xl px-4 py-6 lg:px-6 lg:py-8">
            {/* Page header */}
            <div className="mb-5 flex flex-wrap items-end justify-between gap-3 md:mb-6">
              <div className="min-w-0">
                <Link
                  href="/"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors"
                >
                  <ArrowLeft size={12} strokeWidth={2.5} />
                  Continue browsing
                </Link>
                <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-foreground md:text-3xl">
                  Your cart
                  {count > 0 && (
                    <span className="ml-2 text-base font-medium text-muted-foreground">
                      ({count} {count === 1 ? "item" : "items"})
                    </span>
                  )}
                </h1>
                {groups.length > 1 && (
                  <p className="mt-1 text-xs text-muted-foreground md:text-sm">
                    Ordering from {groups.length} places
                  </p>
                )}
              </div>

              {items.length > 0 && (
                <button
                  type="button"
                  onClick={clear}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-destructive"
                >
                  <Trash2 size={12} strokeWidth={2.25} />
                  Clear cart
                </button>
              )}
            </div>

            {items.length === 0 ? (
              <EmptyCart />
            ) : (
              <div className="grid gap-6 lg:grid-cols-[1fr_360px] lg:gap-8">
                {/* Items column */}
                <div className="space-y-4">
                  {groups.map((group) => (
                    <CartPlaceGroup key={group.placeId} group={group} />
                  ))}
                </div>

                {/* Summary column */}
                <OrderSummary subtotal={subtotal} />
              </div>
            )}
          </div>
        </main>
        <Footer />
      </div>
    </div>
  )
}

function EmptyCart() {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border/70 bg-card px-6 py-20 text-center">
      <div className="mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-secondary">
        <ShoppingBag
          size={28}
          strokeWidth={1.5}
          className="text-foreground/60"
        />
      </div>
      <h2 className="font-display text-xl font-bold tracking-tight text-foreground">
        Your cart is empty
      </h2>
      <p className="mt-1.5 max-w-sm text-sm text-muted-foreground leading-relaxed">
        Looks like you haven't added anything yet. Browse places near you and
        tap <span className="font-semibold text-foreground">+</span> on any
        dish to start ordering.
      </p>
      <Button asChild size="lg" className="mt-6 font-semibold bg-primary text-primary-foreground hover:bg-primary/90">
        <Link href="/">Browse places</Link>
      </Button>
    </div>
  )
}
