'use client';

import { Skeleton } from '@/components/ui/skeleton';

export function DetailSkeleton() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6 animate-pulse">
      <div className="flex items-center justify-between">
        <Skeleton className="h-5 w-48 rounded-lg" />
        <div className="flex gap-2">
          {[16, 20, 16, 20].map((w, i) => (
            <Skeleton key={i} className={`h-9 w-${w} rounded-xl`} />
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[480px_1fr] gap-5">
        <div className="space-y-2">
          <Skeleton className="aspect-square rounded-2xl w-full" />
          <div className="flex gap-2">
            {[0, 1, 2].map(i => <Skeleton key={i} className="w-16 h-16 rounded-xl" />)}
          </div>
        </div>
        <div className="space-y-4 pt-2">
          <Skeleton className="h-8 w-3/4 rounded-xl" />
          <Skeleton className="h-12 w-1/2 rounded-xl" />
          <Skeleton className="h-20 w-full rounded-xl" />
          <div className="grid grid-cols-3 gap-2">
            {[0, 1, 2].map(i => <Skeleton key={i} className="h-16 rounded-xl" />)}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[0, 1, 2, 3].map(i => <Skeleton key={i} className="h-24 rounded-2xl" />)}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-5">
        <div className="space-y-5">
          <Skeleton className="h-64 rounded-2xl" />
          <Skeleton className="h-48 rounded-2xl" />
        </div>
        <div className="space-y-4">
          <Skeleton className="h-72 rounded-2xl" />
          <Skeleton className="h-125 rounded-2xl" />
          <Skeleton className="h-11 rounded-2xl" />
        </div>
      </div>
    </div>
  );
}