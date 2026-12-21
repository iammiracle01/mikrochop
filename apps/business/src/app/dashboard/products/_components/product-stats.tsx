// app/dashboard/products/_components/product-stats.tsx
"use client";

import type { LucideIcon } from "lucide-react";
import { ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";

// Editorial direction: no tone prop, no rainbow accents. Stat cards are
// neutral chrome — type weight and whitespace carry the hierarchy. Match
// the KpiCard shape used on the dashboard home so the surfaces feel like
// the same publication.

interface StatCardProps {
  label:    string;
  value:    number;
  sub?:     string;
  icon?:    LucideIcon;   // kept for API compatibility, no longer rendered
  loading?: boolean;
  onClick?: () => void;
}

export function StatCard({
  label,
  value,
  sub,
  loading = false,
  onClick,
}: StatCardProps) {
  const Wrapper: any = onClick ? "button" : "div";
  const interactive = onClick
    ? "cursor-pointer text-left transition-colors hover:bg-hover"
    : "";

  return (
    <Wrapper
      type={onClick ? "button" : undefined}
      onClick={onClick}
      className={cn(
        "group relative flex flex-col gap-3 rounded-2xl border border-border-subtle bg-card p-5",
        interactive,
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <p className="text-[10.5px] font-bold uppercase tracking-[0.18em] text-text-tertiary">
          {label}
        </p>
        {onClick && (
          <ArrowUpRight
            size={13}
            strokeWidth={2.25}
            className="shrink-0 text-text-disabled transition-all group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-text-primary"
          />
        )}
      </div>

      {loading ? (
        <div className="space-y-2">
          <Skeleton className="h-8 w-24" />
          <Skeleton className="h-3 w-32" />
        </div>
      ) : (
        <div className="space-y-1">
          <p className="font-display text-[28px] font-extrabold leading-none tracking-tight text-text-primary tabular-nums">
            {value.toLocaleString()}
          </p>
          {sub && (
            <p className="text-[11px] text-text-tertiary">{sub}</p>
          )}
        </div>
      )}
    </Wrapper>
  );
}
