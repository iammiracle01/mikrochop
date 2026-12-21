"use client"

import { Suspense, useMemo, useState } from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { ArrowLeft, Search as SearchIcon, X } from "lucide-react"
import { cn } from "@/lib/utils"
import { Navbar } from "../components/navbar"
import { Footer } from "../components/marketplace/footer"
import { PlaceCard } from "../components/marketplace/place-card"
import { DishCard } from "../components/marketplace/dish-card"
import { allPlaces } from "../components/marketplace/_data/places"
import { allDishes } from "../components/marketplace/_data/dishes"

type ResultTab = "all" | "places" | "dishes"

const SUGGESTED_QUERIES = [
  "Jollof",
  "Suya",
  "Pizza",
  "Coffee",
  "Healthy",
  "Late night",
]

function SearchPageInner() {
  const router = useRouter()
  const params = useSearchParams()
  const initialQuery = params.get("q") ?? ""

  const [query, setQuery] = useState(initialQuery)
  const [tab, setTab] = useState<ResultTab>("all")

  const q = query.trim().toLowerCase()

  const placeResults = useMemo(() => {
    if (!q) return []
    return allPlaces.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.type.toLowerCase().includes(q) ||
        p.cuisine.some((c) => c.toLowerCase().includes(q))
    )
  }, [q])

  const dishResults = useMemo(() => {
    if (!q) return []
    return allDishes.filter(
      (d) =>
        d.name.toLowerCase().includes(q) ||
        d.description.toLowerCase().includes(q) ||
        d.placeName.toLowerCase().includes(q)
    )
  }, [q])

  const totalCount = placeResults.length + dishResults.length

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const next = query.trim()
    if (next) router.push(`/search?q=${encodeURIComponent(next)}`)
  }

  const runQuery = (term: string) => {
    setQuery(term)
    router.push(`/search?q=${encodeURIComponent(term)}`)
  }

  const tabs: { id: ResultTab; label: string; count: number }[] = [
    { id: "all", label: "All", count: totalCount },
    { id: "places", label: "Places", count: placeResults.length },
    { id: "dishes", label: "Dishes", count: dishResults.length },
  ]

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <div className="pt-14">
        <main className="flex-1">
          <div className="mx-auto max-w-7xl px-4 py-6 lg:px-6 lg:py-8">
            {/* Header */}
            <div className="mb-5">
              <Link
                href="/"
                className="inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors"
              >
                <ArrowLeft size={12} strokeWidth={2.5} />
                Back to home
              </Link>
              <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-foreground md:text-3xl">
                {q ? "Search results" : "Search"}
              </h1>
              {q && (
                <p className="mt-1 text-xs text-muted-foreground md:text-sm">
                  Showing{" "}
                  <span className="font-semibold text-foreground">
                    {totalCount}
                  </span>{" "}
                  result{totalCount === 1 ? "" : "s"} for{" "}
                  <span className="font-semibold text-foreground">
                    "{initialQuery}"
                  </span>
                </p>
              )}
            </div>

            {/* Search input — page-level */}
            <form onSubmit={handleSubmit} className="mb-6">
              <div
                className={cn(
                  "flex items-center gap-2 rounded-2xl bg-card px-4 py-3 ring-1 ring-inset ring-border/60",
                  "shadow-[0_1px_2px_0_rgba(0,0,0,0.04)] focus-within:ring-foreground/30 focus-within:bg-background",
                  "transition-all"
                )}
              >
                <SearchIcon
                  size={16}
                  strokeWidth={2.25}
                  className="shrink-0 text-muted-foreground"
                />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search for dishes, places, cuisines..."
                  autoFocus
                  className="w-full bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery("")}
                    aria-label="Clear search"
                    className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors"
                  >
                    <X size={13} strokeWidth={2.5} />
                  </button>
                )}
                <button
                  type="submit"
                  disabled={!query.trim()}
                  className={cn(
                    "shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold transition-all",
                    query.trim()
                      ? "bg-primary text-primary-foreground hover:shadow-md active:scale-95"
                      : "bg-secondary text-muted-foreground cursor-not-allowed"
                  )}
                >
                  Search
                </button>
              </div>
            </form>

            {/* Empty / suggestions state */}
            {!q && (
              <div className="rounded-2xl bg-card p-6 ring-1 ring-border/50 md:p-8">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Popular searches
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {SUGGESTED_QUERIES.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => runQuery(s)}
                      className="rounded-full bg-secondary px-3 py-1.5 text-xs font-semibold text-foreground ring-1 ring-inset ring-border/40 hover:bg-primary hover:text-primary-foreground hover:ring-primary transition-all duration-150"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Tabs + results */}
            {q && (
              <>
                <div className="mb-5 flex items-center gap-1 overflow-x-auto hide-scrollbar rounded-full bg-secondary p-1 ring-1 ring-inset ring-border/50 w-fit">
                  {tabs.map((t) => {
                    const isActive = tab === t.id
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setTab(t.id)}
                        className={cn(
                          "inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all duration-150",
                          isActive
                            ? "bg-primary text-primary-foreground shadow-[0_2px_5px_-1px_rgba(0,0,0,0.2),inset_0_1px_0_rgba(255,255,255,0.1)]"
                            : "text-foreground/70 hover:text-foreground"
                        )}
                      >
                        {t.label}
                        <span
                          className={cn(
                            "inline-flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-bold tabular-nums",
                            isActive
                              ? "bg-primary-foreground/20 text-primary-foreground"
                              : "bg-foreground/10 text-foreground/60"
                          )}
                        >
                          {t.count}
                        </span>
                      </button>
                    )
                  })}
                </div>

                {totalCount === 0 ? (
                  <NoResults query={initialQuery} onSuggest={runQuery} />
                ) : (
                  <div className="space-y-8">
                    {(tab === "all" || tab === "places") &&
                      placeResults.length > 0 && (
                        <section>
                          {tab === "all" && (
                            <h2 className="mb-3 font-display text-lg font-bold tracking-tight text-foreground">
                              Places ({placeResults.length})
                            </h2>
                          )}
                          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                            {placeResults.map((p) => (
                              <PlaceCard key={p.id} place={p} layout="grid" />
                            ))}
                          </div>
                        </section>
                      )}

                    {(tab === "all" || tab === "dishes") &&
                      dishResults.length > 0 && (
                        <section>
                          {tab === "all" && (
                            <h2 className="mb-3 font-display text-lg font-bold tracking-tight text-foreground">
                              Dishes ({dishResults.length})
                            </h2>
                          )}
                          <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
                            {dishResults.map((d) => (
                              <DishCard key={d.id} dish={d} layout="grid" />
                            ))}
                          </div>
                        </section>
                      )}
                  </div>
                )}
              </>
            )}
          </div>
        </main>
        <Footer />
      </div>
    </div>
  )
}

export default function SearchPage() {
  return (
    <Suspense>
      <SearchPageInner />
    </Suspense>
  );
}

function NoResults({
  query,
  onSuggest,
}: {
  query: string
  onSuggest: (term: string) => void
}) {
  return (
    <div className="rounded-2xl bg-card p-8 text-center ring-1 ring-border/50 md:p-12">
      <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-secondary">
        <SearchIcon size={22} strokeWidth={1.75} className="text-foreground/60" />
      </div>
      <h3 className="font-display text-lg font-bold tracking-tight text-foreground">
        No results for "{query}"
      </h3>
      <p className="mt-1 max-w-sm mx-auto text-sm text-muted-foreground">
        Try checking your spelling or use one of the suggestions below.
      </p>
      <div className="mt-5 flex flex-wrap justify-center gap-2">
        {SUGGESTED_QUERIES.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => onSuggest(s)}
            className="rounded-full bg-secondary px-3 py-1.5 text-xs font-semibold text-foreground ring-1 ring-inset ring-border/40 hover:bg-primary hover:text-primary-foreground hover:ring-primary transition-all duration-150"
          >
            {s}
          </button>
        ))}
      </div>
    </div>
  )
}
