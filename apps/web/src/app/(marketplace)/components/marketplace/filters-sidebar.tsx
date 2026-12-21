"use client"

import { createContext, useContext, useMemo, useState, type ReactNode } from "react"
import { Slider } from "@/components/ui/slider"
import { Button } from "@/components/ui/button"
import {
  SlidersHorizontal,
  Star,
  Clock,
  ChevronDown,
  RotateCcw,
  Utensils,
  ShoppingBag,
} from "lucide-react"
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import { cn } from "@/lib/utils"

const categoryOptions = [
  { id: "rice", label: "Rice", emoji: "🍚" },
  { id: "swallow", label: "Swallow", emoji: "🥣" },
  { id: "soups", label: "Soups", emoji: "🍲" },
  { id: "grills", label: "Grills", emoji: "🍖" },
  { id: "suya", label: "Suya", emoji: "🍢" },
  { id: "breakfast", label: "Breakfast", emoji: "🍳" },
  { id: "pizza", label: "Pizza", emoji: "🍕" },
  { id: "burgers", label: "Burgers", emoji: "🍔" },
  { id: "pasta", label: "Pasta", emoji: "🍝" },
  { id: "salads", label: "Salads", emoji: "🥗" },
  { id: "seafood", label: "Seafood", emoji: "🍤" },
  { id: "drinks", label: "Drinks", emoji: "🥤" },
  { id: "coffee", label: "Coffee", emoji: "☕" },
  { id: "desserts", label: "Desserts", emoji: "🍰" },
]

const cuisineTypes = [
  { id: "nigerian", label: "Nigerian", emoji: "🇳🇬" },
  { id: "continental", label: "Continental", emoji: "🍽️" },
  { id: "chinese", label: "Chinese", emoji: "🥡" },
  { id: "indian", label: "Indian", emoji: "🍛" },
  { id: "italian", label: "Italian", emoji: "🍝" },
  { id: "fast-food", label: "Fast Food", emoji: "🍔" },
  { id: "healthy", label: "Healthy", emoji: "🥗" },
]

const dietaryOptions = [
  { id: "vegetarian", label: "Vegetarian" },
  { id: "vegan", label: "Vegan" },
  { id: "halal", label: "Halal" },
  { id: "gluten-free", label: "Gluten-Free" },
  { id: "keto", label: "Keto" },
]

const sortOptions = [
  { id: "recommended", label: "Recommended" },
  { id: "top-rated", label: "Top Rated" },
  { id: "fastest", label: "Fastest" },
  { id: "nearest", label: "Nearest" },
]

const fulfillmentOptions = [
  { id: "dine-in" as const, label: "Dine-in", icon: Utensils },
  { id: "takeaway" as const, label: "Takeaway", icon: ShoppingBag },
]

const readyTimes = [
  { id: "any", label: "Any" },
  { id: "under-30", label: "Under 30 min" },
  { id: "30-60", label: "30 – 60 min" },
  { id: "60-plus", label: "60+ min" },
]

const pricePresets = [
  { id: "under-2k", label: "Under ₦2k", range: [0, 2000] as [number, number] },
  { id: "2k-5k", label: "₦2k – 5k", range: [2000, 5000] as [number, number] },
  { id: "5k-10k", label: "₦5k – 10k", range: [5000, 10000] as [number, number] },
  { id: "10k-plus", label: "₦10k+", range: [10000, 20000] as [number, number] },
]

// ─── Reusable subcomponents ──────────────────────────────────────────

function FilterSection({
  title,
  count,
  defaultOpen = true,
  children,
}: {
  title: string
  count?: number
  defaultOpen?: boolean
  children: React.ReactNode
}) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <div className="border-b border-border/60 pb-4">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between py-2 text-left"
      >
        <div className="flex items-center gap-2">
          <span className="text-[13px] font-semibold tracking-tight text-foreground">
            {title}
          </span>
          {count !== undefined && count > 0 && (
            <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-foreground px-1.5 text-[10px] font-bold text-background">
              {count}
            </span>
          )}
        </div>
        <ChevronDown
          size={14}
          className={cn(
            "text-muted-foreground transition-transform duration-200",
            open ? "rotate-180" : "rotate-0"
          )}
        />
      </button>
      <div
        className={cn(
          "overflow-hidden transition-all duration-200 ease-out",
          open ? "mt-2 max-h-150 opacity-100" : "max-h-0 opacity-0"
        )}
      >
        {children}
      </div>
    </div>
  )
}

function Chip({
  active,
  children,
  onClick,
}: {
  active: boolean
  children: React.ReactNode
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-medium",
        "transition-all duration-150 ease-out outline-none",
        "focus-visible:ring-2 focus-visible:ring-foreground/30",
        active
          ? "bg-primary text-primary-foreground shadow-[0_2px_5px_-1px_rgba(0,0,0,0.2),inset_0_1px_0_rgba(255,255,255,0.1)]"
          : "bg-secondary text-foreground/70 hover:bg-secondary/70 hover:text-foreground ring-1 ring-inset ring-border/40"
      )}
    >
      {children}
    </button>
  )
}

// ─── Filter state context ────────────────────────────────────────────
// Lifted out of FilterContent so the Apply button can render outside the
// scrollable container (and still share state with the sections inside it).

interface FilterStateValue {
  sort: string
  setSort: (v: string) => void
  priceRange: [number, number]
  setPriceRange: (v: [number, number]) => void
  activePreset: string | null
  setActivePreset: (v: string | null) => void
  rating: number | null
  setRating: (v: number | null) => void
  hoverRating: number | null
  setHoverRating: (v: number | null) => void
  deliveryTime: string
  setDeliveryTime: (v: string) => void
  selectedFulfillment: string[]
  setSelectedFulfillment: React.Dispatch<React.SetStateAction<string[]>>
  selectedCategories: string[]
  setSelectedCategories: React.Dispatch<React.SetStateAction<string[]>>
  selectedCuisines: string[]
  setSelectedCuisines: React.Dispatch<React.SetStateAction<string[]>>
  selectedDietary: string[]
  setSelectedDietary: React.Dispatch<React.SetStateAction<string[]>>
  totalFilters: number
  reset: () => void
}

const FilterStateContext = createContext<FilterStateValue | null>(null)

function useFilterState(): FilterStateValue {
  const ctx = useContext(FilterStateContext)
  if (!ctx) throw new Error("useFilterState must be inside FiltersProvider")
  return ctx
}

/** Read filter state from anywhere inside the FiltersSidebar tree */
export function useFilters(): FilterStateValue {
  const ctx = useContext(FilterStateContext)
  if (!ctx) throw new Error("useFilters must be inside FiltersSidebar")
  return ctx
}

export function FiltersProvider({ children }: { children: ReactNode }) {
  const [sort, setSort] = useState("recommended")
  const [priceRange, setPriceRange] = useState<[number, number]>([0, 20000])
  const [activePreset, setActivePreset] = useState<string | null>(null)
  const [rating, setRating] = useState<number | null>(null)
  const [hoverRating, setHoverRating] = useState<number | null>(null)
  const [deliveryTime, setDeliveryTime] = useState("any")
  const [selectedFulfillment, setSelectedFulfillment] = useState<string[]>([])
  const [selectedCategories, setSelectedCategories] = useState<string[]>([])
  const [selectedCuisines, setSelectedCuisines] = useState<string[]>([])
  const [selectedDietary, setSelectedDietary] = useState<string[]>([])

  const totalFilters = useMemo(() => {
    let n = 0
    if (sort !== "recommended") n++
    if (priceRange[0] !== 0 || priceRange[1] !== 20000) n++
    if (rating !== null) n++
    if (deliveryTime !== "any") n++
    n += selectedFulfillment.length
    n += selectedCategories.length
    n += selectedCuisines.length
    n += selectedDietary.length
    return n
  }, [sort, priceRange, rating, deliveryTime, selectedFulfillment, selectedCategories, selectedCuisines, selectedDietary])

  const reset = () => {
    setSort("recommended")
    setPriceRange([0, 20000])
    setActivePreset(null)
    setRating(null)
    setDeliveryTime("any")
    setSelectedFulfillment([])
    setSelectedCategories([])
    setSelectedCuisines([])
    setSelectedDietary([])
  }

  const value: FilterStateValue = {
    sort, setSort,
    priceRange, setPriceRange,
    activePreset, setActivePreset,
    rating, setRating,
    hoverRating, setHoverRating,
    deliveryTime, setDeliveryTime,
    selectedFulfillment, setSelectedFulfillment,
    selectedCategories, setSelectedCategories,
    selectedCuisines, setSelectedCuisines,
    selectedDietary, setSelectedDietary,
    totalFilters, reset,
  }

  return (
    <FilterStateContext.Provider value={value}>
      {children}
    </FilterStateContext.Provider>
  )
}

// ─── Main filter content ─────────────────────────────────────────────

function FilterContent() {
  const {
    sort, setSort,
    priceRange, setPriceRange,
    activePreset, setActivePreset,
    rating, setRating,
    hoverRating, setHoverRating,
    deliveryTime, setDeliveryTime,
    selectedFulfillment, setSelectedFulfillment,
    selectedCategories, setSelectedCategories,
    selectedCuisines, setSelectedCuisines,
    selectedDietary, setSelectedDietary,
    totalFilters,
    reset,
  } = useFilterState()

  const toggleFulfillment = (id: string) =>
    setSelectedFulfillment((prev) =>
      prev.includes(id) ? prev.filter((f) => f !== id) : [...prev, id]
    )

  const toggleCategory = (id: string) =>
    setSelectedCategories((prev) =>
      prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id]
    )

  const toggleCuisine = (id: string) =>
    setSelectedCuisines((prev) =>
      prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id]
    )

  const toggleDietary = (id: string) =>
    setSelectedDietary((prev) =>
      prev.includes(id) ? prev.filter((d) => d !== id) : [...prev, id]
    )

  const applyPreset = (preset: typeof pricePresets[number]) => {
    setActivePreset(preset.id)
    setPriceRange(preset.range)
  }

  return (
    <div className="flex h-full flex-col">
      {/* ── Header ── */}
      <div className="flex items-center justify-between pb-3">
        <div className="flex items-center gap-2">
          <h2 className="text-base font-bold tracking-tight text-foreground">
            Filters
          </h2>
          {totalFilters > 0 && (
            <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-foreground px-1.5 text-[10px] font-bold text-background">
              {totalFilters}
            </span>
          )}
        </div>
        {totalFilters > 0 && (
          <button
            type="button"
            onClick={reset}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground hover:text-foreground transition-colors"
          >
            <RotateCcw size={11} />
            Reset
          </button>
        )}
      </div>

      {/* ── Sections ── */}
      <div className="space-y-1 flex-1">
        {/* Sort by */}
        <FilterSection title="Sort by">
          <div className="flex flex-wrap gap-1.5 pt-1">
            {sortOptions.map((o) => (
              <Chip key={o.id} active={sort === o.id} onClick={() => setSort(o.id)}>
                {o.label}
              </Chip>
            ))}
          </div>
        </FilterSection>

        {/* Order type / fulfillment */}
        <FilterSection title="Order type" count={selectedFulfillment.length}>
          <div className="flex flex-wrap gap-1.5 pt-1">
            {fulfillmentOptions.map((f) => {
              const Icon = f.icon
              return (
                <Chip
                  key={f.id}
                  active={selectedFulfillment.includes(f.id)}
                  onClick={() => toggleFulfillment(f.id)}
                >
                  <Icon size={11} strokeWidth={2.25} />
                  {f.label}
                </Chip>
              )
            })}
          </div>
        </FilterSection>

        {/* Price range */}
        <FilterSection title="Price range">
          <div className="space-y-3 pt-2">
            <div className="flex flex-wrap gap-1.5">
              {pricePresets.map((p) => (
                <Chip
                  key={p.id}
                  active={activePreset === p.id}
                  onClick={() => applyPreset(p)}
                >
                  {p.label}
                </Chip>
              ))}
            </div>
            <div className="pt-1">
              <Slider
                value={priceRange}
                onValueChange={(v) => {
                  setPriceRange(v as [number, number])
                  setActivePreset(null)
                }}
                min={0}
                max={20000}
                step={500}
                className="w-full"
              />
              <div className="mt-2 flex items-center justify-between text-[11px] text-muted-foreground">
                <span className="font-medium text-foreground">
                  ₦{priceRange[0].toLocaleString()}
                </span>
                <span className="text-muted-foreground/60">—</span>
                <span className="font-medium text-foreground">
                  ₦{priceRange[1].toLocaleString()}
                </span>
              </div>
            </div>
          </div>
        </FilterSection>

        {/* Rating — interactive star selector */}
        <FilterSection title="Minimum rating" count={rating !== null ? 1 : 0}>
          <div className="pt-1">
            <div
              className="flex items-center gap-1"
              onMouseLeave={() => setHoverRating(null)}
            >
              {[1, 2, 3, 4, 5].map((star) => {
                const visualRating = hoverRating ?? rating ?? 0
                const filled = star <= visualRating
                return (
                  <button
                    key={star}
                    type="button"
                    onClick={() =>
                      setRating(rating === star ? null : star)
                    }
                    onMouseEnter={() => setHoverRating(star)}
                    aria-label={`${star} star${star === 1 ? "" : "s"} and up`}
                    className={cn(
                      "flex h-9 w-9 items-center justify-center rounded-lg transition-all duration-150",
                      "hover:bg-primary/5 active:scale-90"
                    )}
                  >
                    <Star
                      size={20}
                      strokeWidth={1.75}
                      className={cn(
                        "transition-all duration-150",
                        filled
                          ? "fill-foreground text-foreground drop-shadow-[0_1px_2px_rgba(0,0,0,0.15)]"
                          : "fill-secondary text-border"
                      )}
                    />
                  </button>
                )
              })}
            </div>
            <div className="mt-2 flex items-center justify-between">
              <p className="text-[11px] text-muted-foreground">
                {rating === null
                  ? "Tap a star to filter"
                  : `${rating}.0 stars & up`}
              </p>
              {rating !== null && (
                <button
                  type="button"
                  onClick={() => setRating(null)}
                  className="text-[11px] font-medium text-muted-foreground hover:text-foreground transition-colors"
                >
                  Clear
                </button>
              )}
            </div>
          </div>
        </FilterSection>

        {/* Ready time */}
        <FilterSection title="Ready time">
          <div className="flex flex-wrap gap-1.5 pt-1">
            {readyTimes.map((d) => (
              <Chip
                key={d.id}
                active={deliveryTime === d.id}
                onClick={() => setDeliveryTime(d.id)}
              >
                <Clock size={11} />
                {d.label}
              </Chip>
            ))}
          </div>
        </FilterSection>

        {/* Categories — food types */}
        <FilterSection title="Categories" count={selectedCategories.length}>
          <div className="flex flex-wrap gap-1.5 pt-1">
            {categoryOptions.map((c) => (
              <Chip
                key={c.id}
                active={selectedCategories.includes(c.id)}
                onClick={() => toggleCategory(c.id)}
              >
                <span className="text-[13px] leading-none">{c.emoji}</span>
                {c.label}
              </Chip>
            ))}
          </div>
        </FilterSection>

        {/* Cuisines */}
        <FilterSection title="Cuisine" count={selectedCuisines.length}>
          <div className="flex flex-wrap gap-1.5 pt-1">
            {cuisineTypes.map((c) => (
              <Chip
                key={c.id}
                active={selectedCuisines.includes(c.id)}
                onClick={() => toggleCuisine(c.id)}
              >
                <span className="text-[13px] leading-none">{c.emoji}</span>
                {c.label}
              </Chip>
            ))}
          </div>
        </FilterSection>

        {/* Dietary */}
        <FilterSection title="Dietary" count={selectedDietary.length}>
          <div className="flex flex-wrap gap-1.5 pt-1">
            {dietaryOptions.map((d) => (
              <Chip
                key={d.id}
                active={selectedDietary.includes(d.id)}
                onClick={() => toggleDietary(d.id)}
              >
                {d.label}
              </Chip>
            ))}
          </div>
        </FilterSection>
      </div>

    </div>
  )
}

// ─── Mobile apply CTA — closes the sheet ─────────────────────────

function MobileApplyCTA() {
  const { totalFilters, reset } = useFilterState()
  return (
    <div className="flex gap-2">
      {totalFilters > 0 && (
        <button
          type="button"
          onClick={reset}
          className="flex h-10 items-center justify-center gap-1 rounded-full border border-border/60 px-3 text-[12px] font-medium text-muted-foreground hover:text-foreground transition-colors"
        >
          <RotateCcw size={11} />
          Reset
        </button>
      )}
      <SheetClose asChild>
        <button
          type="button"
          className={cn(
            "flex flex-1 items-center justify-center gap-1.5 h-10 rounded-full font-semibold text-[13px]",
            "transition-all duration-150 active:scale-[0.98]",
            "bg-foreground text-background hover:bg-foreground/85",
          )}
        >
          {totalFilters === 0 ? "Close" : (
            <>
              Show results
              <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-background/15 px-1.5 text-[10px] font-bold tabular-nums">
                {totalFilters}
              </span>
            </>
          )}
        </button>
      </SheetClose>
    </div>
  )
}

// ─── Public component ────────────────────────────────────────────────

export function FiltersSidebar() {
  return (
    <>
      {/* Desktop sidebar — filters apply live, no apply button needed */}
      <aside className="hidden lg:block w-64 shrink-0 pt-6 md:pt-8">
        <div className="sticky top-20 flex max-h-[calc(100vh-6rem)] flex-col overflow-hidden rounded-2xl border border-border/60 bg-secondary shadow-[0_2px_8px_-4px_rgba(0,0,0,0.06)]">
          <div className="mt-2 flex-1 overflow-y-auto thin-scrollbar pl-4 pr-3 pb-4">
            <FilterContent />
          </div>
        </div>
      </aside>

      {/* Mobile filter sheet — close button applies and dismisses */}
      <Sheet>
        <SheetTrigger asChild>
          <Button
            variant="outline"
            size="sm"
            className="lg:hidden"
            suppressHydrationWarning
          >
            <SlidersHorizontal className="mr-2 h-3.5 w-3.5" />
            Filters
          </Button>
        </SheetTrigger>
        <SheetContent side="left" className="w-[320px] p-0">
          <SheetHeader className="sr-only">
            <SheetTitle>Filters</SheetTitle>
          </SheetHeader>
          <div className="flex h-full flex-col">
            <div className="mt-2 flex-1 overflow-y-auto thin-scrollbar pl-4 pr-3 pb-3">
              <FilterContent />
            </div>
            <div className="border-t border-border/60 bg-secondary px-4 py-3">
              <MobileApplyCTA />
            </div>
          </div>
        </SheetContent>
      </Sheet>
    </>
  )
}
