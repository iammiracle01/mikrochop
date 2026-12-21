// app/dashboard/products/_components/product-skeletons.tsx
"use client";

import { cn } from "@/lib/utils";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export function GridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
      {Array.from({ length: count }).map((_, i) => (
        <Card
          key={i}
          className="rounded-2xl border-border-subtle bg-elevated overflow-hidden"
        >
          <Skeleton className="aspect-16/11 rounded-none" />
          <CardContent className="p-4 space-y-3">
            <div className="flex justify-between gap-3">
              <Skeleton className="h-4 w-28 rounded-lg" />
              <Skeleton className="h-4 w-16 rounded-lg" />
            </div>
            <Skeleton className="h-3 w-3/4 rounded-lg" />
            <Skeleton className="h-3 w-1/2 rounded-lg" />
            <div className="pt-2 border-t border-border-subtle flex items-center justify-between">
              <Skeleton className="h-3 w-20 rounded-lg" />
              <Skeleton className="h-3 w-10 rounded-lg" />
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

export function TableSkeleton({ count = 8 }: { count?: number }) {
  return (
    <Card className="rounded-2xl border-border-subtle bg-elevated overflow-hidden p-0">
      {/* Header skeleton */}
      <div className="hidden lg:grid grid-cols-[1.2fr_1fr_100px_110px_100px_48px] gap-4 px-5 py-3 bg-sunken/50 border-b border-border-subtle">
        {["Product", "Category", "Price", "Status", "Tags", ""].map((_, i) => (
          <Skeleton key={i} className="h-3 w-16 rounded" />
        ))}
      </div>
      {/* Row skeletons */}
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className={cn(
            "flex items-center gap-4 px-5 py-4",
            i !== count - 1 && "border-b border-border-subtle",
          )}
        >
          <Skeleton className="h-11 w-11 rounded-xl shrink-0" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-40 rounded-lg" />
            <Skeleton className="h-3 w-56 rounded-lg" />
          </div>
          <Skeleton className="h-5 w-20 rounded-full" />
          <Skeleton className="h-4 w-16 rounded-lg" />
          <Skeleton className="h-5 w-5 rounded-lg" />
        </div>
      ))}
    </Card>
  );
}
