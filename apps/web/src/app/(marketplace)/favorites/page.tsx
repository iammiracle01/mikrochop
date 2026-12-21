"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import {
  ArrowLeft,
  ArrowRight,
  Heart,
  Loader2,
  Sparkles,
  Store,
  Trash2,
  UtensilsCrossed,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { Navbar } from "../components/navbar"
import { Footer } from "../components/marketplace/footer"
import { useFavorites } from "@/lib/hooks/use-favorites"
import { useAuth } from "../components/marketplace/_auth/auth-context"
import type { Favorite } from "@mikrochop/shared"

type Tab = "all" | "places" | "dishes"

const tabs: { id: Tab; label: string; icon: typeof Store }[] = [
  { id: "all", label: "All", icon: Heart },
  { id: "places", label: "Places", icon: Store },
  { id: "dishes", label: "Dishes", icon: UtensilsCrossed },
]

export default function FavoritesPage() {
  const [tab, setTab] = useState<Tab>("all")
  const { isSignedIn, setSignInDialogOpen } = useAuth()
  const {
    favorites,
    loading,
    loaded,
    error,
    remove,
  } = useFavorites({ eager: true })

  const { places, dishes } = useMemo(() => {
    return {
      places: favorites.filter((f) => f.type === "PLACE"),
      dishes: favorites.filter((f) => f.type === "DISH"),
    }
  }, [favorites])

  const counts = {
    all: favorites.length,
    places: places.length,
    dishes: dishes.length,
  }

  const isEmpty = counts.all === 0 && loaded
  const showPlaces = (tab === "all" || tab === "places") && places.length > 0
  const showDishes = (tab === "all" || tab === "dishes") && dishes.length > 0

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <div className="pt-14">
        <main className="flex-1">
          <div className="mx-auto max-w-7xl px-4 py-6 lg:px-6 lg:py-8">
            {/* Back link */}
            <div className="mb-4">
              <Link
                href="/"
                className="inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors"
              >
                <ArrowLeft size={12} strokeWidth={2.5} />
                Back to home
              </Link>
            </div>

            {/* Title + tabs */}
            <div className="mb-5 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
              <div>
                <div className="flex items-center gap-2.5">
                  <h1 className="font-display text-2xl font-bold tracking-tight text-foreground md:text-3xl">
                    Saved
                  </h1>
                  {loaded && (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-destructive/10 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-destructive ring-1 ring-inset ring-destructive/20">
                      <Heart size={11} strokeWidth={2.5} fill="currentColor" />
                      {counts.all} {counts.all === 1 ? "item" : "items"}
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs text-muted-foreground md:text-sm">
                  {loaded
                    ? `${counts.places} ${counts.places === 1 ? "place" : "places"} · ${counts.dishes} ${counts.dishes === 1 ? "dish" : "dishes"} you love`
                    : "Your saved places and dishes"}
                </p>
              </div>

              {/* Tabs */}
              <div className="flex items-center gap-1 overflow-x-auto hide-scrollbar rounded-full bg-secondary p-1 ring-1 ring-inset ring-border/50 w-fit">
                {tabs.map((t) => {
                  const Icon = t.icon
                  const isActive = tab === t.id
                  const count =
                    t.id === "all" ? counts.all : t.id === "places" ? counts.places : counts.dishes
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setTab(t.id)}
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-all duration-150",
                        isActive
                          ? "bg-primary text-primary-foreground shadow-[0_2px_5px_-1px_rgba(0,0,0,0.2),inset_0_1px_0_rgba(255,255,255,0.1)]"
                          : "text-foreground/70 hover:text-foreground",
                      )}
                    >
                      <Icon size={11} strokeWidth={2.5} />
                      {t.label}
                      <span
                        className={cn(
                          "inline-flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-bold tabular-nums",
                          isActive
                            ? "bg-background/15 text-primary-foreground"
                            : "bg-primary/10 text-foreground/60",
                        )}
                      >
                        {count}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Content */}
            {!isSignedIn ? (
              <SignedOutState onSignIn={() => setSignInDialogOpen(true)} />
            ) : !loaded && loading ? (
              <LoadingState />
            ) : error ? (
              <ErrorState message={error} />
            ) : isEmpty ? (
              <EmptyState />
            ) : (
              <div className="space-y-8">
                {showPlaces && (
                  <section>
                    <SectionHeader
                      label="Places"
                      count={places.length}
                      icon={Store}
                      hint={tab === "all" ? "Restaurants, cafes and stores" : undefined}
                    />
                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                      {places.map((f) => (
                        <FavoriteCard key={f.id} favorite={f} onRemove={remove} />
                      ))}
                    </div>
                  </section>
                )}

                {showDishes && (
                  <section>
                    <SectionHeader
                      label="Dishes"
                      count={dishes.length}
                      icon={UtensilsCrossed}
                      hint={tab === "all" ? "Quick reorder anytime" : undefined}
                    />
                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                      {dishes.map((f) => (
                        <FavoriteCard key={f.id} favorite={f} onRemove={remove} />
                      ))}
                    </div>
                  </section>
                )}

                {tab === "places" && places.length === 0 && (
                  <EmptySection
                    icon={Store}
                    label="No saved places yet"
                    hint="Tap the heart on a place card to add it here"
                  />
                )}
                {tab === "dishes" && dishes.length === 0 && (
                  <EmptySection
                    icon={UtensilsCrossed}
                    label="No saved dishes yet"
                    hint="Tap the heart on a dish card to add it here"
                  />
                )}
              </div>
            )}

            {/* Discovery teaser at the bottom */}
            {isSignedIn && !isEmpty && (
              <div className="mt-10 rounded-2xl bg-card p-5 ring-1 ring-border/50 shadow-[0_1px_2px_0_rgba(0,0,0,0.04)] md:p-6">
                <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-premium/10 ring-1 ring-inset ring-premium/20">
                      <Sparkles size={16} strokeWidth={2.25} className="text-premium" />
                    </div>
                    <div>
                      <p className="font-display text-base font-bold tracking-tight text-foreground">
                        Find your next favorite
                      </p>
                      <p className="mt-0.5 text-[12.5px] text-muted-foreground">
                        We've got hundreds of places and thousands of dishes you haven't tried yet.
                      </p>
                    </div>
                  </div>
                  <Link
                    href="/"
                    className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-[12px] font-semibold text-primary-foreground shadow-[0_2px_5px_-1px_rgba(0,0,0,0.2),inset_0_1px_0_rgba(255,255,255,0.1)] hover:brightness-110 transition-all"
                  >
                    Explore more
                    <ArrowRight size={11} strokeWidth={2.5} />
                  </Link>
                </div>
              </div>
            )}
          </div>
        </main>
        <Footer />
      </div>
    </div>
  )
}

// ── Cards & states ──────────────────────────────────────────────

function FavoriteCard({
  favorite,
  onRemove,
}: {
  favorite: Favorite
  onRemove: (id: string) => Promise<void>
}) {
  const isPlace = favorite.type === "PLACE"
  const href = isPlace
    ? `/places/${favorite.tenantId ?? ""}`
    : `/dishes/${favorite.productId ?? ""}`
  const fallbackLabel = isPlace ? "Saved place" : "Saved dish"

  const handleRemove = async (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    try {
      await onRemove(favorite.id)
    } catch {
      /* hook handles rollback */
    }
  }

  return (
    <article className="group relative overflow-hidden rounded-2xl bg-card ring-1 ring-border/50 shadow-[0_1px_2px_0_rgba(0,0,0,0.04)] hover:ring-foreground/20 hover:shadow-[0_8px_22px_-10px_rgba(0,0,0,0.15)] transition-all">
      <Link href={href} className="block">
        <div className="relative aspect-[4/3] overflow-hidden bg-muted">
          {favorite.snapshotImage ? (
            <img
              src={favorite.snapshotImage}
              alt={favorite.snapshotName ?? fallbackLabel}
              className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-foreground/30">
              {isPlace ? (
                <Store size={28} strokeWidth={1.5} />
              ) : (
                <UtensilsCrossed size={28} strokeWidth={1.5} />
              )}
            </div>
          )}

          {/* Type chip */}
          <span className="absolute left-2.5 top-2.5 inline-flex items-center gap-1 rounded-md bg-foreground/80 px-1.5 py-0.5 text-[9.5px] font-bold uppercase tracking-[0.06em] text-background backdrop-blur-sm">
            {isPlace ? <Store size={9} /> : <UtensilsCrossed size={9} />}
            {isPlace ? "Place" : "Dish"}
          </span>

          {/* Remove button — floating, only on hover */}
          <button
            type="button"
            onClick={handleRemove}
            aria-label="Remove from favorites"
            className="absolute right-2.5 top-2.5 inline-flex h-8 w-8 items-center justify-center rounded-full bg-background/95 text-foreground/70 ring-1 ring-foreground/[0.04] shadow-[0_2px_6px_-1px_rgba(0,0,0,0.15)] backdrop-blur-sm transition-all hover:text-destructive hover:scale-105 active:scale-90"
          >
            <Trash2 size={13} strokeWidth={2.25} />
          </button>

          {/* Saved badge */}
          <span className="absolute bottom-2.5 right-2.5 inline-flex h-8 w-8 items-center justify-center rounded-full bg-destructive text-white shadow-[0_2px_6px_-1px_rgba(0,0,0,0.15)]">
            <Heart size={13} strokeWidth={2.25} fill="currentColor" />
          </span>
        </div>

        <div className="p-3.5">
          <h3 className="truncate font-display text-[15px] font-bold tracking-tight text-foreground">
            {favorite.snapshotName ?? fallbackLabel}
          </h3>
          <p className="mt-0.5 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
            Saved {new Date(favorite.createdAt).toLocaleDateString()}
          </p>
        </div>
      </Link>
    </article>
  )
}

function SectionHeader({
  label,
  count,
  icon: Icon,
  hint,
}: {
  label: string
  count: number
  icon: typeof Store
  hint?: string
}) {
  return (
    <div className="mb-3 flex items-end justify-between gap-3">
      <div className="flex items-center gap-2">
        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-secondary ring-1 ring-inset ring-border/40">
          <Icon size={13} strokeWidth={2.25} className="text-foreground/70" />
        </div>
        <div>
          <div className="flex items-center gap-1.5">
            <h2 className="font-display text-base font-bold tracking-tight text-foreground md:text-lg">
              {label}
            </h2>
            <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-secondary px-1.5 text-[10px] font-bold tabular-nums text-foreground/60 ring-1 ring-inset ring-border/40">
              {count}
            </span>
          </div>
          {hint && <p className="text-[11.5px] text-muted-foreground">{hint}</p>}
        </div>
      </div>
    </div>
  )
}

function EmptySection({
  icon: Icon,
  label,
  hint,
}: {
  icon: typeof Store
  label: string
  hint: string
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl bg-secondary/30 p-8 text-center ring-1 ring-dashed ring-border/50">
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-card ring-1 ring-border/40">
        <Icon size={18} strokeWidth={1.75} className="text-foreground/55" />
      </div>
      <p className="text-sm font-semibold text-foreground">{label}</p>
      <p className="mt-1 max-w-xs text-[11.5px] text-muted-foreground">{hint}</p>
    </div>
  )
}

function EmptyState() {
  return (
    <div className="rounded-2xl bg-card p-10 text-center ring-1 ring-border/50 md:p-14">
      <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-destructive/10 ring-1 ring-inset ring-destructive/20">
        <Heart size={26} strokeWidth={1.75} className="text-destructive" />
      </div>
      <h3 className="font-display text-xl font-bold tracking-tight text-foreground">
        Nothing saved yet
      </h3>
      <p className="mx-auto mt-2 max-w-sm text-sm text-muted-foreground">
        Tap the heart on any place or dish you love — they'll show up here for quick reordering.
      </p>
      <div className="mt-6 flex flex-col items-center justify-center gap-2 sm:flex-row">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground shadow-[0_2px_5px_-1px_rgba(0,0,0,0.2),inset_0_1px_0_rgba(255,255,255,0.1)] hover:brightness-110 transition-all"
        >
          Discover places
          <ArrowRight size={12} strokeWidth={2.5} />
        </Link>
        <Link
          href="/popular"
          className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-4 py-2 text-xs font-semibold text-foreground/80 ring-1 ring-inset ring-border/40 hover:bg-secondary/70 hover:text-foreground transition-colors"
        >
          See what's popular
        </Link>
      </div>
    </div>
  )
}

function LoadingState() {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl bg-card p-12 ring-1 ring-border/50">
      <Loader2 size={20} className="animate-spin text-foreground/55" />
      <p className="mt-3 text-sm font-semibold text-foreground">Loading your favorites…</p>
    </div>
  )
}

function ErrorState({ message }: { message: string }) {
  return (
    <div className="rounded-2xl bg-destructive/5 p-8 text-center ring-1 ring-inset ring-destructive/20">
      <p className="text-sm font-semibold text-destructive">Couldn't load favorites</p>
      <p className="mt-1 text-xs text-foreground/70">{message}</p>
    </div>
  )
}

function SignedOutState({ onSignIn }: { onSignIn: () => void }) {
  return (
    <div className="rounded-2xl bg-card p-10 text-center ring-1 ring-border/50 md:p-14">
      <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-secondary ring-1 ring-inset ring-border/40">
        <Heart size={26} strokeWidth={1.75} className="text-foreground/55" />
      </div>
      <h3 className="font-display text-xl font-bold tracking-tight text-foreground">
        Sign in to see your favorites
      </h3>
      <p className="mx-auto mt-2 max-w-sm text-sm text-muted-foreground">
        Saved places and dishes sync across devices once you sign in.
      </p>
      <button
        type="button"
        onClick={onSignIn}
        className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground shadow-[0_2px_5px_-1px_rgba(0,0,0,0.2),inset_0_1px_0_rgba(255,255,255,0.1)] hover:brightness-110 transition-all"
      >
        Sign in
        <ArrowRight size={12} strokeWidth={2.5} />
      </button>
    </div>
  )
}
