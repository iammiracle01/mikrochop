// app/dashboard/categories/_components/category-filters.tsx
"use client";

import { Search, RefreshCw, LayoutGrid, List, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export type ViewMode = "grid" | "list";

// ─── Search ───────────────────────────────────────────────────────────────────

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
        className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-tertiary pointer-events-none"
      />
      <Input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Search categories…"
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
          className="absolute right-3 top-1/2 -translate-y-1/2 text-text-disabled hover:text-text-primary transition-colors"
        >
          <X size={13} />
        </button>
      )}
    </div>
  );
}

// ─── Refresh ──────────────────────────────────────────────────────────────────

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
          title={label}
          onClick={() => onChange(mode)}
          className={cn(
            "h-7 w-7 rounded-lg flex items-center justify-center transition-colors",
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
