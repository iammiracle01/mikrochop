"use client"

import { useState } from "react"
import { Leaf, Plus, Minus, Flame, Snowflake, Zap, ShieldCheck, ShoppingCart } from "lucide-react"
import { cn } from "@/lib/utils"
import type { Dish } from "../../../components/marketplace/_data/dishes"
import { useCart } from "../../../components/marketplace/_cart/cart-context"
import { DishDrawer } from "../../../components/marketplace/dish-drawer"

interface MenuItemCardProps {
  dish: Dish
}

const FALLBACK = "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=600&h=450&fit=crop"

function safeSrc(url: string) {
  if (!url || url.startsWith("blob:") || url.startsWith("data:")) return FALLBACK
  if (!url.startsWith("http://") && !url.startsWith("https://")) return FALLBACK
  return url
}

export function MenuItemCard({ dish }: MenuItemCardProps) {
  const { items, increment, decrement } = useCart()
  const qty     = items.find((i) => i.id === dish.id)?.qty ?? 0
  const inCart  = qty > 0
  const [imgSrc, setImgSrc]       = useState(() => safeSrc(dish.image))
  const [drawerOpen, setDrawerOpen] = useState(false)

  const isOutOfStock  = dish.status === "OUT_OF_STOCK"
  const isSeasonal    = dish.status === "SEASONAL"
  const isUnavailable = dish.isAvailable === false && !isOutOfStock
  const unavailable   = isOutOfStock || isUnavailable
  const isFeatured    = !!dish.popular && !unavailable
  const hasDiscount   = !!dish.discount && !!dish.comparePrice && !unavailable

  return (
    <>
      {/* Featured gradient ring wrapper */}
      <div className={cn(
        "rounded-[18px] p-[1.5px]",
        isFeatured ? "bg-gradient-to-br from-primary via-primary/80 to-accent/70" : "bg-transparent p-0"
      )}>
        <article
          onClick={() => !unavailable && setDrawerOpen(true)}
          className={cn(
            "group relative flex flex-col overflow-hidden rounded-2xl bg-card",
            "transition-all duration-300",
            !isFeatured && "ring-1 ring-border/60",
            "shadow-[0_2px_8px_-2px_rgba(0,0,0,0.08)]",
            unavailable ? "cursor-not-allowed" : "cursor-pointer hover:shadow-[0_12px_32px_-8px_rgba(0,0,0,0.18)]"
          )}
        >
          {/* ── Image ── */}
          <div className="relative aspect-[4/3] w-full overflow-hidden bg-muted">
            <img
              src={imgSrc}
              alt={dish.name}
              loading="lazy"
              onError={() => setImgSrc(FALLBACK)}
              className={cn(
                "h-full w-full object-cover transition-transform duration-700 ease-out",
                !unavailable && "group-hover:scale-[1.08]",
                unavailable && "grayscale brightness-90"
              )}
            />

            {/* Gradient scrim */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />

            {/* Discount pill — top left */}
            {hasDiscount && (
              <span className="absolute left-2.5 top-2.5 rounded-full bg-destructive px-2.5 py-1 text-[10px] font-bold tracking-wide text-white shadow-lg">
                {dish.discount}
              </span>
            )}

            {/* Status / dietary icons — top right */}
            <div className="absolute right-2.5 top-2.5 flex flex-col items-end gap-1.5">
              {isFeatured && (
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary shadow-md ring-2 ring-white/30">
                  <Flame size={11} className="fill-white text-white" />
                </span>
              )}
              {isSeasonal && (
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-sky-500 shadow-md ring-2 ring-white/30">
                  <Snowflake size={11} strokeWidth={2.5} className="text-white" />
                </span>
              )}
              {dish.halal && (
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-500 shadow-md ring-2 ring-white/30">
                  <ShieldCheck size={11} strokeWidth={2.5} className="text-white" />
                </span>
              )}
              {dish.vegetarian && (
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-green-500 shadow-md ring-2 ring-white/30">
                  <Leaf size={11} strokeWidth={2.5} className="text-white" />
                </span>
              )}
              {dish.spicy && (
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-red-500 shadow-md ring-2 ring-white/30">
                  <Zap size={11} className="fill-white text-white" />
                </span>
              )}
            </div>

            {/* Unavailable overlay */}
            {unavailable && (
              <div className="absolute inset-0 flex items-center justify-center bg-background/30 backdrop-blur-[1px]">
                <span className="rounded-full bg-background/90 px-4 py-1.5 text-[11px] font-bold text-foreground/60 shadow">
                  {isOutOfStock ? "Sold out" : "Unavailable"}
                </span>
              </div>
            )}
          </div>

          {/* ── Detail box — cart button straddles the image/detail boundary ── */}
          <div className="relative flex flex-1 flex-col gap-0.5 px-3 pb-3 pt-2.5">

            {/* Floating cart button — half on image, half in detail */}
            {!unavailable && (
              <div
                className="absolute -top-4 right-3"
                onClick={(e) => e.stopPropagation()}
              >
                {inCart ? (
                  <div className="flex items-center gap-0.5 rounded-full bg-primary px-1.5 py-1 shadow-[0_4px_12px_-2px_rgba(0,0,0,0.3)] ring-2 ring-card">
                    <button
                      type="button"
                      onClick={() => decrement(dish.id)}
                      aria-label="Decrease"
                      className="flex h-5 w-5 items-center justify-center rounded-full bg-white/20 text-primary-foreground transition hover:bg-white/30 active:scale-90"
                    >
                      <Minus size={9} strokeWidth={3} />
                    </button>
                    <span className="min-w-[1.1rem] text-center text-[11px] font-bold tabular-nums text-primary-foreground">{qty}</span>
                    <button
                      type="button"
                      onClick={() => increment(dish.id)}
                      aria-label="Increase"
                      className="flex h-5 w-5 items-center justify-center rounded-full bg-white/20 text-primary-foreground transition hover:bg-white/30 active:scale-90"
                    >
                      <Plus size={9} strokeWidth={3} />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setDrawerOpen(true)}
                    aria-label={`Add ${dish.name} to cart`}
                    className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-[0_4px_12px_-2px_rgba(0,0,0,0.3)] ring-2 ring-card transition-all hover:brightness-110 active:scale-90"
                  >
                    <ShoppingCart size={14} strokeWidth={2.5} />
                  </button>
                )}
              </div>
            )}

            {/* Price row */}
            <div className="flex items-baseline gap-2">
              <span className={cn(
                "text-[15px] font-bold leading-none tracking-tight",
                unavailable ? "text-foreground/35 line-through" : "text-foreground"
              )}>
                ₦{dish.price.toLocaleString()}
              </span>
              {hasDiscount && (
                <span className="text-[11px] leading-none text-muted-foreground line-through">
                  ₦{dish.comparePrice!.toLocaleString()}
                </span>
              )}
            </div>

            {/* Name */}
            <p className={cn(
              "line-clamp-2 text-[13px] font-semibold leading-snug tracking-tight",
              unavailable ? "text-foreground/40" : "text-foreground"
            )}>
              {dish.name}
            </p>

            {/* Meta row — calories (flame) + prep time (flame) + variants */}
            {(dish.calories || dish.prepTime || (dish.sizes && dish.sizes.length > 0)) && (
              <div className="mt-0.5 flex items-center gap-2.5">
                {dish.calories && (
                  <span className="flex items-center gap-1 text-[10px] font-medium text-muted-foreground">
                    <Flame size={9} strokeWidth={2} className="text-critical/70" />
                    {dish.calories} kcal
                  </span>
                )}
                {dish.prepTime && (
                  <span className="flex items-center gap-1 text-[10px] font-medium text-muted-foreground">
                    <Flame size={9} strokeWidth={2} className="text-muted-foreground/60" />
                    {dish.prepTime}
                  </span>
                )}
                {dish.sizes && dish.sizes.length > 0 && !unavailable && (
                  <span className="text-[10px] font-medium text-muted-foreground">
                    {dish.sizes.length} options
                  </span>
                )}
              </div>
            )}
          </div>
        </article>
      </div>

      {!unavailable && (
        <DishDrawer dish={drawerOpen ? dish : null} onClose={() => setDrawerOpen(false)} />
      )}
    </>
  )
}
