"use client"

import { useEffect, useRef, useState } from "react"
import { createPortal } from "react-dom"
import {
  AlertCircle, Check, Clock, Flame, Heart, Leaf,
  Minus, Plus, ShieldCheck, X, Zap, Snowflake,
} from "lucide-react"
import { cn } from "@/lib/utils"
import type { Dish } from "./_data/dishes"
import { useCart } from "./_cart/cart-context"
import { useFavorites } from "@/lib/hooks/use-favorites"
import { useAuth } from "./_auth/auth-context"
import { storeApi } from "@/lib/api/tenant-api"
import { publicProductToDish } from "@/lib/api/store-adapter"

const FALLBACK = "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=800&h=600&fit=crop"

function safeSrc(url: string) {
  if (!url || url.startsWith("blob:") || url.startsWith("data:")) return FALLBACK
  if (!url.startsWith("http://") && !url.startsWith("https://")) return FALLBACK
  return url
}

function inferAllergens(name: string): string[] {
  const n = name.toLowerCase()
  const out: string[] = []
  if (/fish|shrimp|prawn|seafood|crab|lobster/.test(n)) out.push("Seafood")
  if (/peanut|groundnut/.test(n))                       out.push("Peanuts")
  if (/milk|cheese|cream|butter|dairy/.test(n))         out.push("Dairy")
  if (/wheat|bread|pasta|noodle|flour/.test(n))         out.push("Gluten")
  if (/egg/.test(n))                                    out.push("Eggs")
  return out
}

const DIETARY = [
  { key: "vegetarian", label: "Vegetarian",  icon: Leaf,        bg: "bg-emerald-500" },
  { key: "vegan",      label: "Vegan",        icon: Leaf,        bg: "bg-emerald-600" },
  { key: "halal",      label: "Halal",        icon: ShieldCheck, bg: "bg-emerald-600"  },
  { key: "glutenFree", label: "Gluten-free",  icon: ShieldCheck, bg: "bg-sky-500"     },
  { key: "kosher",     label: "Kosher",       icon: ShieldCheck, bg: "bg-violet-500"  },
] as const

interface DishDrawerProps {
  dish: Dish | null
  onClose: () => void
}

export function DishDrawer({ dish, onClose }: DishDrawerProps) {
  const [mounted,         setMounted]         = useState(false)
  const [enriched,        setEnriched]        = useState<Dish | null>(null)
  const [qty,             setQty]             = useState(1)
  const [justAdded,       setJustAdded]       = useState(false)
  const [busyLike,        setBusyLike]        = useState(false)
  const [imgSrc,          setImgSrc]          = useState(FALLBACK)
  const [selectedVariant, setSelectedVariant] = useState<string | null>(null)
  const scrollRef = useRef<HTMLDivElement>(null)

  const { add, items, increment, decrement } = useCart()
  const { isDishSaved, toggleDish }          = useFavorites({ eager: false })
  const { isSignedIn, setSignInDialogOpen }  = useAuth()

  const d       = enriched ?? dish
  const inCart  = items.find((i) => i.id === d?.id)?.qty ?? 0
  const liked   = d ? isDishSaved(d.id) : false
  const isOpen  = !!dish

  useEffect(() => { setMounted(true) }, [])

  useEffect(() => {
    setEnriched(null)
    setQty(1)
    setJustAdded(false)
    setSelectedVariant(null)
    setImgSrc(dish ? safeSrc(dish.image) : FALLBACK)
    if (scrollRef.current) scrollRef.current.scrollTop = 0
  }, [dish?.id])

  useEffect(() => {
    if (!dish?.placeId || !dish?.id) return
    let dead = false
    storeApi.getStoreMenu(dish.placeId)
      .then((menu) => {
        if (dead) return
        const p = menu.products.find((x) => x.id === dish.id)
        if (p) setEnriched(publicProductToDish(p, { name: menu.tenant.name, slug: menu.tenant.slug }))
      })
      .catch(() => {})
    return () => { dead = true }
  }, [dish?.id, dish?.placeId])

  useEffect(() => {
    if (!dish) return
    const prev = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => { document.body.style.overflow = prev }
  }, [dish])

  useEffect(() => {
    if (!dish) return
    const fn = (e: KeyboardEvent) => { if (e.key === "Escape") onClose() }
    window.addEventListener("keydown", fn)
    return () => window.removeEventListener("keydown", fn)
  }, [dish, onClose])

  const activeVariant  = d?.sizes?.find((s) => s.id === selectedVariant) ?? null
  const effectivePrice = activeVariant ? d!.price + activeVariant.priceDelta : d?.price ?? 0
  const allergens      = d ? (d.allergens ?? inferAllergens(d.name)) : []
  const dietaryFlags   = d ? DIETARY.filter((f) => d[f.key as keyof Dish]) : []
  const hasDiscount    = !!d?.discount && !!d?.comparePrice

  const handleAdd = () => {
    if (!d) return
    const name = activeVariant ? `${d.name}§${activeVariant.label}` : d.name
    for (let i = 0; i < qty; i++) {
      add({
        id: activeVariant ? `${d.id}__${activeVariant.id}` : d.id,
        name, price: effectivePrice, image: d.image,
        placeName: d.placeName, placeId: d.placeId,
      })
    }
    setJustAdded(true)
    setTimeout(() => setJustAdded(false), 1800)
  }

  const handleLike = async () => {
    if (!d) return
    if (!isSignedIn) { setSignInDialogOpen(true); return }
    if (busyLike) return
    setBusyLike(true)
    try { await toggleDish(d.id, { name: d.name, image: d.image }) }
    catch {}
    finally { setBusyLike(false) }
  }

  if (!mounted) return null

  return createPortal(
    <>
      {/* Backdrop */}
      <div
        aria-hidden
        onClick={onClose}
        className={cn(
          "fixed inset-0 z-[60] bg-black/70 backdrop-blur-[2px] transition-opacity duration-300",
          isOpen ? "opacity-100" : "opacity-0 pointer-events-none"
        )}
      />

      {/* Sheet */}
      <div
        role="dialog"
        aria-modal
        aria-label={d?.name ?? "Dish details"}
        className={cn(
          "fixed z-[61] flex flex-col bg-background",
          "inset-x-0 bottom-0 rounded-t-3xl",
          "max-h-[92dvh]",
          "lg:inset-auto lg:left-1/2 lg:top-1/2 lg:-translate-x-1/2 lg:-translate-y-1/2",
          "lg:w-[520px] lg:max-h-[85vh] lg:rounded-3xl",
          "shadow-[0_-8px_48px_-4px_rgba(0,0,0,0.28)] lg:shadow-[0_24px_64px_-8px_rgba(0,0,0,0.4)]",
          "transition-[transform,opacity] duration-300 ease-out",
          isOpen
            ? "translate-y-0 opacity-100"
            : "translate-y-full opacity-0 lg:scale-95 lg:translate-y-0"
        )}
      >
        {/* Scrollable content */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto overscroll-contain hide-scrollbar">
          {d && (
            <>
              {/* ── Hero image — no separate handle, controls float over image ── */}
              <div className="relative w-full overflow-hidden bg-muted lg:rounded-t-3xl" style={{ aspectRatio: "16/9" }}>
                <img
                  src={imgSrc}
                  alt={d.name}
                  className="h-full w-full object-cover"
                  onError={() => setImgSrc(FALLBACK)}
                />
                {/* Gradient — heavy at bottom for name overlap, light at top for buttons */}
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-black/30" />

                {/* Drag handle pill — sits over image on mobile */}
                <div className="absolute left-1/2 top-3 -translate-x-1/2 lg:hidden">
                  <div className="h-1 w-10 rounded-full bg-white/40" />
                </div>

                {/* Top-right controls */}
                <div className="absolute right-3 top-4 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleLike}
                    disabled={busyLike}
                    aria-label={liked ? "Remove from saved" : "Save"}
                    className="flex h-9 w-9 items-center justify-center rounded-full bg-black/35 text-white backdrop-blur-md transition hover:bg-black/55 active:scale-90"
                  >
                    <Heart
                      size={15}
                      strokeWidth={2.25}
                      className={cn("transition-all", liked && "fill-rose-400 text-rose-400")}
                    />
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    aria-label="Close"
                    className="flex h-9 w-9 items-center justify-center rounded-full bg-black/35 text-white backdrop-blur-md transition hover:bg-black/55 active:scale-90"
                  >
                    <X size={15} strokeWidth={2.25} />
                  </button>
                </div>

                {/* Status badges — top left */}
                <div className="absolute left-3 top-4 flex flex-wrap gap-1.5">
                  {d.popular && (
                    <span className="flex items-center gap-1 rounded-full bg-black/60 px-2.5 py-1 text-[10px] font-bold text-white shadow-md backdrop-blur-sm">
                      <Flame size={9} className="fill-white" /> Featured
                    </span>
                  )}
                  {d.spicy && (
                    <span className="flex items-center gap-1 rounded-full bg-red-500 px-2.5 py-1 text-[10px] font-bold text-white shadow-md">
                      <Zap size={9} className="fill-white" /> Spicy
                    </span>
                  )}
                  {(d.status === "SEASONAL") && (
                    <span className="flex items-center gap-1 rounded-full bg-sky-500 px-2.5 py-1 text-[10px] font-bold text-white shadow-md">
                      <Snowflake size={9} strokeWidth={2.5} /> Seasonal
                    </span>
                  )}
                </div>

                {/* Name + price overlaid on image bottom */}
                <div className="absolute bottom-0 left-0 right-0 px-4 pb-4 pt-12">
                  <h2 className="font-display text-xl font-bold leading-tight text-white sm:text-2xl">
                    {d.name}
                  </h2>
                  <div className="mt-1.5 flex items-baseline gap-2.5">
                    <span className="text-xl font-bold text-white">
                      ₦{effectivePrice.toLocaleString()}
                    </span>
                    {hasDiscount && (
                      <span className="text-sm text-white/55 line-through">
                        ₦{d.comparePrice!.toLocaleString()}
                      </span>
                    )}
                    {d.discount && (
                      <span className="rounded-full bg-destructive px-2 py-0.5 text-[10px] font-bold text-white">
                        {d.discount}
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-[11px] text-white/50">
                    from <span className="font-semibold text-white/70">{d.placeName}</span>
                  </p>
                </div>
              </div>

              {/* ── Body ── */}
              <div className="space-y-5 px-4 pb-4 pt-5">

                {/* Meta pills row */}
                {(d.calories || d.prepTime) && (
                  <div className="flex flex-wrap gap-2">
                    {d.calories && (
                      <div className="flex items-center gap-1.5 rounded-full bg-secondary px-3 py-1.5 text-[11px] font-medium text-foreground/70">
                        <Flame size={11} strokeWidth={2} className="text-critical/70" />
                        {d.calories} kcal
                      </div>
                    )}
                    {d.prepTime && (
                      <div className="flex items-center gap-1.5 rounded-full bg-secondary px-3 py-1.5 text-[11px] font-medium text-foreground/70">
                        <Clock size={11} strokeWidth={2} />
                        {d.prepTime}
                      </div>
                    )}
                  </div>
                )}

                {/* Description */}
                {(d.longDescription ?? d.description) && (
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {d.longDescription ?? d.description}
                  </p>
                )}

                {/* Variants */}
                {d.sizes && d.sizes.length > 0 && (
                  <div>
                    <p className="mb-2 text-xs font-bold uppercase tracking-widest text-foreground/40">
                      Choose a variant
                    </p>
                    <div className="divide-y divide-border/50 rounded-2xl border border-border/50 overflow-hidden">
                      {d.sizes.map((size) => {
                        const isSelected   = selectedVariant === size.id
                        const variantPrice = d.price + size.priceDelta
                        return (
                          <button
                            key={size.id}
                            type="button"
                            onClick={() => setSelectedVariant(isSelected ? null : size.id)}
                            className={cn(
                              "flex w-full items-center justify-between px-4 py-3 text-left transition-colors",
                              isSelected
                                ? "bg-primary/8 text-foreground"
                                : "bg-card hover:bg-secondary/60"
                            )}
                          >
                            <span className="text-[13px] font-medium text-foreground">{size.label}</span>
                            <div className="flex items-center gap-2.5">
                              <span className={cn(
                                "text-[13px] font-bold tabular-nums",
                                isSelected ? "text-primary" : "text-foreground/70"
                              )}>
                                ₦{variantPrice.toLocaleString()}
                              </span>
                              <span className={cn(
                                "flex h-4 w-4 items-center justify-center rounded-full border-2 transition-all",
                                isSelected
                                  ? "border-primary bg-primary"
                                  : "border-border/60 bg-transparent"
                              )}>
                                {isSelected && <Check size={9} strokeWidth={3} className="text-primary-foreground" />}
                              </span>
                            </div>
                          </button>
                        )
                      })}
                    </div>
                  </div>
                )}

                {/* Ingredients */}
                {d.ingredients && d.ingredients.length > 0 && (
                  <div>
                    <p className="mb-2.5 text-xs font-bold uppercase tracking-widest text-foreground/40">
                      Ingredients
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {d.ingredients.map((ing) => (
                        <span
                          key={ing}
                          className="rounded-full bg-secondary px-3 py-1 text-[11px] font-medium text-foreground/70"
                        >
                          {ing}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Dietary */}
                {dietaryFlags.length > 0 && (
                  <div>
                    <p className="mb-2.5 text-xs font-bold uppercase tracking-widest text-foreground/40">
                      Dietary
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {dietaryFlags.map(({ key, label, icon: Icon, bg }) => (
                        <span
                          key={key}
                          className={cn(
                            "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-semibold text-white",
                            bg
                          )}
                        >
                          <Icon size={11} strokeWidth={2.5} />
                          {label}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Allergens */}
                {allergens.length > 0 && (
                  <div className="flex items-start gap-3 rounded-2xl bg-warning-muted p-3.5">
                    <AlertCircle size={15} strokeWidth={2} className="mt-0.5 shrink-0 text-warning" />
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-wider text-warning-foreground">
                        May contain
                      </p>
                      <p className="mt-1 text-[12px] text-warning-foreground/80">
                        {allergens.join(", ")}
                      </p>
                    </div>
                  </div>
                )}

                {/* Spacer for footer */}
                <div className="h-4" />
              </div>
            </>
          )}
        </div>

        {/* ── Sticky footer ── */}
        {d && (
          <div className="shrink-0 border-t border-border/40 bg-background/98 px-4 py-4 backdrop-blur-sm lg:rounded-b-3xl">
            <div className="flex items-center gap-3">
              {/* Qty stepper */}
              <div className="flex h-11 shrink-0 items-center rounded-full bg-secondary">
                <button
                  type="button"
                  onClick={() => inCart > 0 ? decrement(d.id) : setQty((q) => Math.max(1, q - 1))}
                  disabled={inCart === 0 && qty <= 1}
                  aria-label="Decrease"
                  className="flex h-11 w-11 items-center justify-center rounded-full text-foreground/60 transition hover:text-foreground active:scale-90 disabled:opacity-25"
                >
                  <Minus size={14} strokeWidth={2.5} />
                </button>
                <span className="min-w-8 text-center text-sm font-bold tabular-nums text-foreground">
                  {inCart > 0 ? inCart : qty}
                </span>
                <button
                  type="button"
                  onClick={() => inCart > 0 ? increment(d.id) : setQty((q) => q + 1)}
                  aria-label="Increase"
                  className="flex h-11 w-11 items-center justify-center rounded-full text-foreground/60 transition hover:text-foreground active:scale-90"
                >
                  <Plus size={14} strokeWidth={2.5} />
                </button>
              </div>

              {/* CTA */}
              <button
                type="button"
                onClick={handleAdd}
                className={cn(
                  "flex h-11 flex-1 items-center justify-between rounded-full px-5",
                  "text-sm font-bold transition-all duration-150 active:scale-[0.97]",
                  justAdded
                    ? "bg-emerald-500 text-white shadow-[0_4px_16px_-4px_rgba(16,185,129,0.5)]"
                    : "bg-primary text-primary-foreground shadow-[0_4px_16px_-4px_rgba(0,0,0,0.25)] hover:shadow-[0_6px_20px_-4px_rgba(0,0,0,0.3)]"
                )}
              >
                <span className="flex items-center gap-2">
                  {justAdded ? (
                    <><Check size={14} strokeWidth={2.75} /> Added!</>
                  ) : inCart > 0 ? (
                    <><Plus size={14} strokeWidth={2.75} /> Add more</>
                  ) : (
                    <><Plus size={14} strokeWidth={2.75} /> Add to cart</>
                  )}
                </span>
                <span className="tabular-nums opacity-90">
                  ₦{(effectivePrice * (inCart > 0 ? 1 : qty)).toLocaleString()}
                </span>
              </button>
            </div>
          </div>
        )}
      </div>
    </>,
    document.body
  )
}
