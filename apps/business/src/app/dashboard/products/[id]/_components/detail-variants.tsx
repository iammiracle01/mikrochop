'use client';

import { cn } from '@/lib/utils';
import { ChefHat, Clock3, Zap } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { formatCurrency } from '@/lib/utils/format';

interface Variant {
  id?: string;
  name?: string | null;
  price?: number | string | null;
  isActive?: boolean;
  calories?: number | null;
  prepTime?: number | null;
}

export function DetailVariants({ variants, basePrice }: { variants: Variant[]; basePrice: number }) {
  if (variants.length === 0) return null;

  return (
    <Card className="rounded-2xl border-border-subtle bg-elevated p-5">
      <div className="flex items-center gap-2.5 mb-4">
        <div className="w-7 h-7 rounded-lg bg-action/8 text-action flex items-center justify-center">
          <ChefHat size={13} />
        </div>
        <h2 className="text-[13px] font-bold text-text-primary">Variants</h2>
        <Badge variant="outline" className="ml-auto text-[10px] font-bold text-text-disabled bg-sunken border-border-subtle rounded-full px-2">
          {variants.length}
        </Badge>
      </div>

      <div className="space-y-2">
        {variants.map((v, i) => {
          const active = v.isActive !== false;
          const vPrice = Number(v.price ?? 0);
          const diff   = vPrice - basePrice;

          return (
            <div key={v.id ?? i} className={cn(
              'flex items-center gap-4 rounded-xl border px-4 py-3.5 transition-colors',
              active
                ? 'border-border-subtle bg-sunken hover:border-action/20 hover:bg-action/3'
                : 'border-border-subtle bg-sunken opacity-50',
            )}>
              <div className={cn('w-9 h-9 rounded-xl flex items-center justify-center shrink-0',
                active ? 'bg-action/10 border border-action/15' : 'bg-elevated border border-border-subtle')}>
                <ChefHat size={14} className={active ? 'text-action' : 'text-text-disabled'} />
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <p className="text-[13px] font-semibold text-text-primary truncate">
                    {v.name ?? 'Unnamed variant'}
                  </p>
                  {!active && (
                    <Badge variant="outline" className="text-[9px] font-bold text-text-disabled bg-sunken border-border-subtle rounded-full px-1.5 shrink-0">
                      Inactive
                    </Badge>
                  )}
                </div>
                <div className="flex items-center gap-3 mt-0.5">
                  {v.prepTime != null && (
                    <span className="text-[11px] text-text-disabled flex items-center gap-1">
                      <Clock3 size={9} /> {v.prepTime}m
                    </span>
                  )}
                  {v.calories != null && (
                    <span className="text-[11px] text-text-disabled flex items-center gap-1">
                      <Zap size={9} /> {v.calories} kcal
                    </span>
                  )}
                </div>
              </div>

              <div className="text-right shrink-0">
                <p className="text-[14px] font-black text-text-primary tabular-nums">
                  {formatCurrency(vPrice)}
                </p>
                {diff !== 0 && (
                  <p className={cn('text-[11px] font-semibold tabular-nums', diff > 0 ? 'text-growth' : 'text-critical')}>
                    {diff > 0 ? '+' : ''}{formatCurrency(diff)}
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}