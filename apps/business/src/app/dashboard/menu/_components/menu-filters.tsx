"use client";

import { useState } from "react";
import {
  Layers3,
  X,
  RefreshCw,
  Check,
  ChevronDown,
  LayoutGrid,
  List,
  ArrowUpDown,
  Leaf,
  SlidersHorizontal,
  Timer,
  Moon,
  Shield,
  Wheat,
  AlertTriangle,
  Flame,
  Tag,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";

// ── Types ──────────────────────────────────────────────────────────────────
export type StatusFilter =
  | "all"
  | "available"
  | "out_of_stock"
  | "seasonal"
  | "featured";
export type SortOption =
  | "name-asc"
  | "name-desc"
  | "price-asc"
  | "price-desc"
  | "availability";
export type ViewMode = "grid" | "list";

// ── Constants ──────────────────────────────────────────────────────────────
const STATUS_TABS: { value: StatusFilter; label: string; dot?: string }[] = [
  { value: "all", label: "All items" },
  { value: "available", label: "Available" },
  { value: "out_of_stock", label: "Out of stock" },
  { value: "seasonal", label: "Seasonal" },
  { value: "featured", label: "Featured" },
];

const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: "name-asc", label: "Name (A-Z)" },
  { value: "name-desc", label: "Name (Z-A)" },
  { value: "price-asc", label: "Price: Low to High" },
  { value: "price-desc", label: "Price: High to Low" },
  { value: "availability", label: "Availability" },
];

const DIETARY_FLAGS: { key: string; label: string; Icon: LucideIcon }[] = [
  { key: "vegetarian",  label: "Vegetarian",  Icon: Leaf   },
  { key: "vegan",       label: "Vegan",       Icon: Leaf   },
  { key: "gluten-free", label: "Gluten-Free", Icon: Wheat  },
  { key: "halal",       label: "Halal",       Icon: Moon   },
  { key: "kosher",      label: "Kosher",      Icon: Shield },
];

const COMMON_ALLERGENS = [
  "Nuts", "Peanuts", "Dairy", "Eggs", "Wheat",
  "Soy", "Fish", "Shellfish", "Sesame", "Sulphites",
];

export type PrepTimeFilter = "all" | "quick" | "standard" | "slow";

const PREP_TIME_OPTIONS: { value: PrepTimeFilter; label: string }[] = [
  { value: "all",      label: "Any time" },
  { value: "quick",    label: "Under 15 min" },
  { value: "standard", label: "15 – 30 min" },
  { value: "slow",     label: "Over 30 min" },
];

// ── Status Tabs ────────────────────────────────────────────────────────────
export function StatusTabs({
  value,
  onChange,
}: {
  value: StatusFilter;
  onChange: (v: StatusFilter) => void;
}) {
  return (
    <div className="border-b border-border-subtle">
      <div className="flex items-center overflow-x-auto [&::-webkit-scrollbar]:hidden">
        {STATUS_TABS.map((tab) => (
          <button
            key={tab.value}
            onClick={() => onChange(tab.value)}
            className={cn(
              "relative h-10 px-4 whitespace-nowrap text-[12.5px] font-semibold transition-colors flex items-center gap-2 shrink-0",
              value === tab.value
                ? "text-text-primary"
                : "text-text-tertiary hover:text-text-primary",
            )}
          >
            {tab.label}
            {value === tab.value && (
              <span className="absolute -bottom-px left-3 right-3 h-0.5 rounded-full bg-growth" />
            )}
          </button>
        ))}
      </div>
    </div>
  );
}

// ── Category Dropdown ──────────────────────────────────────────────────────
export function CategoryDropdown({
  value,
  options,
  onChange,
}: {
  value: string;
  options: { value: string; label: string; count?: number }[];
  onChange: (v: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const selected = options.find((o) => o.value === value);
  const isFiltered = value !== "all";

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className={cn(
            "h-9 rounded-xl gap-2 border-border-subtle bg-card text-text-secondary hover:bg-hover hover:text-text-primary whitespace-nowrap",
            isFiltered &&
              "border-text-primary/40 bg-card text-text-primary hover:bg-hover",
          )}
        >
          <Layers3
            size={13}
            className={isFiltered ? "text-text-primary" : "text-text-tertiary"}
          />
          <span className="font-bold max-w-25 truncate text-[12px]">
            {selected?.label ?? "All categories"}
          </span>
          <ChevronDown
            size={12}
            className={cn(
              "text-text-tertiary transition-transform opacity-80",
              open && "rotate-180",
            )}
          />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        sideOffset={6}
        className="w-60 p-0 rounded-xl bg-elevated shadow-[0_12px_32px_-8px_rgba(0,0,0,0.25)] ring-1 ring-border-subtle overflow-hidden"
      >
        <Command className="bg-transparent">
          <CommandInput
            placeholder="Search categories…"
            className="h-9 text-[13px] border-none focus:ring-0"
          />
          <CommandList className="max-h-64">
            <CommandEmpty className="py-4 text-center text-[12px] text-text-tertiary">
              No categories found.
            </CommandEmpty>
            <CommandGroup>
              {options.map((opt) => (
                <CommandItem
                  key={opt.value}
                  value={opt.label}
                  onSelect={() => {
                    onChange(opt.value);
                    setOpen(false);
                  }}
                  className={cn(
                    "gap-2.5 rounded-lg mx-1.5 my-0.5 text-xs cursor-pointer",
                    value === opt.value
                      ? "bg-sunken text-text-primary font-semibold"
                      : "text-text-secondary hover:bg-hover hover:text-text-primary",
                  )}
                >
                  <div
                    className={cn(
                      "w-4 h-4 rounded-md border flex items-center justify-center shrink-0 transition-all",
                      value === opt.value
                        ? "border-text-primary bg-primary"
                        : "border-border-subtle",
                    )}
                  >
                    {value === opt.value && (
                      <Check
                        size={10}
                        className="text-primary-foreground"
                        strokeWidth={3}
                      />
                    )}
                  </div>
                  <span className="flex-1 truncate">{opt.label}</span>
                  {opt.count !== undefined && (
                    <span className="text-[10px] text-text-disabled tabular-nums ml-auto">
                      {opt.count}
                    </span>
                  )}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
          {isFiltered && (
            <>
              <CommandSeparator className="bg-border" />
              <div className="p-1.5">
                <Button
                  variant="ghost"
                  size="sm"
                  className="w-full text-text-tertiary hover:text-text-primary hover:bg-hover rounded-lg"
                  onClick={() => {
                    onChange("all");
                    setOpen(false);
                  }}
                >
                  <X size={11} /> Clear filter
                </Button>
              </div>
            </>
          )}
        </Command>
      </PopoverContent>
    </Popover>
  );
}

// ── Sort Dropdown ──────────────────────────────────────────────────────────
export function SortDropdown({
  value,
  onChange,
}: {
  value: SortOption;
  onChange: (v: SortOption) => void;
}) {
  const [open, setOpen] = useState(false);
  const current = SORT_OPTIONS.find((o) => o.value === value);
  const isCustom = value !== "name-asc";

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className={cn(
            "h-9 rounded-xl gap-2 border-border-subtle bg-card text-text-secondary hover:bg-hover hover:text-text-primary whitespace-nowrap",
            isCustom &&
              "border-text-primary/40 bg-card text-text-primary hover:bg-hover",
          )}
        >
          <ArrowUpDown
            size={13}
            className={isCustom ? "text-text-primary" : "text-text-tertiary"}
          />
          <span className="font-bold text-[12px] hidden sm:inline">
            {current?.label ?? "Sort"}
          </span>
          <ChevronDown
            size={12}
            className={cn(
              "text-text-tertiary transition-transform opacity-80",
              open && "rotate-180",
            )}
          />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        sideOffset={6}
        className="w-52 p-0 rounded-xl bg-elevated shadow-[0_12px_32px_-8px_rgba(0,0,0,0.25)] ring-1 ring-border-subtle overflow-hidden"
      >
        <Command className="bg-transparent">
          <div className="px-3 pt-3 pb-1.5">
            <p className="text-[10px] font-bold text-text-disabled uppercase tracking-[0.18em]">
              Sort by
            </p>
          </div>
          <CommandList>
            <CommandGroup>
              {SORT_OPTIONS.map((opt) => (
                <CommandItem
                  key={opt.value}
                  value={opt.label}
                  onSelect={() => {
                    onChange(opt.value);
                    setOpen(false);
                  }}
                  className={cn(
                    "gap-2.5 rounded-lg mx-1.5 my-0.5 text-xs cursor-pointer",
                    value === opt.value
                      ? "bg-sunken text-text-primary font-semibold"
                      : "text-text-secondary hover:bg-hover hover:text-text-primary",
                  )}
                >
                  <div
                    className={cn(
                      "w-4 h-4 rounded-md border flex items-center justify-center shrink-0 transition-all",
                      value === opt.value
                        ? "border-text-primary bg-primary"
                        : "border-border-subtle",
                    )}
                  >
                    {value === opt.value && (
                      <Check
                        size={10}
                        className="text-primary-foreground"
                        strokeWidth={3}
                      />
                    )}
                  </div>
                  <span className="flex-1">{opt.label}</span>
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

// ── Status Dropdown ────────────────────────────────────────────────────────
export function StatusDropdown({
  value,
  onChange,
}: {
  value: StatusFilter;
  onChange: (v: StatusFilter) => void;
}) {
  const [open, setOpen] = useState(false);
  const current = STATUS_TABS.find((o) => o.value === value);
  const isFiltered = value !== "all";

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className={cn(
            "h-9 rounded-xl gap-2 border-border-subtle bg-card text-text-secondary hover:bg-hover hover:text-text-primary whitespace-nowrap",
            isFiltered &&
              "border-text-primary/40 bg-card text-text-primary hover:bg-hover",
          )}
        >
          {isFiltered && current?.dot ? (
            <span className={cn("w-1.5 h-1.5 rounded-full shrink-0", current.dot)} />
          ) : (
            <SlidersHorizontal size={13} className="text-text-tertiary" />
          )}
          <span className="font-bold text-[12px]">
            {isFiltered ? (current?.label ?? "Status") : "Status"}
          </span>
          <ChevronDown
            size={12}
            className={cn(
              "text-text-tertiary transition-transform opacity-80",
              open && "rotate-180",
            )}
          />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        sideOffset={6}
        className="w-52 p-0 rounded-xl bg-elevated shadow-[0_12px_32px_-8px_rgba(0,0,0,0.25)] ring-1 ring-border-subtle overflow-hidden"
      >
        <Command className="bg-transparent">
          <div className="px-3 pt-3 pb-1.5">
            <p className="text-[10px] font-bold text-text-disabled uppercase tracking-[0.18em]">
              Filter by status
            </p>
          </div>
          <CommandList>
            <CommandGroup>
              {STATUS_TABS.map((opt) => (
                <CommandItem
                  key={opt.value}
                  value={opt.label}
                  onSelect={() => {
                    onChange(opt.value);
                    setOpen(false);
                  }}
                  className={cn(
                    "gap-2.5 rounded-lg mx-1.5 my-0.5 text-xs cursor-pointer",
                    value === opt.value
                      ? "bg-sunken text-text-primary font-semibold"
                      : "text-text-secondary hover:bg-hover hover:text-text-primary",
                  )}
                >
                  <div
                    className={cn(
                      "w-4 h-4 rounded-md border flex items-center justify-center shrink-0 transition-all",
                      value === opt.value
                        ? "border-text-primary bg-primary"
                        : "border-border-subtle",
                    )}
                  >
                    {value === opt.value && (
                      <Check
                        size={10}
                        className="text-primary-foreground"
                        strokeWidth={3}
                      />
                    )}
                  </div>
                  {opt.dot && (
                    <span className={cn("w-1.5 h-1.5 rounded-full shrink-0", opt.dot)} />
                  )}
                  <span className="flex-1">{opt.label}</span>
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
          {isFiltered && (
            <>
              <CommandSeparator className="bg-border" />
              <div className="p-1.5">
                <Button
                  variant="ghost"
                  size="sm"
                  className="w-full text-text-tertiary hover:text-text-primary hover:bg-hover rounded-lg"
                  onClick={() => {
                    onChange("all");
                    setOpen(false);
                  }}
                >
                  <X size={11} /> Clear filter
                </Button>
              </div>
            </>
          )}
        </Command>
      </PopoverContent>
    </Popover>
  );
}

// ── Dietary / Allergen Dropdown ────────────────────────────────────────────
export function DietaryDropdown({
  value,
  onChange,
}: {
  value: string[];
  onChange: (v: string[]) => void;
}) {
  const [open, setOpen] = useState(false);
  const isFiltered = value.length > 0;
  const toggle = (key: string) =>
    onChange(
      value.includes(key) ? value.filter((v) => v !== key) : [...value, key],
    );

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className={cn(
            "h-9 rounded-xl gap-2 border-border-subtle bg-card text-text-secondary hover:bg-hover hover:text-text-primary whitespace-nowrap",
            isFiltered &&
              "border-text-primary/40 bg-card text-text-primary hover:bg-hover",
          )}
        >
          <Leaf
            size={13}
            className={
              isFiltered ? "text-text-primary" : "text-text-tertiary"
            }
          />
          <span className="font-bold text-[12px] hidden sm:inline">
            Dietary
          </span>
          {isFiltered && (
            <span className="text-[10px] font-bold text-text-secondary tabular-nums tracking-tight">
              {value.length}
            </span>
          )}
          <ChevronDown
            size={12}
            className={cn(
              "text-text-tertiary transition-transform opacity-80",
              open && "rotate-180",
            )}
          />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        sideOffset={6}
        className="w-56 p-0 rounded-xl bg-elevated shadow-[0_12px_32px_-8px_rgba(0,0,0,0.25)] ring-1 ring-border-subtle overflow-hidden"
      >
        <Command className="bg-transparent">
          <div className="px-3 pt-3 pb-1.5">
            <p className="text-[10px] font-bold text-text-disabled uppercase tracking-[0.18em]">
              Dietary requirements
            </p>
          </div>
          <CommandList>
            <CommandGroup>
              {DIETARY_FLAGS.map((d) => {
                const active = value.includes(d.key);
                return (
                  <CommandItem
                    key={d.key}
                    value={d.label}
                    onSelect={() => toggle(d.key)}
                    className={cn(
                      "gap-2.5 rounded-lg mx-1.5 my-0.5 text-xs cursor-pointer",
                      active
                        ? "bg-sunken text-text-primary font-semibold"
                        : "text-text-secondary hover:bg-hover hover:text-text-primary",
                    )}
                  >
                    <div
                      className={cn(
                        "w-4 h-4 rounded-md border flex items-center justify-center shrink-0 transition-all",
                        active
                          ? "border-text-primary bg-primary"
                          : "border-border-subtle",
                      )}
                    >
                      {active && (
                        <Check
                          size={10}
                          className="text-white"
                          strokeWidth={3}
                        />
                      )}
                    </div>
                    <d.Icon
                      size={12}
                      className={active ? "text-text-primary" : "text-text-tertiary"}
                    />
                    <span className="flex-1">{d.label}</span>
                  </CommandItem>
                );
              })}
            </CommandGroup>
          </CommandList>
          {isFiltered && (
            <>
              <CommandSeparator className="bg-border" />
              <div className="p-1.5">
                <Button
                  variant="ghost"
                  size="sm"
                  className="w-full text-text-tertiary hover:text-text-primary hover:bg-hover rounded-lg"
                  onClick={() => {
                    onChange([]);
                    setOpen(false);
                  }}
                >
                  <X size={11} /> Clear dietary filters
                </Button>
              </div>
            </>
          )}
        </Command>
      </PopoverContent>
    </Popover>
  );
}

// ── Price Range Dropdown ───────────────────────────────────────────────────
export function PriceRangeDropdown({
  min,
  max,
  onChangeMin,
  onChangeMax,
}: {
  min: string;
  max: string;
  onChangeMin: (v: string) => void;
  onChangeMax: (v: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const isActive = min !== "" || max !== "";

  const triggerLabel = !isActive
    ? "Price"
    : min && max
      ? `₦${min} – ₦${max}`
      : min
        ? `≥ ₦${min}`
        : `≤ ₦${max}`;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className={cn(
            "h-9 rounded-xl gap-2 border-border-subtle bg-card text-text-secondary hover:bg-hover hover:text-text-primary whitespace-nowrap",
            isActive && "border-text-primary/40 bg-card text-text-primary hover:bg-hover",
          )}
        >
          <span className={cn(
            "text-[13px] font-black leading-none shrink-0",
            isActive ? "text-text-primary" : "text-text-tertiary",
          )}>₦</span>
          <span className="font-bold text-[12px]">{triggerLabel}</span>
          <ChevronDown
            size={12}
            className={cn("text-text-tertiary transition-transform opacity-80", open && "rotate-180")}
          />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        sideOffset={6}
        className="w-60 rounded-xl bg-elevated shadow-[0_12px_32px_-8px_rgba(0,0,0,0.25)] ring-1 ring-border-subtle p-3"
      >
        <p className="text-[10px] font-bold text-text-disabled uppercase tracking-[0.18em] mb-3">
          Price range
        </p>
        <div className="space-y-2">
          <div>
            <label className="text-[10px] text-text-tertiary font-medium mb-1 block">Min price</label>
            <div className="flex items-center gap-1.5 rounded-lg border border-border-subtle bg-card px-2.5 py-1.5 focus-within:ring-1 focus-within:ring-text-primary/20 focus-within:border-text-primary/30 transition-shadow">
              <span className="text-[12px] font-bold text-text-tertiary shrink-0">₦</span>
              <input
                type="number"
                min={0}
                placeholder="0"
                value={min}
                onChange={e => onChangeMin(e.target.value)}
                className="flex-1 bg-transparent text-[12px] outline-none text-text-primary placeholder:text-text-disabled min-w-0 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
              />
            </div>
          </div>
          <div>
            <label className="text-[10px] text-text-tertiary font-medium mb-1 block">Max price</label>
            <div className="flex items-center gap-1.5 rounded-lg border border-border-subtle bg-card px-2.5 py-1.5 focus-within:ring-1 focus-within:ring-text-primary/20 focus-within:border-text-primary/30 transition-shadow">
              <span className="text-[12px] font-bold text-text-tertiary shrink-0">₦</span>
              <input
                type="number"
                min={0}
                placeholder="No limit"
                value={max}
                onChange={e => onChangeMax(e.target.value)}
                className="flex-1 bg-transparent text-[12px] outline-none text-text-primary placeholder:text-text-disabled min-w-0 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
              />
            </div>
          </div>
        </div>
        {isActive && (
          <Button
            variant="ghost"
            size="sm"
            className="w-full mt-3 h-8 text-text-tertiary hover:text-text-primary hover:bg-hover rounded-lg text-[11.5px] font-semibold"
            onClick={() => { onChangeMin(""); onChangeMax(""); }}
          >
            <X size={11} /> Clear filter
          </Button>
        )}
      </PopoverContent>
    </Popover>
  );
}

// ── Allergen Dropdown ──────────────────────────────────────────────────────
export function AllergenDropdown({
  value,
  onChange,
}: {
  value: string[];
  onChange: (v: string[]) => void;
}) {
  const [open, setOpen] = useState(false);
  const isFiltered = value.length > 0;
  const toggle = (key: string) =>
    onChange(value.includes(key) ? value.filter(v => v !== key) : [...value, key]);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className={cn(
            "h-9 rounded-xl gap-2 border-border-subtle bg-card text-text-secondary hover:bg-hover hover:text-text-primary whitespace-nowrap",
            isFiltered && "border-text-primary/40 bg-card text-text-primary hover:bg-hover",
          )}
        >
          <AlertTriangle
            size={13}
            className={isFiltered ? "text-text-primary" : "text-text-tertiary"}
          />
          <span className="font-bold text-[12px] hidden sm:inline">Allergens</span>
          {isFiltered && (
            <span className="text-[10px] font-bold text-text-secondary tabular-nums tracking-tight">
              {value.length}
            </span>
          )}
          <ChevronDown
            size={12}
            className={cn("text-text-tertiary transition-transform opacity-80", open && "rotate-180")}
          />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        sideOffset={6}
        className="w-52 p-0 rounded-xl bg-elevated shadow-[0_12px_32px_-8px_rgba(0,0,0,0.25)] ring-1 ring-border-subtle overflow-hidden"
      >
        <Command className="bg-transparent">
          <div className="px-3 pt-3 pb-1.5">
            <p className="text-[10px] font-bold text-text-disabled uppercase tracking-[0.18em]">
              Exclude allergen
            </p>
          </div>
          <CommandList>
            <CommandGroup>
              {COMMON_ALLERGENS.map(allergen => {
                const active = value.includes(allergen);
                return (
                  <CommandItem
                    key={allergen}
                    value={allergen}
                    onSelect={() => toggle(allergen)}
                    className={cn(
                      "gap-2.5 rounded-lg mx-1.5 my-0.5 text-xs cursor-pointer",
                      active
                        ? "bg-sunken text-text-primary font-semibold"
                        : "text-text-secondary hover:bg-hover hover:text-text-primary",
                    )}
                  >
                    <div
                      className={cn(
                        "w-4 h-4 rounded-md border flex items-center justify-center shrink-0 transition-all",
                        active ? "border-text-primary bg-primary" : "border-border-subtle",
                      )}
                    >
                      {active && <Check size={10} className="text-white" strokeWidth={3} />}
                    </div>
                    <span className="flex-1">{allergen}</span>
                  </CommandItem>
                );
              })}
            </CommandGroup>
          </CommandList>
          {isFiltered && (
            <>
              <CommandSeparator className="bg-border" />
              <div className="p-1.5">
                <Button
                  variant="ghost"
                  size="sm"
                  className="w-full text-text-tertiary hover:text-text-primary hover:bg-hover rounded-lg"
                  onClick={() => { onChange([]); setOpen(false); }}
                >
                  <X size={11} /> Clear allergens
                </Button>
              </div>
            </>
          )}
        </Command>
      </PopoverContent>
    </Popover>
  );
}

// ── Spice Level Dropdown ───────────────────────────────────────────────────
export type SpiceLevelFilter = "all" | "no-spice" | "1-plus" | "2-plus" | "3-plus";

const SPICE_OPTIONS: { value: SpiceLevelFilter; label: string }[] = [
  { value: "all",      label: "Any level" },
  { value: "no-spice", label: "No spice"  },
  { value: "1-plus",   label: "Mild +"    },
  { value: "2-plus",   label: "Medium +"  },
  { value: "3-plus",   label: "Hot +"     },
];

export function SpiceLevelDropdown({
  value,
  onChange,
}: {
  value: SpiceLevelFilter;
  onChange: (v: SpiceLevelFilter) => void;
}) {
  const [open, setOpen] = useState(false);
  const current = SPICE_OPTIONS.find(o => o.value === value)!;
  const isActive = value !== "all";

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className={cn(
            "h-9 rounded-xl gap-2 border-border-subtle bg-card text-text-secondary hover:bg-hover hover:text-text-primary whitespace-nowrap",
            isActive && "border-text-primary/40 bg-card text-text-primary hover:bg-hover",
          )}
        >
          <Flame
            size={13}
            className={isActive ? "text-text-primary" : "text-text-tertiary"}
          />
          <span className="font-bold text-[12px] hidden sm:inline">
            {isActive ? current.label : "Spice"}
          </span>
          <ChevronDown
            size={12}
            className={cn("text-text-tertiary transition-transform opacity-80", open && "rotate-180")}
          />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        sideOffset={6}
        className="w-44 p-0 rounded-xl bg-elevated shadow-[0_12px_32px_-8px_rgba(0,0,0,0.25)] ring-1 ring-border-subtle overflow-hidden"
      >
        <Command className="bg-transparent">
          <div className="px-3 pt-3 pb-1.5">
            <p className="text-[10px] font-bold text-text-disabled uppercase tracking-[0.18em]">
              Spice level
            </p>
          </div>
          <CommandList>
            <CommandGroup>
              {SPICE_OPTIONS.map(opt => (
                <CommandItem
                  key={opt.value}
                  value={opt.label}
                  onSelect={() => { onChange(opt.value); setOpen(false); }}
                  className={cn(
                    "gap-2.5 rounded-lg mx-1.5 my-0.5 text-xs cursor-pointer",
                    value === opt.value
                      ? "bg-sunken text-text-primary font-semibold"
                      : "text-text-secondary hover:bg-hover hover:text-text-primary",
                  )}
                >
                  <div
                    className={cn(
                      "w-4 h-4 rounded-md border flex items-center justify-center shrink-0 transition-all",
                      value === opt.value ? "border-text-primary bg-primary" : "border-border-subtle",
                    )}
                  >
                    {value === opt.value && <Check size={10} className="text-white" strokeWidth={3} />}
                  </div>
                  <span className="flex-1">{opt.label}</span>
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
          {isActive && (
            <>
              <CommandSeparator className="bg-border" />
              <div className="p-1.5">
                <Button
                  variant="ghost"
                  size="sm"
                  className="w-full text-text-tertiary hover:text-text-primary hover:bg-hover rounded-lg"
                  onClick={() => { onChange("all"); setOpen(false); }}
                >
                  <X size={11} /> Clear filter
                </Button>
              </div>
            </>
          )}
        </Command>
      </PopoverContent>
    </Popover>
  );
}

// ── Prep Time Dropdown ─────────────────────────────────────────────────────
export function PrepTimeDropdown({
  value,
  onChange,
}: {
  value: PrepTimeFilter;
  onChange: (v: PrepTimeFilter) => void;
}) {
  const [open, setOpen] = useState(false);
  const current  = PREP_TIME_OPTIONS.find((o) => o.value === value)!;
  const isActive = value !== "all";

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className={cn(
            "h-9 rounded-xl gap-2 border-border-subtle bg-card text-text-secondary hover:bg-hover hover:text-text-primary whitespace-nowrap",
            isActive && "border-text-primary/40 bg-card text-text-primary hover:bg-hover",
          )}
        >
          <Timer
            size={13}
            className={isActive ? "text-text-primary" : "text-text-tertiary"}
          />
          <span className="font-bold text-[12px]">
            {isActive ? current.label : "Prep time"}
          </span>
          <ChevronDown
            size={12}
            className={cn("text-text-tertiary transition-transform opacity-80", open && "rotate-180")}
          />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        sideOffset={6}
        className="w-52 p-0 rounded-xl bg-elevated shadow-[0_12px_32px_-8px_rgba(0,0,0,0.25)] ring-1 ring-border-subtle overflow-hidden"
      >
        <Command className="bg-transparent">
          <div className="px-3 pt-3 pb-1.5">
            <p className="text-[10px] font-bold text-text-disabled uppercase tracking-[0.18em]">
              Prep time
            </p>
          </div>
          <CommandList>
            <CommandGroup>
              {PREP_TIME_OPTIONS.map((opt) => (
                <CommandItem
                  key={opt.value}
                  value={opt.label}
                  onSelect={() => { onChange(opt.value); setOpen(false); }}
                  className={cn(
                    "gap-2.5 rounded-lg mx-1.5 my-0.5 text-xs cursor-pointer",
                    value === opt.value
                      ? "bg-sunken text-text-primary font-semibold"
                      : "text-text-secondary hover:bg-hover hover:text-text-primary",
                  )}
                >
                  <div
                    className={cn(
                      "w-4 h-4 rounded-md border flex items-center justify-center shrink-0 transition-all",
                      value === opt.value ? "border-text-primary bg-primary" : "border-border-subtle",
                    )}
                  >
                    {value === opt.value && (
                      <Check size={10} className="text-primary-foreground" strokeWidth={3} />
                    )}
                  </div>
                  <span className="flex-1">{opt.label}</span>
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
          {isActive && (
            <>
              <CommandSeparator className="bg-border" />
              <div className="p-1.5">
                <Button
                  variant="ghost"
                  size="sm"
                  className="w-full text-text-tertiary hover:text-text-primary hover:bg-hover rounded-lg"
                  onClick={() => { onChange("all"); setOpen(false); }}
                >
                  <X size={11} /> Clear filter
                </Button>
              </div>
            </>
          )}
        </Command>
      </PopoverContent>
    </Popover>
  );
}

// ── On Sale Toggle ─────────────────────────────────────────────────────────
export function OnSaleToggle({
  value,
  onChange,
}: {
  value: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <Button
      variant="outline"
      size="sm"
      onClick={() => onChange(!value)}
      className={cn(
        "h-9 rounded-xl gap-2 border-border-subtle bg-card text-text-secondary hover:bg-hover hover:text-text-primary whitespace-nowrap",
        value && "border-text-primary/40 bg-card text-text-primary hover:bg-hover",
      )}
    >
      <Tag size={13} className={value ? "text-text-primary" : "text-text-tertiary"} />
      <span className={cn("font-bold text-[12px] hidden sm:inline", value ? "text-text-primary" : "text-text-secondary")}>
        On sale
      </span>
    </Button>
  );
}

// ── View Mode & Refresh ────────────────────────────────────────────────────
export function ViewModeToggle({
  value,
  onChange,
}: {
  value: ViewMode;
  onChange: (v: ViewMode) => void;
}) {
  return (
    <div className="flex items-center rounded-xl border border-border-subtle bg-card p-0.5 gap-0.5">
      {[
        { mode: "grid" as const, Icon: LayoutGrid, label: "Grid view" },
        { mode: "list" as const, Icon: List, label: "List view" },
      ].map(({ mode, Icon, label }) => (
        <button
          key={mode}
          type="button"
          aria-label={label}
          onClick={() => onChange(mode)}
          className={cn(
            "h-8 w-8 rounded-lg flex items-center justify-center transition-all",
            value === mode
              ? "bg-sunken text-text-primary"
              : "text-text-tertiary hover:text-text-primary hover:bg-hover",
          )}
        >
          <Icon size={14} />
        </button>
      ))}
    </div>
  );
}

export function RefreshButton({
  isFetching,
  onRefresh,
}: {
  isFetching: boolean;
  onRefresh: () => void;
}) {
  return (
    <Button
      variant="outline"
      size="icon"
      onClick={onRefresh}
      disabled={isFetching}
      title="Refresh"
      className="h-9 w-9 rounded-xl border-border-subtle bg-card text-text-tertiary hover:text-text-primary hover:bg-hover disabled:opacity-50"
    >
      <RefreshCw size={14} className={cn(isFetching && "animate-spin")} />
    </Button>
  );
}

// ── Active Filters ─────────────────────────────────────────────────────────
function FilterPill({
  children,
  onClear,
}: {
  children: React.ReactNode;
  onClear: () => void;
}) {
  return (
    <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-card text-[11px] font-medium text-text-secondary border border-border-subtle">
      {children}
      <button
        onClick={onClear}
        className="ml-0.5 text-text-disabled hover:text-text-primary transition-colors"
      >
        <X size={10} />
      </button>
    </span>
  );
}

export function ActiveFilters({
  statusFilter,
  categoryFilter,
  catOptions,
  sort,
  dietaryFilters,
  allergenFilters,
  spiceLevelFilter,
  priceMin,
  priceMax,
  prepTimeFilter,
  onSale,
  onClearStatus,
  onClearCategory,
  onClearSort,
  onClearDietary,
  onClearAllergen,
  onClearSpiceLevel,
  onClearPrice,
  onClearPrepTime,
  onClearOnSale,
  onClearAll,
}: {
  statusFilter: StatusFilter;
  categoryFilter: string;
  catOptions: { value: string; label: string }[];
  sort: SortOption;
  dietaryFilters: string[];
  allergenFilters: string[];
  spiceLevelFilter: SpiceLevelFilter;
  priceMin: string;
  priceMax: string;
  prepTimeFilter: PrepTimeFilter;
  onSale: boolean;
  onClearStatus: () => void;
  onClearCategory: () => void;
  onClearSort: () => void;
  onClearDietary: (key: string) => void;
  onClearAllergen: (key: string) => void;
  onClearSpiceLevel: () => void;
  onClearPrice: () => void;
  onClearPrepTime: () => void;
  onClearOnSale: () => void;
  onClearAll: () => void;
}) {
  const hasPriceFilter = priceMin !== "" || priceMax !== "";
  const priceLabel = hasPriceFilter
    ? priceMin && priceMax
      ? `₦${priceMin} – ₦${priceMax}`
      : priceMin ? `≥ ₦${priceMin}` : `≤ ₦${priceMax}`
    : null;

  const spiceLabel = SPICE_OPTIONS.find(o => o.value === spiceLevelFilter)?.label;

  const count =
    (statusFilter !== "all" ? 1 : 0) +
    (categoryFilter !== "all" ? 1 : 0) +
    (sort !== "name-asc" ? 1 : 0) +
    dietaryFilters.length +
    allergenFilters.length +
    (spiceLevelFilter !== "all" ? 1 : 0) +
    (hasPriceFilter ? 1 : 0) +
    (prepTimeFilter !== "all" ? 1 : 0) +
    (onSale ? 1 : 0);

  if (count === 0) return null;

  const statusLabel   = STATUS_TABS.find((s) => s.value === statusFilter)?.label;
  const prepTimeLabel = PREP_TIME_OPTIONS.find((t) => t.value === prepTimeFilter)?.label;

  return (
    <div className="flex items-center gap-2 flex-wrap pt-2">
      <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-text-disabled">
        {count} filter{count !== 1 ? "s" : ""}:
      </span>
      {statusLabel && statusFilter !== "all" && (
        <FilterPill onClear={onClearStatus}>{statusLabel}</FilterPill>
      )}
      {categoryFilter !== "all" && (
        <FilterPill onClear={onClearCategory}>
          {catOptions.find((o) => o.value === categoryFilter)?.label ?? categoryFilter}
        </FilterPill>
      )}
      {sort !== "name-asc" && (
        <FilterPill onClear={onClearSort}>
          {SORT_OPTIONS.find((o) => o.value === sort)?.label ?? sort}
        </FilterPill>
      )}
      {dietaryFilters.map((key) => {
        const flag = DIETARY_FLAGS.find((d) => d.key === key);
        return (
          <FilterPill key={key} onClear={() => onClearDietary(key)}>
            {flag?.label ?? key}
          </FilterPill>
        );
      })}
      {allergenFilters.map((key) => (
        <FilterPill key={key} onClear={() => onClearAllergen(key)}>
          No {key}
        </FilterPill>
      ))}
      {spiceLabel && spiceLevelFilter !== "all" && (
        <FilterPill onClear={onClearSpiceLevel}>{spiceLabel}</FilterPill>
      )}
      {priceLabel && (
        <FilterPill onClear={onClearPrice}>{priceLabel}</FilterPill>
      )}
      {prepTimeLabel && prepTimeFilter !== "all" && (
        <FilterPill onClear={onClearPrepTime}>{prepTimeLabel}</FilterPill>
      )}
      {onSale && (
        <FilterPill onClear={onClearOnSale}>On sale</FilterPill>
      )}
      {count > 1 && (
        <Button
          variant="ghost"
          size="sm"
          onClick={onClearAll}
          className="h-7 rounded-full text-text-tertiary hover:text-text-primary hover:bg-hover text-[11px] font-semibold gap-1"
        >
          <X size={11} /> Clear all
        </Button>
      )}
    </div>
  );
}
