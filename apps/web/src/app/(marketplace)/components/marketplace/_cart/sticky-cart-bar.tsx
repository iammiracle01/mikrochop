"use client"

import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { ArrowRight, ShoppingBag, Trash2 } from "lucide-react"
import { cn } from "@/lib/utils"
import { useCart } from "./cart-context"

const MAX_THUMBNAILS = 3

const HIDDEN_PATH_PREFIXES = [
  "/cart",
  "/checkout",
  "/orders",
  "/profile",
] as const

export function StickyCartBar() {
  const { count, subtotal, items, clear } = useCart()
  const pathname = usePathname()
  const [mounted, setMounted]           = useState(false)
  const [clearing, setClearing]         = useState(false)

  useEffect(() => { setMounted(true) }, [])

  const isHiddenRoute = HIDDEN_PATH_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(prefix + "/")
  )

  const thumbnails = useMemo(() => {
    const seen = new Set<string>()
    const out: string[] = []
    for (const item of items) {
      if (out.length >= MAX_THUMBNAILS) break
      if (!seen.has(item.image)) {
        seen.add(item.image)
        out.push(item.image)
      }
    }
    return out
  }, [items])

  const placeCount        = useMemo(() => new Set(items.map((i) => i.placeId)).size, [items])
  const distinctItemCount = new Set(items.map((i) => i.id)).size
  const overflowCount     = Math.max(0, distinctItemCount - thumbnails.length)

  if (!mounted || count === 0 || isHiddenRoute) return null

  const handleClear = () => {
    setClearing(true)
    setTimeout(() => { clear(); setClearing(false) }, 160)
  }

  const fromLabel =
    placeCount === 1
      ? items[0]?.placeName ?? ""
      : `${placeCount} places`

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 px-3 pb-4 sm:px-4 sm:pb-5">
      <div className="mx-auto max-w-xl">
        <div
          className={cn(
            "pointer-events-auto",
            "flex items-center gap-2 rounded-2xl p-2",
            "bg-foreground text-background",
            "shadow-[0_8px_32px_-8px_rgba(0,0,0,0.45),0_2px_8px_-2px_rgba(0,0,0,0.25)]",
            "animate-in fade-in slide-in-from-bottom-4 duration-300"
          )}
        >
          {/* Thumbnail stack */}
          <div className="flex shrink-0 -space-x-2">
            {thumbnails.map((src, i) => (
              <div
                key={`${src}-${i}`}
                className="relative h-8 w-8 overflow-hidden rounded-full ring-2 ring-foreground"
                style={{ zIndex: thumbnails.length - i }}
              >
                <img src={src} alt="" className="h-full w-full object-cover" loading="lazy" />
              </div>
            ))}
            {overflowCount > 0 && (
              <div
                className="relative flex h-8 w-8 items-center justify-center rounded-full bg-background/20 ring-2 ring-foreground text-background"
                style={{ zIndex: 0 }}
              >
                <span className="text-[10px] font-bold tabular-nums">+{overflowCount}</span>
              </div>
            )}
          </div>

          {/* Info */}
          <div className="min-w-0 flex-1 pl-0.5">
            <p className="truncate text-[11px] font-medium leading-none text-background/55">
              {count} {count === 1 ? "item" : "items"} · {fromLabel}
            </p>
            <p className="mt-1 text-sm font-bold tabular-nums leading-none text-background">
              ₦{subtotal.toLocaleString()}
            </p>
          </div>

          {/* Clear cart */}
          <button
            type="button"
            onClick={handleClear}
            disabled={clearing}
            aria-label="Clear cart"
            className={cn(
              "flex h-9 w-9 shrink-0 items-center justify-center rounded-full",
              "bg-background/10 text-background/70 transition-all",
              "hover:bg-background/20 hover:text-background active:scale-90",
              clearing && "opacity-50"
            )}
          >
            <Trash2 size={14} strokeWidth={2.25} />
          </button>

          {/* View cart CTA */}
          <Link
            href="/cart"
            aria-label={`View cart · ${count} items · ₦${subtotal.toLocaleString()}`}
            className={cn(
              "flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2.5",
              "bg-primary text-primary-foreground",
              "text-[13px] font-semibold",
              "shadow-[0_2px_8px_-2px_rgba(0,0,0,0.3)]",
              "transition-all hover:brightness-110 active:scale-[0.97]"
            )}
          >
            <ShoppingBag size={13} strokeWidth={2.5} />
            View cart
            <ArrowRight size={12} strokeWidth={2.5} className="opacity-70" />
          </Link>
        </div>
      </div>
    </div>
  )
}
