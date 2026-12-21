"use client"

import { useEffect, useRef, useState, type ReactNode } from "react"
import Link from "next/link"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { cn } from "@/lib/utils"

interface SectionRailProps {
  title: string
  subtitle?: string
  viewAllHref?: string
  children: ReactNode
  className?: string
}

export function SectionRail({
  title,
  subtitle,
  viewAllHref = "#",
  children,
  className,
}: SectionRailProps) {
  const scrollRef = useRef<HTMLDivElement>(null)
  const [canScrollLeft, setCanScrollLeft] = useState(false)
  const [canScrollRight, setCanScrollRight] = useState(true)

  const checkScroll = () => {
    if (!scrollRef.current) return
    const { scrollLeft, scrollWidth, clientWidth } = scrollRef.current
    setCanScrollLeft(scrollLeft > 4)
    setCanScrollRight(scrollLeft < scrollWidth - clientWidth - 4)
  }

  useEffect(() => {
    checkScroll()
    const el = scrollRef.current
    el?.addEventListener("scroll", checkScroll, { passive: true })
    window.addEventListener("resize", checkScroll)
    return () => {
      el?.removeEventListener("scroll", checkScroll)
      window.removeEventListener("resize", checkScroll)
    }
  }, [])

  const scroll = (direction: "left" | "right") => {
    if (!scrollRef.current) return
    const amount = Math.round(scrollRef.current.clientWidth * 0.85)
    scrollRef.current.scrollBy({
      left: direction === "left" ? -amount : amount,
      behavior: "smooth",
    })
  }

  return (
    <section className={cn("py-6 md:py-8", className)}>
      {/* Header */}
      <div className="mb-4 flex items-end justify-between gap-4 md:mb-5">
        <div className="min-w-0">
          <h2 className="font-display text-xl font-bold tracking-tight text-foreground md:text-2xl">
            {title}
          </h2>
          {subtitle && (
            <p className="mt-0.5 text-xs text-muted-foreground md:text-sm">{subtitle}</p>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {/* Chevron controls (desktop only) */}
          <div className="hidden sm:flex items-center gap-1">
            <button
              type="button"
              onClick={() => scroll("left")}
              disabled={!canScrollLeft}
              aria-label="Scroll left"
              className={cn(
                "flex h-7 w-7 items-center justify-center rounded-md",
                "text-foreground/70 hover:text-foreground",
                "transition-all duration-150 ease-out outline-none",
                "active:scale-90",
                "disabled:opacity-30 disabled:cursor-not-allowed disabled:active:scale-100"
              )}
            >
              <ChevronLeft size={18} strokeWidth={2.75} />
            </button>
            <button
              type="button"
              onClick={() => scroll("right")}
              disabled={!canScrollRight}
              aria-label="Scroll right"
              className={cn(
                "flex h-7 w-7 items-center justify-center rounded-md",
                "text-foreground/70 hover:text-foreground",
                "transition-all duration-150 ease-out outline-none",
                "active:scale-90",
                "disabled:opacity-30 disabled:cursor-not-allowed disabled:active:scale-100"
              )}
            >
              <ChevronRight size={18} strokeWidth={2.75} />
            </button>
          </div>

          {/* View all link */}
          <Link
            href={viewAllHref}
            className="text-xs font-semibold text-foreground hover:text-foreground/70 transition-colors md:text-sm"
          >
            View all
          </Link>
        </div>
      </div>

      {/* Scrollable rail — snap-x ensures cards align cleanly when scrolling stops */}
      <div
        ref={scrollRef}
        className={cn(
          "hide-scrollbar -mx-4 flex gap-3 overflow-x-auto scroll-smooth px-4 md:gap-4 md:px-0 md:mx-0",
          "snap-x snap-mandatory",
          "[&>*]:snap-start"
        )}
      >
        {children}
      </div>
    </section>
  )
}
