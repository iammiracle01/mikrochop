'use client';

import { ChefHat } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';

interface Ingredient {
  id?: string;
  quantity?: number | string | null;
  ingredient?: { name?: string | null; unit?: string | null } | null;
}

export function DetailIngredients({ ingredients }: { ingredients: Ingredient[] }) {
  if (ingredients.length === 0) return null;

  return (
    <Card className="rounded-2xl border-border-subtle bg-elevated p-5">
      <div className="flex items-center gap-2.5 mb-4">
        <div className="w-7 h-7 rounded-lg bg-growth/8 text-growth flex items-center justify-center">
          <ChefHat size={13} />
        </div>
        <h2 className="text-[13px] font-bold text-text-primary">Ingredients</h2>
        <Badge variant="outline" className="ml-auto text-[10px] font-bold text-text-disabled bg-sunken border-border-subtle rounded-full px-2">
          {ingredients.length}
        </Badge>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
        {ingredients.map((item, i) => (
          <div key={item.id ?? i}
            className="rounded-xl bg-sunken border border-border-subtle px-3.5 py-3 hover:border-growth/25 hover:bg-growth/5 transition-colors">
            <p className="text-[10px] font-bold text-text-disabled uppercase tracking-wide truncate">
              {item.ingredient?.name ?? 'Unknown'}
            </p>
            <p className="text-[16px] font-black text-text-primary mt-1 leading-none tabular-nums">
              {item.quantity ?? '—'}
              {item.ingredient?.unit && (
                <span className="text-[11px] font-medium text-text-disabled ml-1">
                  {item.ingredient.unit}
                </span>
              )}
            </p>
          </div>
        ))}
      </div>
    </Card>
  );
}