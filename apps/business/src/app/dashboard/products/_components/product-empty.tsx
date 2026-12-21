// app/dashboard/products/_components/product-empty.tsx
'use client';

import { Package, Plus, X } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function ProductEmpty({
  hasFilters,
  onClear,
  onAdd,
}: {
  hasFilters?: boolean;
  onClear?: () => void;
  onAdd?: () => void;
}) {
  return (
    <div className="rounded-2xl border border-dashed border-border-subtle bg-sunken/30 py-16 flex flex-col items-center gap-4 text-center">
      <div className="w-14 h-14 rounded-2xl bg-elevated border border-border-subtle flex items-center justify-center">
        <Package size={22} className="text-text-disabled" />
      </div>

      {hasFilters ? (
        <>
          <div>
            <p className="text-[14px] font-bold text-text-primary">No products match your filters</p>
            <p className="text-[12px] text-text-disabled mt-1.5 max-w-xs mx-auto leading-relaxed">
              Try adjusting your search, availability, or category to find what you&apos;re looking for.
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={onClear}
            className="rounded-xl border-border-subtle bg-elevated text-text-secondary hover:bg-hover gap-1.5 mt-1"
          >
            <X size={13} /> Clear all filters
          </Button>
        </>
      ) : (
        <>
          <div>
            <p className="text-[14px] font-bold text-text-primary">No products yet</p>
            <p className="text-[12px] text-text-disabled mt-1.5 max-w-xs mx-auto leading-relaxed">
              Start building your menu by adding your first product.
            </p>
          </div>
          <Button
            size="sm"
            onClick={onAdd}
            className="rounded-xl bg-action text-action-foreground hover:bg-action/90 gap-1.5 mt-1"
          >
            <Plus size={13} /> Add your first product
          </Button>
        </>
      )}
    </div>
  );
}