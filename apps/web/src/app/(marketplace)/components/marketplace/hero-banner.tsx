"use client"

import { useState, useEffect, useCallback } from "react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { ArrowRight } from "lucide-react"
import { cn } from "@/lib/utils"

type Slide = {
  id: string
  bg: string
  eyebrow?: string
  title: string
  description: string
  primaryCta: { label: string; href?: string }
  secondaryCta?: { label: string; href?: string }
  images: { src: string; alt: string }[]
}

const slides: Slide[] = [
  {
    id: "welcome",
    bg: "bg-foreground",
    title: "Discover Local Flavors, Freshly Made",
    description:
      "From your favorite local vendors. Order ahead for dine-in or pickup and enjoy authentic Nigerian cuisine without the wait.",
    primaryCta: { label: "Explore Menu", href: "/places" },
    secondaryCta: { label: "Become a Vendor", href: "/business" },
    images: [
      { src: "https://images.unsplash.com/photo-1604329760661-e71dc83f8f26?w=300&h=300&fit=crop", alt: "Jollof Rice" },
      { src: "https://images.unsplash.com/photo-1567620832903-9fc6debc209f?w=300&h=200&fit=crop", alt: "Suya" },
      { src: "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=300&h=200&fit=crop", alt: "Fresh Salad" },
      { src: "https://images.unsplash.com/photo-1565557623262-b51c2513a641?w=300&h=300&fit=crop", alt: "Nigerian Stew" },
    ],
  },
  {
    id: "promo",
    bg: "bg-premium",
    eyebrow: "First Order",
    title: "Get 20% Off Your First Order",
    description:
      "New here? Use code WELCOME20 at checkout and save on any meal from any vendor. Limited time only.",
    primaryCta: { label: "Claim Offer" },
    secondaryCta: { label: "How it works" },
    images: [
      { src: "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=300&h=300&fit=crop", alt: "Healthy Bowl" },
      { src: "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=300&h=200&fit=crop", alt: "Pizza" },
      { src: "https://images.unsplash.com/photo-1565958011703-44f9829ba187?w=300&h=200&fit=crop", alt: "Burger" },
      { src: "https://images.unsplash.com/photo-1551782450-a2132b4ba21d?w=300&h=300&fit=crop", alt: "Burger Stack" },
    ],
  },
  {
    id: "vendor",
    bg: "bg-accent",
    eyebrow: "For Vendors",
    title: "Grow Your Food Business With Us",
    description:
      "Join thousands of local vendors reaching more customers. Zero setup fee, simple onboarding, fair commission.",
    primaryCta: { label: "Start Selling", href: "/business" },
    secondaryCta: { label: "Learn More", href: "/business#features" },
    images: [
      { src: "https://images.unsplash.com/photo-1556909114-f6e7ad7d3136?w=300&h=300&fit=crop", alt: "Chef" },
      { src: "https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=300&h=200&fit=crop", alt: "Restaurant" },
      { src: "https://images.unsplash.com/photo-1466637574441-749b8f19452f?w=300&h=200&fit=crop", alt: "Vegetables" },
      { src: "https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=300&h=300&fit=crop", alt: "Dish" },
    ],
  },
]

const AUTO_ROTATE_MS = 6000

export function HeroBanner() {
  const [current, setCurrent] = useState(0)
  const [paused, setPaused] = useState(false)

  const goTo = useCallback((index: number) => {
    setCurrent(((index % slides.length) + slides.length) % slides.length)
  }, [])

  useEffect(() => {
    if (paused) return
    const id = setInterval(() => {
      setCurrent((c) => (c + 1) % slides.length)
    }, AUTO_ROTATE_MS)
    return () => clearInterval(id)
  }, [paused])

  const activeSlide = slides[current]

  return (
    <div className="mx-auto max-w-7xl px-4 lg:px-6 pt-4">
      <section
        className={cn(
          "relative overflow-hidden rounded-2xl transition-colors duration-500 ease-out",
          activeSlide.bg
        )}
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        aria-roledescription="carousel"
        aria-label="Promotional billboard"
      >
        {/* Slides container */}
        <div className="relative">
          {slides.map((slide, idx) => {
            const isActive = idx === current
            // Per-slide text policy:
            //  - foreground bg → uses background-color text (auto-inverses
            //    in both light + dark modes — black-on-white or white-on-black)
            //  - premium (dark violet) → always white text
            //  - accent (light teal) → theme-aware foreground
            const isAutoInverse = slide.bg === "bg-foreground"
            const isTextLight = slide.bg === "bg-premium"
            const fgClass = isAutoInverse
              ? "text-background"
              : isTextLight
                ? "text-white"
                : "text-foreground"
            const fgSoftClass = isAutoInverse
              ? "text-background/75"
              : isTextLight
                ? "text-white/85"
                : "text-foreground/70"
            const overlayClass = isAutoInverse
              ? "bg-background/10"
              : isTextLight
                ? "bg-white/10"
                : "bg-foreground/10"

            return (
              <div
                key={slide.id}
                aria-hidden={!isActive}
                className={cn(
                  "transition-opacity duration-500 ease-out",
                  isActive ? "opacity-100" : "absolute inset-0 opacity-0 pointer-events-none"
                )}
              >
                <div className="px-6 md:px-10 py-5 md:py-6">
                  <div className="grid gap-5 lg:grid-cols-2 lg:items-center">
                    <div className="text-center lg:text-left">
                      {slide.eyebrow && (
                        <div
                          className={cn(
                            "mb-2 inline-block rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider",
                            isAutoInverse
                              ? "bg-background/15 text-background"
                              : isTextLight
                                ? "bg-white/15 text-white"
                                : "bg-foreground/10 text-foreground"
                          )}
                        >
                          {slide.eyebrow}
                        </div>
                      )}
                      <h1
                        className={cn(
                          "mb-2.5 font-display text-xl font-bold tracking-tight md:text-2xl lg:text-3xl text-balance",
                          fgClass
                        )}
                      >
                        {slide.title}
                      </h1>
                      <p className={cn("mb-4 text-xs md:text-sm text-pretty", fgSoftClass)}>
                        {slide.description}
                      </p>
                      <div className="flex flex-col gap-2 sm:flex-row sm:justify-center lg:justify-start">
                        {slide.primaryCta.href ? (
                          <Button size="sm" variant="secondary" className="font-semibold" asChild>
                            <Link href={slide.primaryCta.href}>
                              {slide.primaryCta.label}
                              <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
                            </Link>
                          </Button>
                        ) : (
                          <Button size="sm" variant="secondary" className="font-semibold">
                            {slide.primaryCta.label}
                            <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
                          </Button>
                        )}
                        {slide.secondaryCta && (
                          slide.secondaryCta.href ? (
                            <Button
                              size="sm"
                              variant="ghost"
                              asChild
                              className={cn(
                                fgClass,
                                isAutoInverse
                                  ? "hover:bg-background/10 hover:text-background"
                                  : isTextLight
                                    ? "hover:bg-white/10 hover:text-white"
                                    : "hover:bg-foreground/10 hover:text-foreground"
                              )}
                            >
                              <Link href={slide.secondaryCta.href}>
                                {slide.secondaryCta.label}
                              </Link>
                            </Button>
                          ) : (
                            <Button
                              size="sm"
                              variant="ghost"
                              className={cn(
                                fgClass,
                                isAutoInverse
                                  ? "hover:bg-background/10 hover:text-background"
                                  : isTextLight
                                    ? "hover:bg-white/10 hover:text-white"
                                    : "hover:bg-foreground/10 hover:text-foreground"
                              )}
                            >
                              {slide.secondaryCta.label}
                            </Button>
                          )
                        )}
                      </div>
                    </div>
                    <div className="relative hidden lg:block">
                      <div className={cn("absolute -right-12 -top-12 h-36 w-36 rounded-full", overlayClass)} />
                      <div className={cn("absolute -bottom-6 -left-6 h-24 w-24 rounded-full", overlayClass)} />
                      <div className="relative mx-auto grid max-w-[260px] grid-cols-2 gap-2.5">
                        <div className="space-y-2.5">
                          <div className={cn("aspect-square overflow-hidden rounded-lg", overlayClass)}>
                            <img src={slide.images[0]?.src} alt={slide.images[0]?.alt} className="h-full w-full object-cover" />
                          </div>
                          <div className={cn("aspect-[4/3] overflow-hidden rounded-lg", overlayClass)}>
                            <img src={slide.images[1]?.src} alt={slide.images[1]?.alt} className="h-full w-full object-cover" />
                          </div>
                        </div>
                        <div className="space-y-2.5 pt-5">
                          <div className={cn("aspect-[4/3] overflow-hidden rounded-lg", overlayClass)}>
                            <img src={slide.images[2]?.src} alt={slide.images[2]?.alt} className="h-full w-full object-cover" />
                          </div>
                          <div className={cn("aspect-square overflow-hidden rounded-lg", overlayClass)}>
                            <img src={slide.images[3]?.src} alt={slide.images[3]?.alt} className="h-full w-full object-cover" />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )
          })}
        </div>

        {/* Dot navigation */}
        <div className="absolute bottom-3 left-1/2 z-10 -translate-x-1/2 flex items-center gap-1.5">
          {slides.map((slide, idx) => {
            const isActive = idx === current
            const dotsAutoInverse = activeSlide.bg === "bg-foreground"
            const dotsOnDark = activeSlide.bg === "bg-premium"
            const dotColorActive = dotsAutoInverse
              ? "bg-background"
              : dotsOnDark
                ? "bg-white"
                : "bg-foreground"
            const dotColorIdle = dotsAutoInverse
              ? "bg-background/40 hover:bg-background/70"
              : dotsOnDark
                ? "bg-white/40 hover:bg-white/70"
                : "bg-foreground/40 hover:bg-foreground/70"
            return (
              <button
                key={slide.id}
                onClick={() => goTo(idx)}
                aria-label={`Go to slide ${idx + 1}`}
                aria-current={isActive}
                className={cn(
                  "h-1.5 rounded-full transition-all duration-300 ease-out",
                  isActive ? "w-6" : "w-1.5 hover:w-3",
                  isActive ? dotColorActive : dotColorIdle
                )}
              />
            )
          })}
        </div>
      </section>
    </div>
  )
}
