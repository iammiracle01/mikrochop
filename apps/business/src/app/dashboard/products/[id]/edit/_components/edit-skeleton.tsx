'use client';

import { Skeleton } from '@/components/ui/skeleton';

export function EditSkeleton() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6 animate-pulse">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Skeleton className="w-8 h-8 rounded-xl" />
          <Skeleton className="h-5 w-44 rounded-lg" />
        </div>
        <div className="flex gap-2">
          <Skeleton className="h-9 w-20 rounded-xl hidden sm:block" />
          <Skeleton className="h-9 w-32 rounded-xl" />
        </div>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-6">
        <div className="space-y-5">
          {[220, 200, 220, 160, 300, 220, 260].map((h, i) => (
            <Skeleton key={i} className="rounded-2xl w-full" style={{ height: h }} />
          ))}
        </div>
        <div className="space-y-4">
          {[400, 260, 360, 200, 140].map((h, i) => (
            <Skeleton key={i} className="rounded-2xl w-full" style={{ height: h }} />
          ))}
        </div>
      </div>
    </div>
  );
}