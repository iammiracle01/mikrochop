"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  ChevronLeft,
  Heart,
  Share2,
  Star,
  Flame,
  Leaf,
  Clock,
} from "lucide-react"
import { cn } from "@/lib/utils"
import type { Dish } from "../../../components/marketplace/_data/dishes"
import type { Place } from "../../../components/marketplace/place-card"

interface DishHeroProps {
  dish: Dish
  place?: Place
}

export function DishHero({ dish, place }: DishHeroProps) {
  const [liked, setLiked] = useState(false)
  const router = useRouter()

  const handleBack = () => {
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back()
    } else if (place) {
      router.push(`/places/${place.id}`)
    } else {
      router.push("/")
    }
  }

  return (
    <section className="pt-4">
      <div className="relative overflow-hidden rounded-2xl bg-muted ring-1 ring-border/50">
        {/* Image */}
        <div className="relative aspect-[16/9] w-full sm:aspect-[16/8] md:aspect-[16/7]">
          <img
            src={dish.image}
            alt={dish.name}
            className="absolute inset-0 h-full w-full object-cover"
          />
          {/* Bottom gradient for text legibility */}
          <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/55 via-black/15 to-transparent" />
        </div>

        {/* Top-left back button */}
        <button
          type="button"
          onClick={handleBack}
          className={cn(
            "absolute left-3 top-3 inline-flex items-center gap-1 rounded-full",
            "bg-background/90 px-3 py-1.5 text-xs font-semibold backdrop-blur-sm",
            "shadow-[0_2px_6px_-1px_rgba(0,0,0,0.15)]",
            "transition-all duration-150 hover:bg-background hover:shadow-md active:scale-95"
          )}
        >
          <ChevronLeft size={14} strokeWidth={2.5} />
          Back
        </button>

        {/* Top-right action buttons */}
        <div className="absolute right-3 top-3 flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setLiked((l) => !l)}
            aria-label={liked ? "Remove from favorites" : "Add to favorites"}
            className={cn(
              "flex h-9 w-9 items-center justify-center rounded-full",
              "bg-background/95 backdrop-blur-sm",
              "shadow-[0_2px_6px_-1px_rgba(0,0,0,0.15),inset_0_1px_0_rgba(255,255,255,0.4)]",
              "ring-1 ring-foreground/[0.04]",
              "transition-all duration-150 hover:bg-background hover:shadow-md active:scale-90"
            )}
          >
            <Heart
              size={15}
              strokeWidth={2.25}
              className={cn(
                "transition-colors duration-200",
                liked
                  ? "fill-destructive text-destructive"
                  : "text-foreground/70"
              )}
            />
          </button>
          <button
            type="button"
            aria-label="Share this dish"
            className={cn(
              "flex h-9 w-9 items-center justify-center rounded-full",
              "bg-background/95 backdrop-blur-sm",
              "shadow-[0_2px_6px_-1px_rgba(0,0,0,0.15),inset_0_1px_0_rgba(255,255,255,0.4)]",
              "ring-1 ring-foreground/[0.04]",
              "transition-all duration-150 hover:bg-background hover:shadow-md active:scale-90"
            )}
          >
            <Share2 size={14} strokeWidth={2.25} className="text-foreground/70" />
          </button>
        </div>

        {/* Bottom overlay info */}
        <div className="absolute inset-x-0 bottom-0 p-4 md:p-6">
          {/* Badges row */}
          <div className="mb-3 flex flex-wrap gap-1.5">
            {dish.popular && (
              <span className="inline-flex items-center gap-1 rounded-md bg-foreground/80 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.06em] text-background shadow-[0_1px_2px_rgba(0,0,0,0.2),inset_0_1px_0_rgba(255,255,255,0.1)] backdrop-blur-sm">
                <Flame size={10} className="fill-current" />
                Popular
              </span>
            )}
            {dish.vegetarian && (
              <span className="inline-flex items-center gap-1 rounded-md bg-success px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.06em] text-success-foreground shadow-sm">
                <Leaf size={10} strokeWidth={2.5} />
                Vegetarian
              </span>
            )}
            {dish.spicy && (
              <span className="inline-flex items-center gap-1 rounded-md bg-destructive px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.06em] text-destructive-foreground shadow-sm">
                <Flame size={10} />
                Spicy
              </span>
            )}
            {dish.discount && (
              <span className="inline-flex items-center rounded-md bg-attention px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.06em] text-attention-foreground shadow-sm">
                {dish.discount}
              </span>
            )}
          </div>

          <h1 className="font-display text-2xl font-bold tracking-tight text-white drop-shadow-md md:text-3xl lg:text-4xl">
            {dish.name}
          </h1>

          {place && (
            <Link
              href={`/places/${place.id}`}
              className="mt-1 inline-flex items-center gap-1.5 text-sm font-medium text-white/85 hover:text-white drop-shadow"
            >
              from <span className="font-bold underline-offset-2 hover:underline">{place.name}</span>
            </Link>
          )}
        </div>
      </div>

      {/* Stats row below the hero image */}
      <div className="mt-3 grid grid-cols-3 gap-2 sm:gap-3">
        <StatChip
          icon={<Star size={14} className="fill-foreground text-foreground" />}
          label="Rating"
          value={(dish.rating ?? place?.rating ?? 4.6).toFixed(1)}
          sub={`${dish.reviewCount ?? 128} reviews`}
        />
        <StatChip
          icon={<Clock size={14} strokeWidth={2.25} className="text-foreground/70" />}
          label="Prep time"
          value={dish.prepTime ?? "15-20 min"}
        />
        <StatChip
          icon={<Flame size={14} strokeWidth={2.25} className="text-foreground/70" />}
          label="Calories"
          value={`${dish.calories ?? 540}`}
          sub="kcal"
        />
      </div>
    </section>
  )
}

function StatChip({
  icon,
  label,
  value,
  sub,
}: {
  icon: React.ReactNode
  label: string
  value: string
  sub?: string
}) {
  return (
    <div className="rounded-xl bg-card ring-1 ring-border/50 px-3 py-2.5 shadow-[0_1px_2px_0_rgba(0,0,0,0.04)]">
      <div className="flex items-center gap-1.5">
        {icon}
        <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
          {label}
        </p>
      </div>
      <p className="mt-1 truncate text-sm font-bold tracking-tight text-foreground">
        {value}
        {sub && (
          <span className="ml-1 text-[11px] font-medium text-muted-foreground">
            {sub}
          </span>
        )}
      </p>
    </div>
  )
}
