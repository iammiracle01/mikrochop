"use client"

import { useEffect, useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import {
  ArrowRight,
  ChefHat,
  Clock,
  CornerDownLeft,
  MapPin,
  Search as SearchIcon,
  Sparkles,
  Star,
  TrendingUp,
  Utensils,
  X,
} from "lucide-react"
import { Command as CommandPrimitive } from "cmdk"
import {
  Dialog,
  DialogDescription,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
} from "@/components/ui/dialog"
import { Dialog as DialogPrimitive } from "radix-ui"
import { cn } from "@/lib/utils"
import { useDishes, usePlaces } from "@/lib/hooks/use-marketplace-feed"

const TRENDING_QUERIES = ["Jollof", "Suya", "Pizza", "Coffee", "Pepper soup", "Pasta"]
const QUICK_CATEGORIES = [
  { id: "new", label: "New on Mikrochop", icon: Sparkles },
  { id: "under-30", label: "Ready in 30 min", icon: Clock },
  { id: "top-rated", label: "Top rated", icon: Star },
  { id: "dine-in", label: "Dine-in spots", icon: Utensils },
]

interface SearchCommandProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function SearchCommand({ open, onOpenChange }: SearchCommandProps) {
  const router = useRouter()
  const [query, setQuery] = useState("")
  const allPlaces = usePlaces()
  const allDishes = useDishes()

  // Reset on close
  useEffect(() => {
    if (!open) setQuery("")
  }, [open])

  const q = query.trim().toLowerCase()

  const placeMatches = useMemo(() => {
    if (!q) return []
    return allPlaces
      .filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.type.toLowerCase().includes(q) ||
          p.cuisine.some((c) => c.toLowerCase().includes(q))
      )
      .slice(0, 6)
  }, [q, allPlaces])

  const dishMatches = useMemo(() => {
    if (!q) return []
    return allDishes
      .filter(
        (d) =>
          d.name.toLowerCase().includes(q) ||
          d.description.toLowerCase().includes(q) ||
          d.placeName.toLowerCase().includes(q)
      )
      .slice(0, 6)
  }, [q, allDishes])

  const navigate = (href: string) => {
    onOpenChange(false)
    router.push(href)
  }

  const seeAllResults = () => {
    if (!q) return
    navigate(`/search?q=${encodeURIComponent(query.trim())}`)
  }

  const hasResults = placeMatches.length + dishMatches.length > 0

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogPortal>
        <DialogOverlay />
        <DialogPrimitive.Content
          aria-describedby={undefined}
          className={cn(
            "fixed left-1/2 top-[12vh] z-50",
            "w-[calc(100%-1.5rem)] max-w-2xl -translate-x-1/2",
            "overflow-hidden rounded-2xl bg-popover text-popover-foreground",
            "ring-1 ring-border/60 shadow-2xl outline-none",
            "data-open:animate-in data-open:fade-in-0 data-open:slide-in-from-top-4 duration-200"
          )}
        >
          {/* a11y title — visually hidden */}
          <DialogTitle className="sr-only">Search Mikrochop</DialogTitle>
          <DialogDescription className="sr-only">
            Search for places, dishes and more.
          </DialogDescription>

          <CommandPrimitive
            // We do our own filtering — disable cmdk's substring matcher
            // so our pre-filtered groups render as-is.
            shouldFilter={false}
          >
            {/* ── Input row ───────────────────────────────────── */}
            <div className="flex items-center gap-3 border-b border-border px-4 h-14">
              <SearchIcon size={18} strokeWidth={2.25} className="shrink-0 text-muted-foreground" />
              <CommandPrimitive.Input
                value={query}
                onValueChange={setQuery}
                placeholder="Search dishes, places ..."
                className="flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label="Clear"
                  className="flex h-6 w-6 items-center justify-center rounded-md text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors"
                >
                  <X size={14} strokeWidth={2.5} />
                </button>
              )}
              <button
                type="button"
                onClick={() => onOpenChange(false)}
                aria-label="Close (esc)"
                className="inline-flex h-6 items-center justify-center rounded-md border border-border bg-secondary px-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground hover:bg-foreground/5 hover:text-foreground transition-colors"
              >
                ESC
              </button>
            </div>

            {/* ── Results ─────────────────────────────────────── */}
            <CommandPrimitive.List className="max-h-[60vh] overflow-y-auto px-1 py-2">
              {/* Empty state — no query */}
              {!q && (
                <>
                  <SectionHeading>Trending searches</SectionHeading>
                  <CommandPrimitive.Group>
                    {TRENDING_QUERIES.map((t) => (
                      <Row
                        key={t}
                        value={`trending-${t}`}
                        onSelect={() => setQuery(t)}
                        icon={<TrendingUp size={14} strokeWidth={2.25} className="text-muted-foreground" />}
                        title={t}
                      />
                    ))}
                  </CommandPrimitive.Group>

                  <Divider />

                  <SectionHeading>Browse</SectionHeading>
                  <CommandPrimitive.Group>
                    {QUICK_CATEGORIES.map((c) => {
                      const Icon = c.icon
                      return (
                        <Row
                          key={c.id}
                          value={`browse-${c.id}`}
                          onSelect={() => navigate(`/places?filter=${c.id}`)}
                          icon={<Icon size={14} strokeWidth={2.25} className="text-muted-foreground" />}
                          title={c.label}
                        />
                      )
                    })}
                  </CommandPrimitive.Group>
                </>
              )}

              {/* No results state */}
              {q && !hasResults && (
                <CommandPrimitive.Empty className="px-4 py-10 text-center">
                  <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-secondary">
                    <SearchIcon size={18} strokeWidth={1.75} className="text-foreground/60" />
                  </div>
                  <p className="text-sm font-semibold text-foreground">
                    Nothing matches "{query}"
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Try a different spelling or check trending searches.
                  </p>
                </CommandPrimitive.Empty>
              )}

              {/* Places */}
              {q && placeMatches.length > 0 && (
                <>
                  <SectionHeading>Places ({placeMatches.length})</SectionHeading>
                  <CommandPrimitive.Group>
                    {placeMatches.map((p) => (
                      <Row
                        key={`place-${p.id}`}
                        value={`place-${p.id}-${p.name}`}
                        onSelect={() => navigate(`/places/${p.id}`)}
                        thumbnail={p.image}
                        title={p.name}
                        subtitle={`${p.type} · ${p.cuisine.slice(0, 2).join(" · ")} · ★ ${p.rating}`}
                        tail={<MapPin size={12} strokeWidth={2.25} className="text-muted-foreground/70" />}
                      />
                    ))}
                  </CommandPrimitive.Group>
                </>
              )}

              {/* Dishes */}
              {q && dishMatches.length > 0 && (
                <>
                  {placeMatches.length > 0 && <Divider />}
                  <SectionHeading>Dishes ({dishMatches.length})</SectionHeading>
                  <CommandPrimitive.Group>
                    {dishMatches.map((d) => (
                      <Row
                        key={`dish-${d.id}`}
                        value={`dish-${d.id}-${d.name}`}
                        onSelect={() => navigate(`/dishes/${d.id}`)}
                        thumbnail={d.image}
                        title={d.name}
                        subtitle={`${d.placeName} · ₦${d.price.toLocaleString()}`}
                        tail={<ChefHat size={12} strokeWidth={2.25} className="text-muted-foreground/70" />}
                      />
                    ))}
                  </CommandPrimitive.Group>
                </>
              )}

              {/* See all results */}
              {q && hasResults && (
                <>
                  <Divider />
                  <CommandPrimitive.Group>
                    <Row
                      value="__see-all"
                      onSelect={seeAllResults}
                      icon={<SearchIcon size={14} strokeWidth={2.25} className="text-foreground" />}
                      title={`See all results for "${query}"`}
                      tail={<ArrowRight size={13} strokeWidth={2.5} className="text-muted-foreground" />}
                      emphasize
                    />
                  </CommandPrimitive.Group>
                </>
              )}
            </CommandPrimitive.List>

            {/* ── Footer with keyboard hints ──────────────────── */}
            <div className="flex items-center gap-4 border-t border-border bg-secondary/40 px-4 py-2.5">
              <KbdHint keys={["↑", "↓"]} label="Navigate" />
              <KbdHint keys={[<CornerDownLeft key="enter" size={9} strokeWidth={2.5} />]} label="Open" />
              <KbdHint keys={["esc"]} label="Close" />
              <span className="ml-auto text-[10.5px] text-muted-foreground/70">
                Powered by Mikrochop
              </span>
            </div>
          </CommandPrimitive>
        </DialogPrimitive.Content>
      </DialogPortal>
    </Dialog>
  )
}

// ── Subcomponents ───────────────────────────────────────────────────

function SectionHeading({ children }: { children: React.ReactNode }) {
  return (
    <p className="px-3 pt-3 pb-1.5 text-[10.5px] font-semibold uppercase tracking-wider text-muted-foreground">
      {children}
    </p>
  )
}

function Divider() {
  return <div className="my-1.5 h-px bg-border/60 mx-2" />
}

function Row({
  value,
  onSelect,
  icon,
  thumbnail,
  title,
  subtitle,
  tail,
  emphasize,
}: {
  value: string
  onSelect: () => void
  icon?: React.ReactNode
  thumbnail?: string
  title: string
  subtitle?: string
  tail?: React.ReactNode
  emphasize?: boolean
}) {
  return (
    <CommandPrimitive.Item
      value={value}
      onSelect={onSelect}
      className={cn(
        "group/row mx-1 flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5",
        "outline-none transition-colors duration-100",
        "data-selected:bg-secondary"
      )}
    >
      {/* Leading icon or thumbnail */}
      {thumbnail ? (
        <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded-md bg-muted">
          <img src={thumbnail} alt="" className="h-full w-full object-cover" />
        </div>
      ) : (
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-secondary ring-1 ring-inset ring-border/40 group-data-selected/row:bg-background">
          {icon}
        </div>
      )}

      {/* Title + optional subtitle */}
      <div className="min-w-0 flex-1">
        <p
          className={cn(
            "truncate text-sm leading-tight",
            emphasize ? "font-bold text-foreground" : "font-semibold text-foreground"
          )}
        >
          {title}
        </p>
        {subtitle && (
          <p className="mt-0.5 truncate text-[11px] text-muted-foreground">{subtitle}</p>
        )}
      </div>

      {/* Tail icon / chevron */}
      {tail && <div className="shrink-0">{tail}</div>}
    </CommandPrimitive.Item>
  )
}

function KbdHint({
  keys,
  label,
}: {
  keys: (string | React.ReactNode)[]
  label: string
}) {
  return (
    <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
      <span className="flex items-center gap-0.5">
        {keys.map((k, i) => (
          <kbd
            key={i}
            className="inline-flex h-5 min-w-5 items-center justify-center rounded-md border border-border bg-popover px-1 font-mono text-[10px] text-foreground/70"
          >
            {k}
          </kbd>
        ))}
      </span>
      <span>{label}</span>
    </div>
  )
}
