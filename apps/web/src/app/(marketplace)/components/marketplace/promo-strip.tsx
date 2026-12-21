"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import {
  Clock,
  Sparkles,
  Tag,
  X,
  ArrowRight,
  type LucideIcon,
} from "lucide-react"
import { cn } from "@/lib/utils"

type Slide = {
  id: string
  icon: LucideIcon
  iconColor: string
  title: string
  subtitle: string
  cta: string
  href: string
  /** ms from now until the offer expires */
  expiresInMs?: number
}

const SLIDES: Slide[] = [
  {
    id: "lunch",
    icon: Clock,
    iconColor: "text-attention",
    title: "Lunch deals are live",
    subtitle: "Save up to 30% from top spots",
    cta: "Browse",
    href: "/deals?type=lunch",
    expiresInMs: 2.5 * 60 * 60 * 1000,
  },
  {
    id: "order-ahead",
    icon: Clock,
    iconColor: "text-success",
    title: "Order ahead, skip the wait",
    subtitle: "Schedule pickup at a time that suits you",
    cta: "Order",
    href: "/places",
  },
  {
    id: "first-order",
    icon: Sparkles,
    iconColor: "text-info",
    title: "20% off your first order",
    subtitle: "Code WELCOME20 at checkout",
    cta: "Claim",
    href: "/cart",
  },
  {
    id: "happy-hour",
    icon: Tag,
    iconColor: "text-accent-foreground",
    title: "Happy hour at bars near you",
    subtitle: "Cocktails BOGO until 7pm",
    cta: "Find",
    href: "/places?type=Bar",
    expiresInMs: 4 * 60 * 60 * 1000,
  },
]

const AUTO_ROTATE_MS = 6000

function formatRemaining(ms: number): string {
  if (ms <= 0) return "expired"
  const totalSec = Math.floor(ms / 1000)
  const h = Math.floor(totalSec / 3600)
  const m = Math.floor((totalSec % 3600) / 60)
  if (h > 0) return `${h}h ${m}m`
  const s = totalSec % 60
  if (m > 0) return `${m}m ${s.toString().padStart(2, "0")}s`
  return `${s}s`
}

export function PromoStrip() {
  const [index, setIndex] = useState(0)
  const [mounted, setMounted] = useState(false)
  const [dismissed, setDismissed] = useState(false)
  const [paused, setPaused] = useState(false)
  const [endsAt, setEndsAt] = useState<(number | null)[]>([])
  const [now, setNow] = useState(0)

  useEffect(() => {
    setMounted(true)
    const t = Date.now()
    setNow(t)
    setEndsAt(SLIDES.map((s) => (s.expiresInMs ? t + s.expiresInMs : null)))
  }, [])

  useEffect(() => {
    if (paused || dismissed) return
    const id = setInterval(() => {
      setIndex((i) => (i + 1) % SLIDES.length)
    }, AUTO_ROTATE_MS)
    return () => clearInterval(id)
  }, [paused, dismissed])

  useEffect(() => {
    if (!mounted) return
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [mounted])

  if (dismissed) return null

  const slide = SLIDES[index]
  const Icon = slide.icon
  const slideEnd = endsAt[index]
  const remaining =
    mounted && slideEnd != null ? formatRemaining(slideEnd - now) : null

  return (
    <div
      className="bg-background"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="mx-auto max-w-7xl px-4 pt-4 lg:px-6">
        <div className="flex items-center gap-2 rounded-xl bg-foreground/[0.03] px-3 py-2 ring-1 ring-inset ring-border/50 shadow-[inset_0_1px_0_rgba(255,255,255,0.5)]">
        {/* Bare icon — no chip background */}
        <Icon
          size={12}
          strokeWidth={2.5}
          className={cn("shrink-0", slide.iconColor)}
        />

        {/* Copy — single line, ellipsis-friendly */}
        <div className="flex min-w-0 flex-1 items-baseline gap-1.5">
          <p className="truncate text-[11px] font-semibold tracking-tight text-foreground">
            {slide.title}
          </p>
          <span className="hidden text-muted-foreground/60 sm:inline">·</span>
          <p className="hidden truncate text-[11px] text-muted-foreground sm:block">
            {slide.subtitle}
          </p>
          {remaining && remaining !== "expired" && (
            <>
              <span className="text-muted-foreground/60">·</span>
              <p className="shrink-0 text-[11px] font-semibold tabular-nums text-foreground/80">
                {remaining} left
              </p>
            </>
          )}
        </div>

        {/* CTA — text + arrow */}
        <Link
          href={slide.href}
          className="group inline-flex shrink-0 items-center gap-0.5 text-[11px] font-semibold text-foreground hover:text-foreground/70 transition-colors"
        >
          {slide.cta}
          <ArrowRight
            size={10}
            strokeWidth={2.75}
            className="transition-transform duration-150 group-hover:translate-x-0.5"
          />
        </Link>

        {/* Dismiss */}
        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="Dismiss promo strip"
          className="flex h-4 w-4 shrink-0 items-center justify-center rounded text-muted-foreground transition-all duration-150 hover:bg-foreground/10 hover:text-foreground active:scale-90"
        >
          <X size={10} strokeWidth={2.5} />
        </button>
        </div>
      </div>
    </div>
  )
}
