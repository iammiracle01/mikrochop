// app/dashboard/products/_components/product-filters.tsx
"use client";

import React, { useState } from "react";
import {
  Search,
  Layers3,
  X,
  RefreshCw,
  Check,
  ChevronDown,
  LayoutGrid,
  List,
  ArrowUpDown,
  Leaf,
  Clock3,
  Tag,
  AlertTriangle,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
import type { StatusFilter, ViewMode, SortOption } from "./product-primitives";
import { SORT_OPTIONS, DIETARY_FLAGS, STATUS_MAP } from "./product-primitives";

// ─── Shared trigger style ─────────────────────────────────────────────────────

const BASE =
  "h-9 rounded-xl gap-2 border-border-subtle bg-card text-text-secondary " +
  "hover:bg-hover hover:text-text-primary whitespace-nowrap";

// Active = filter is engaged. Single neutral treatment: solid border + ink text.
// No tinted background, no primary accent — keeps the chip row monochrome.
const ACTIVE_CLS =
  "border-text-primary/40 bg-card text-text-primary hover:bg-hover";

// ─── Prep time ────────────────────────────────────────────────────────────────

export type PrepTimeFilter = "all" | "quick" | "standard" | "slow";

const PREP_OPTIONS: { value: PrepTimeFilter; label: string }[] = [
  { value: "all", label: "Any time" },
  { value: "quick", label: "Under 15 min" },
  { value: "standard", label: "15 – 30 min" },
  { value: "slow", label: "Over 30 min" },
];

// ─── Allergens ────────────────────────────────────────────────────────────────

const COMMON_ALLERGENS = [
  "Nuts",
  "Peanuts",
  "Dairy",
  "Eggs",
  "Wheat",
  "Soy",
  "Fish",
  "Shellfish",
  "Sesame",
  "Sulphites",
];

// ─── Status tabs ──────────────────────────────────────────────────────────────

// Editorial: no per-status dot colors. Type weight and the growth underline
// carry the active state; counts are neutral.
const STATUS_TABS: { value: StatusFilter; label: string }[] = [
  { value: "all", label: "All products" },
  { value: "ACTIVE", label: "Active" },
  { value: "INACTIVE", label: "Archived" },
  { value: "OUT_OF_STOCK", label: "Out of stock" },
  { value: "SEASONAL", label: "Seasonal" },
  { value: "featured", label: "Featured" },
];

export function StatusTabs({
  value,
  onChange,
  counts,
  rightContent,
}: {
  value: StatusFilter;
  onChange: (v: StatusFilter) => void;
  counts?: Record<StatusFilter, number>;
  rightContent?: React.ReactNode;
}) {
  return (
    <div className="flex items-center gap-2">
      <div className="flex items-center flex-1 min-w-0 overflow-x-auto overflow-y-hidden [&::-webkit-scrollbar]:hidden">
        {STATUS_TABS.map((tab) => {
          const active = value === tab.value;
          return (
            <button
              key={tab.value}
              onClick={() => onChange(tab.value)}
              className={cn(
                "relative h-10 px-4 whitespace-nowrap text-[12.5px] font-semibold",
                "transition-colors flex items-center gap-2 shrink-0",
                active
                  ? "text-text-primary"
                  : "text-text-tertiary hover:text-text-primary",
              )}
            >
              {tab.label}
              {counts?.[tab.value] !== undefined && (
                <span
                  className={cn(
                    "text-[10.5px] font-bold tabular-nums tracking-tight",
                    active ? "text-text-secondary" : "text-text-disabled",
                  )}
                >
                  {counts[tab.value]}
                </span>
              )}
              {active && (
                <span className="absolute bottom-0 left-3 right-3 h-0.5 rounded-full bg-growth" />
              )}
            </button>
          );
        })}
      </div>

      {rightContent && (
        <div className="flex items-center gap-2 shrink-0">
          {rightContent}
        </div>
      )}
    </div>
  );
}

// ─── Search input ─────────────────────────────────────────────────────────────

export function SearchInput({
  value,
  onChange,
  className,
}: {
  value: string;
  onChange: (v: string) => void;
  className?: string;
}) {
  return (
    <div className={cn("relative w-full", className)}>
      <Search
        size={14}
        className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none"
      />
      <Input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Search products…"
        className={cn(
          "pl-10 pr-9 h-9 rounded-xl bg-card border-border-subtle",
          "placeholder:text-text-disabled text-text-primary text-[13px]",
          "focus-visible:ring-1 focus-visible:ring-text-primary/20 focus-visible:border-text-primary/30",
          value && "border-text-primary/30",
        )}
      />
      {value && (
        <button
          onClick={() => onChange("")}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
        >
          <X size={13} />
        </button>
      )}
    </div>
  );
}

// ─── Category dropdown ────────────────────────────────────────────────────────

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
          className={cn(BASE, isFiltered && ACTIVE_CLS)}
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
              "text-text-tertiary opacity-80 transition-transform",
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
            className="h-9 text-[13px] border-none focus:ring-0 placeholder:text-text-disabled"
          />
          <CommandList className="max-h-64 thin-scrollbar">
            <CommandEmpty className="py-4 text-center text-[12px] text-text-tertiary">
              No categories found.
            </CommandEmpty>
            <CommandGroup>
              {options.map((opt) => {
                const active = value === opt.value;
                return (
                  <CommandItem
                    key={opt.value}
                    value={opt.label}
                    onSelect={() => {
                      onChange(opt.value);
                      setOpen(false);
                    }}
                    className={cn(
                      "gap-2.5 rounded-lg mx-1.5 my-0.5 text-xs cursor-pointer",
                      active
                        ? "bg-sunken text-text-primary font-semibold"
                        : "text-text-secondary hover:bg-hover hover:text-text-primary",
                    )}
                  >
                    <div
                      className={cn(
                        "w-4 h-4 rounded-md border flex items-center justify-center shrink-0",
                        active ? "border-text-primary bg-primary" : "border-border-subtle",
                      )}
                    >
                      {active && (
                        <Check
                          size={10}
                          className="text-primary-foreground"
                          strokeWidth={3}
                        />
                      )}
                    </div>
                    <span className="flex-1 truncate">{opt.label}</span>
                    {opt.count !== undefined && (
                      <span className="text-[10px] text-text-disabled tabular-nums">
                        {opt.count}
                      </span>
                    )}
                  </CommandItem>
                );
              })}
            </CommandGroup>
          </CommandList>

          {isFiltered && (
            <>
              <CommandSeparator className="bg-border-subtle" />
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

// ─── Sort dropdown ────────────────────────────────────────────────────────────

export function SortDropdown({
  value,
  onChange,
}: {
  value: SortOption;
  onChange: (v: SortOption) => void;
}) {
  const [open, setOpen] = useState(false);
  const isCustom = value !== "name-asc";
  const current = SORT_OPTIONS.find((o) => o.value === value);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className={cn(BASE, isCustom && ACTIVE_CLS)}
        >
          <ArrowUpDown
            size={13}
            className={isCustom ? "text-primary" : "text-muted-foreground"}
          />
          <span className="font-bold text-[12px] hidden sm:inline">
            {current?.label ?? "Sort"}
          </span>
          <ChevronDown
            size={12}
            className={cn(
              "text-text-tertiary opacity-80 transition-transform",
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
              {SORT_OPTIONS.map((opt) => {
                const active = value === opt.value;
                return (
                  <CommandItem
                    key={opt.value}
                    value={opt.label}
                    onSelect={() => {
                      onChange(opt.value);
                      setOpen(false);
                    }}
                    className={cn(
                      "gap-2.5 rounded-lg mx-1.5 my-0.5 text-xs cursor-pointer",
                      active
                        ? "bg-sunken text-text-primary font-semibold"
                        : "text-text-secondary hover:bg-hover hover:text-text-primary",
                    )}
                  >
                    <div
                      className={cn(
                        "w-4 h-4 rounded-md border flex items-center justify-center shrink-0",
                        active ? "border-text-primary bg-primary" : "border-border-subtle",
                      )}
                    >
                      {active && (
                        <Check
                          size={10}
                          className="text-primary-foreground"
                          strokeWidth={3}
                        />
                      )}
                    </div>
                    <span className="flex-1">{opt.label}</span>
                  </CommandItem>
                );
              })}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

// ─── Dietary dropdown ─────────────────────────────────────────────────────────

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
            BASE,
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
              "text-text-tertiary opacity-80 transition-transform",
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
                        "w-4 h-4 rounded-md border flex items-center justify-center shrink-0",
                        active ? "border-text-primary bg-primary" : "border-border-subtle",
                      )}
                    >
                      {active && (
                        <Check
                          size={10}
                          className="text-primary-foreground"
                          strokeWidth={3}
                        />
                      )}
                    </div>
                    <d.Icon
                      size={12}
                      className={
                        active ? "text-text-primary" : "text-text-tertiary"
                      }
                    />
                    <span className="flex-1">{d.label}</span>
                  </CommandItem>
                );
              })}
            </CommandGroup>
          </CommandList>

          {isFiltered && (
            <>
              <CommandSeparator className="bg-border-subtle" />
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

// ─── Allergen dropdown ────────────────────────────────────────────────────────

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
            BASE,
            isFiltered &&
              "border-text-primary/40 bg-card text-text-primary hover:bg-hover",
          )}
        >
          <AlertTriangle
            size={13}
            className={isFiltered ? "text-text-primary" : "text-text-tertiary"}
          />
          <span className="font-bold text-[12px] hidden sm:inline">
            Allergens
          </span>
          {isFiltered && (
            <span className="text-[10px] font-bold text-text-secondary tabular-nums tracking-tight">
              {value.length}
            </span>
          )}
          <ChevronDown
            size={12}
            className={cn(
              "text-text-tertiary opacity-80 transition-transform",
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
              Exclude allergen
            </p>
          </div>
          <CommandList>
            <CommandGroup>
              {COMMON_ALLERGENS.map((allergen) => {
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
                        "w-4 h-4 rounded-md border flex items-center justify-center shrink-0",
                        active ? "border-text-primary bg-primary" : "border-border-subtle",
                      )}
                    >
                      {active && (
                        <Check
                          size={10}
                          className="text-primary-foreground"
                          strokeWidth={3}
                        />
                      )}
                    </div>
                    <span className="flex-1">{allergen}</span>
                  </CommandItem>
                );
              })}
            </CommandGroup>
          </CommandList>

          {isFiltered && (
            <>
              <CommandSeparator className="bg-border-subtle" />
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

// ─── Price range dropdown ─────────────────────────────────────────────────────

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
  const label = !isActive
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
          className={cn(BASE, isActive && ACTIVE_CLS)}
        >
          <span
            className={cn(
              "text-[13px] font-black leading-none shrink-0",
              isActive ? "text-text-primary" : "text-text-tertiary",
            )}
          >
            ₦
          </span>
          <span className="font-bold text-[12px]">{label}</span>
          <ChevronDown
            size={12}
            className={cn(
              "text-text-tertiary opacity-80 transition-transform",
              open && "rotate-180",
            )}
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
          {(["Min price", "Max price"] as const).map((lbl, i) => {
            const val = i === 0 ? min : max;
            const set = i === 0 ? onChangeMin : onChangeMax;
            return (
              <div key={lbl}>
                <label className="text-[10px] text-text-tertiary font-medium mb-1 block">
                  {lbl}
                </label>
                <div className="flex items-center gap-1.5 rounded-lg border border-border-subtle bg-card px-2.5 py-1.5 focus-within:ring-1 focus-within:ring-text-primary/20 focus-within:border-text-primary/30 transition-shadow">
                  <span className="text-[12px] font-bold text-text-tertiary shrink-0">
                    ₦
                  </span>
                  <input
                    type="number"
                    min={0}
                    placeholder={i === 0 ? "0" : "No limit"}
                    value={val}
                    onChange={(e) => set(e.target.value)}
                    className="flex-1 bg-transparent text-[12px] outline-none text-text-primary placeholder:text-text-disabled min-w-0 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                  />
                </div>
              </div>
            );
          })}
        </div>

        {isActive && (
          <Button
            variant="ghost"
            size="sm"
            className="w-full mt-2.5 text-destructive hover:text-destructive hover:bg-destructive/10 rounded-lg"
            onClick={() => {
              onChangeMin("");
              onChangeMax("");
            }}
          >
            <X size={11} /> Clear filter
          </Button>
        )}
      </PopoverContent>
    </Popover>
  );
}

// ─── Prep time dropdown ───────────────────────────────────────────────────────

export function PrepTimeDropdown({
  value,
  onChange,
}: {
  value: PrepTimeFilter;
  onChange: (v: PrepTimeFilter) => void;
}) {
  const [open, setOpen] = useState(false);
  const isActive = value !== "all";
  const current = PREP_OPTIONS.find((o) => o.value === value);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className={cn(BASE, isActive && ACTIVE_CLS)}
        >
          <Clock3
            size={13}
            className={isActive ? "text-text-primary" : "text-text-tertiary"}
          />
          <span className="font-bold text-[12px] hidden sm:inline">
            {isActive ? `${current?.label}` : "Prep time"}
          </span>
          <ChevronDown
            size={12}
            className={cn(
              "text-text-tertiary opacity-80 transition-transform",
              open && "rotate-180",
            )}
          />
        </Button>
      </PopoverTrigger>

      <PopoverContent
        align="start"
        sideOffset={6}
        className="w-48 p-0 rounded-xl bg-elevated shadow-[0_12px_32px_-8px_rgba(0,0,0,0.25)] ring-1 ring-border-subtle overflow-hidden"
      >
        <Command className="bg-transparent">
          <div className="px-3 pt-3 pb-1.5">
            <p className="text-[10px] font-bold text-text-disabled uppercase tracking-[0.18em]">
              Prep time
            </p>
          </div>
          <CommandList>
            <CommandGroup>
              {PREP_OPTIONS.map((opt) => {
                const active = value === opt.value;
                return (
                  <CommandItem
                    key={opt.value}
                    value={opt.label}
                    onSelect={() => {
                      onChange(opt.value);
                      setOpen(false);
                    }}
                    className={cn(
                      "gap-2 rounded-lg mx-1.5 my-0.5 text-xs cursor-pointer",
                      active
                        ? "bg-sunken text-text-primary font-semibold"
                        : "text-text-secondary hover:bg-hover hover:text-text-primary",
                    )}
                  >
                    <div
                      className={cn(
                        "w-4 h-4 rounded-md border flex items-center justify-center shrink-0",
                        active ? "border-text-primary bg-primary" : "border-border-subtle",
                      )}
                    >
                      {active && (
                        <Check
                          size={10}
                          className="text-primary-foreground"
                          strokeWidth={3}
                        />
                      )}
                    </div>
                    <span className="flex-1">{opt.label}</span>
                  </CommandItem>
                );
              })}
            </CommandGroup>
          </CommandList>

          {isActive && (
            <>
              <CommandSeparator className="bg-border-subtle" />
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
                  <X size={11} /> Clear
                </Button>
              </div>
            </>
          )}
        </Command>
      </PopoverContent>
    </Popover>
  );
}

// ─── On sale toggle ───────────────────────────────────────────────────────────

export function HasDiscountToggle({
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
      className={cn(BASE, value && ACTIVE_CLS)}
    >
      <Tag
        size={13}
        className={value ? "text-text-primary" : "text-text-tertiary"}
      />
      <span className="font-bold text-[12px] hidden sm:inline">On sale</span>
    </Button>
  );
}

// ─── View mode toggle ─────────────────────────────────────────────────────────

export function ViewModeToggle({
  value,
  onChange,
}: {
  value: ViewMode;
  onChange: (v: ViewMode) => void;
}) {
  return (
    <div className="flex items-center rounded-xl border border-border-subtle bg-card p-0.5 gap-0.5">
      {(
        [
          { mode: "grid" as const, Icon: LayoutGrid, label: "Grid view" },
          { mode: "list" as const, Icon: List, label: "List view" },
        ] as const
      ).map(({ mode, Icon, label }) => (
        <button
          key={mode}
          type="button"
          aria-label={label}
          onClick={() => onChange(mode)}
          className={cn(
            "h-8 w-8 rounded-lg flex items-center justify-center transition-colors",
            value === mode
              ? "bg-sunken text-text-primary"
              : "text-text-tertiary hover:text-text-primary hover:bg-hover",
          )}
        >
          <Icon size={14} strokeWidth={2} />
        </button>
      ))}
    </div>
  );
}

// ─── Refresh button ───────────────────────────────────────────────────────────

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

// ─── Active filter pills ──────────────────────────────────────────────────────

function Pill({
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
  search,
  statusFilter,
  categoryFilter,
  catOptions,
  sort,
  dietaryFilters,
  allergenFilters,
  priceMin,
  priceMax,
  prepTimeFilter,
  hasDiscount,
  onClearSearch,
  onClearStatus,
  onClearCategory,
  onClearSort,
  onClearDietary,
  onClearAllergen,
  onClearPrice,
  onClearPrepTime,
  onClearDiscount,
  onClearAll,
}: {
  search: string;
  statusFilter: StatusFilter;
  categoryFilter: string;
  catOptions: { value: string; label: string }[];
  sort: SortOption;
  dietaryFilters: string[];
  allergenFilters: string[];
  priceMin: string;
  priceMax: string;
  prepTimeFilter: PrepTimeFilter;
  hasDiscount: boolean;
  onClearSearch: () => void;
  onClearStatus: () => void;
  onClearCategory: () => void;
  onClearSort: () => void;
  onClearDietary: (key: string) => void;
  onClearAllergen: (key: string) => void;
  onClearPrice: () => void;
  onClearPrepTime: () => void;
  onClearDiscount: () => void;
  onClearAll: () => void;
}) {
  const priceActive = priceMin !== "" || priceMax !== "";

  const count =
    (search.trim() ? 1 : 0) +
    (statusFilter !== "all" ? 1 : 0) +
    (categoryFilter !== "all" ? 1 : 0) +
    (sort !== "name-asc" ? 1 : 0) +
    dietaryFilters.length +
    allergenFilters.length +
    (priceActive ? 1 : 0) +
    (prepTimeFilter !== "all" ? 1 : 0) +
    (hasDiscount ? 1 : 0);

  if (count === 0) return null;

  const statusLabel =
    statusFilter === "featured"
      ? "Featured"
      : statusFilter !== "all"
        ? STATUS_MAP[statusFilter as keyof typeof STATUS_MAP]?.label
        : null;

  // Use the human-readable tab label for archived/inactive
  const statusTabLabel =
    STATUS_TABS.find((t) => t.value === statusFilter)?.label ?? statusLabel;

  const priceLabel =
    priceMin && priceMax
      ? `₦${priceMin}–₦${priceMax}`
      : priceMin
        ? `≥ ₦${priceMin}`
        : `≤ ₦${priceMax}`;

  const prepOption = PREP_OPTIONS.find((o) => o.value === prepTimeFilter);
  const prepLabel = prepOption ? `${prepOption.label}` : undefined;

  return (
    <div className="flex items-center gap-2 flex-wrap">
      <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-text-disabled">
        {count} active
      </span>

      {search.trim() && (
        <Pill onClear={onClearSearch}>
          &ldquo;{search.trim().slice(0, 15)}
          {search.trim().length > 15 ? "…" : ""}&rdquo;
        </Pill>
      )}

      {statusFilter !== "all" && statusTabLabel && (
        <Pill onClear={onClearStatus}>{statusTabLabel}</Pill>
      )}

      {categoryFilter !== "all" && (
        <Pill onClear={onClearCategory}>
          {catOptions.find((o) => o.value === categoryFilter)?.label ??
            categoryFilter}
        </Pill>
      )}

      {sort !== "name-asc" && (
        <Pill onClear={onClearSort}>
          {SORT_OPTIONS.find((o) => o.value === sort)?.label ?? sort}
        </Pill>
      )}

      {dietaryFilters.map((key) => (
        <Pill key={key} onClear={() => onClearDietary(key)}>
          {DIETARY_FLAGS.find((d) => d.key === key)?.label ?? key}
        </Pill>
      ))}

      {allergenFilters.map((key) => (
        <Pill key={key} onClear={() => onClearAllergen(key)}>
          No {key}
        </Pill>
      ))}

      {priceActive && <Pill onClear={onClearPrice}>{priceLabel}</Pill>}

      {prepTimeFilter !== "all" && prepLabel && (
        <Pill onClear={onClearPrepTime}>{prepLabel}</Pill>
      )}

      {hasDiscount && <Pill onClear={onClearDiscount}>On sale</Pill>}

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
