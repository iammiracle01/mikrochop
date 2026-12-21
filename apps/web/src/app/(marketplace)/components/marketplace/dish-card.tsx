"use client"

import { useState } from "react"
import { Heart, Plus, Minus, Flame, Leaf } from "lucide-react"
import { cn } from "@/lib/utils"
import type { Dish } from "./_data/dishes"
import { useCart } from "./_cart/cart-context"
import { useFavorites } from "@/lib/hooks/use-favorites"
import { useAuth } from "./_auth/auth-context"
import { DishDrawer } from "./dish-drawer"

interface DishCardProps {
  dish: Dish
  layout?: "rail" | "grid"
  className?: string
}

const FALLBACK_DISH = "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=400&h=300&fit=crop"

function safeSrc(url: string): string {
  if (!url || url.startsWith("blob:") || url.startsWith("data:")) return FALLBACK_DISH
  if (!url.startsWith("http://") && !url.startsWith("https://")) return FALLBACK_DISH
  return url
}

export function DishCard({ dish, layout = "grid", className }: DishCardProps) {
  const { isDishSaved, toggleDish } = useFavorites({ eager: false })
  const { isSignedIn, setSignInDialogOpen } = useAuth()
  const liked = isDishSaved(dish.id)
  const [busyLike, setBusyLike] = useState(false)
  const [imgSrc, setImgSrc] = useState(() => safeSrc(dish.image))
  const [drawerOpen, setDrawerOpen] = useState(false)
  const { add, items, increment, decrement } = useCart()
  const qty = items.find((i) => i.id === dish.id)?.qty ?? 0
  const inCart = qty > 0

  return (
    <>
      <div
        role="button"
        tabIndex={0}
        onClick={() => setDrawerOpen(true)}
        onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") setDrawerOpen(true) }}
        className={cn(
          "group relative block overflow-hidden rounded-2xl bg-card cursor-pointer",
          "ring-1 ring-border/50",
          "shadow-[0_1px_2px_0_rgba(0,0,0,0.04)]",
          "transition-all duration-300 ease-out",
          "hover:ring-foreground/20 hover:-translate-y-0.5",
          "hover:shadow-[0_12px_28px_-12px_rgba(0,0,0,0.18),0_4px_8px_-4px_rgba(0,0,0,0.08)]",
          layout === "rail" && [
            "shrink-0",
            "w-[170px]",
            "sm:w-[190px]",
            "md:w-[calc((100%-2rem)/3)]",
            "lg:w-[calc((100%-3rem)/4)]",
          ].join(" "),
          className
        )}
      >
        {/* Image */}
        <div className="relative aspect-[4/3] overflow-hidden bg-muted">
          <img
            src={imgSrc}
            alt={dish.name}
            className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
            onError={() => setImgSrc(FALLBACK_DISH)}
            loading="lazy"
          />

          {/* Top-left badges */}
          <div className="absolute left-2.5 top-2.5 flex flex-col items-start gap-1">
            {dish.popular && (
              <span className="inline-flex items-center gap-1 rounded-md bg-foreground/85 px-1.5 py-0.5 text-[9.5px] font-bold uppercase tracking-[0.06em] text-background shadow-[0_1px_2px_rgba(0,0,0,0.2),inset_0_1px_0_rgba(255,255,255,0.1)] backdrop-blur-sm">
                <Flame size={10} className="fill-current" />
                Popular
              </span>
            )}
            {dish.discount && (
              <span className="inline-flex items-center rounded-md bg-attention px-1.5 py-0.5 text-[9.5px] font-bold uppercase tracking-[0.06em] text-attention-foreground shadow-[0_1px_2px_rgba(0,0,0,0.15),inset_0_1px_0_rgba(255,255,255,0.2)]">
                {dish.discount}
              </span>
            )}
          </div>

          {/* Top-right: dietary icons */}
          <div className="absolute right-2.5 top-2.5 flex flex-col items-end gap-1">
            {dish.vegetarian && (
              <span
                className="inline-flex h-5 w-5 items-center justify-center rounded-md bg-success text-success-foreground"
                title="Vegetarian"
              >
                <Leaf size={11} strokeWidth={2.5} />
              </span>
            )}
          </div>

          {/* Heart button */}
          <button
            type="button"
            disabled={busyLike}
            onClick={async (e) => {
              e.stopPropagation()
              if (busyLike) return
              if (!isSignedIn) { setSignInDialogOpen(true); return }
              setBusyLike(true)
              try { await toggleDish(dish.id, { name: dish.name, image: dish.image }) }
              catch { /* hook handles rollback */ }
              finally { setBusyLike(false) }
            }}
            aria-label={liked ? "Remove from favorites" : "Add to favorites"}
            aria-pressed={liked}
            className={cn(
              "absolute bottom-2.5 left-2.5 flex h-7 w-7 items-center justify-center rounded-full",
              "bg-background/95 backdrop-blur-sm",
              "shadow-[0_2px_5px_-1px_rgba(0,0,0,0.15),inset_0_1px_0_rgba(255,255,255,0.4)]",
              "ring-1 ring-foreground/[0.04]",
              "transition-all duration-150 ease-out",
              "hover:bg-background hover:shadow-[0_3px_8px_-1px_rgba(0,0,0,0.18)] active:scale-90",
              "disabled:cursor-not-allowed",
            )}
          >
            <Heart
              size={12}
              strokeWidth={2.25}
              className={cn(
                "transition-colors duration-200",
                liked ? "fill-destructive text-destructive" : "text-foreground/70",
              )}
            />
          </button>
        </div>

        {/* Content */}
        <div className="p-3">
          <p className="mb-0.5 truncate text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
            {dish.placeName}
          </p>
          <h3 className="mb-1 line-clamp-1 text-sm font-semibold tracking-tight text-foreground">
            {dish.name}
          </h3>
          <p className="mb-2.5 line-clamp-2 min-h-9 text-xs text-muted-foreground leading-snug">
            {dish.description}
          </p>
          <div className="flex items-center justify-between">
            <span className="text-base font-bold tracking-tight text-foreground">
              ₦{dish.price.toLocaleString()}
            </span>
            {inCart ? (
              <div
                onClick={(e) => e.stopPropagation()}
                className="flex h-8 items-center rounded-full bg-primary text-primary-foreground shadow-[0_2px_6px_-1px_rgba(0,0,0,0.25),inset_0_1px_0_rgba(255,255,255,0.1)]"
              >
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); decrement(dish.id) }}
                  aria-label={`Decrease ${dish.name}`}
                  className="flex h-8 w-8 items-center justify-center rounded-full transition-transform duration-150 hover:scale-105 active:scale-90"
                >
                  <Minus size={12} strokeWidth={2.75} />
                </button>
                <span className="min-w-5 text-center text-xs font-bold tabular-nums">
                  {qty}
                </span>
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); increment(dish.id) }}
                  aria-label={`Increase ${dish.name}`}
                  className="flex h-8 w-8 items-center justify-center rounded-full transition-transform duration-150 hover:scale-105 active:scale-90"
                >
                  <Plus size={12} strokeWidth={2.75} />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  add({ id: dish.id, name: dish.name, price: dish.price, image: dish.image, placeName: dish.placeName, placeId: dish.placeId })
                }}
                aria-label={`Add ${dish.name} to cart`}
                className={cn(
                  "flex h-8 w-8 items-center justify-center rounded-full",
                  "bg-primary text-primary-foreground",
                  "shadow-[0_2px_6px_-1px_rgba(0,0,0,0.25),inset_0_1px_0_rgba(255,255,255,0.1)]",
                  "transition-all duration-150 ease-out",
                  "hover:shadow-[0_4px_10px_-2px_rgba(0,0,0,0.3),inset_0_1px_0_rgba(255,255,255,0.12)] hover:scale-105 active:scale-95"
                )}
              >
                <Plus size={14} strokeWidth={2.75} />
              </button>
            )}
          </div>
        </div>
      </div>

      <DishDrawer dish={drawerOpen ? dish : null} onClose={() => setDrawerOpen(false)} />
    </>
  )
}
