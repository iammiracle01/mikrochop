'use client';

import { ChefHat, Plus, X, Info, AlertTriangle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { Section } from './edit-primitives';
import type { IngredientFormItem } from '../page';

interface Props {
  ingredients: IngredientFormItem[];
  onUpdate: (idx: number, patch: Partial<IngredientFormItem>) => void;
  onRemove: (idx: number) => void;
  onAdd: () => void;
}

export function EditIngredients({ ingredients, onUpdate, onRemove, onAdd }: Props) {
  const active  = ingredients.filter(i => !i.isDeleted);
  const pending = ingredients.filter(i => i.isDeleted && !i.isNew);

  return (
    <Section
      icon={ChefHat}
      iconCls="bg-growth/8 text-growth"
      title="Ingredients"
      description="Used for stock tracking and recipe management."
      aside={
        <Badge variant="outline" className="text-[10px] font-bold text-text-disabled bg-sunken border-border-subtle rounded-full px-2 shrink-0">
          {active.length}
        </Badge>
      }
    >
      <div className="space-y-3">
        {active.length > 0 && (
          <div className="grid grid-cols-[1fr_96px_76px_32px] gap-2 px-1">
            {['Ingredient', 'Quantity', 'Unit', ''].map(h => (
              <p key={h} className="text-[10px] font-bold text-text-disabled uppercase tracking-wider">{h}</p>
            ))}
          </div>
        )}

        {ingredients.map((item, idx) => {
          if (item.isDeleted) return null;
          return (
            <div key={item.linkId ?? `new-${idx}`} className="grid grid-cols-[1fr_96px_76px_32px] gap-2 items-center">
              <div className="relative">
                <Input value={item.ingredientName} onChange={e => onUpdate(idx, { ingredientName: e.target.value })}
                  placeholder="e.g. Chicken breast" readOnly={!item.isNew}
                  className={cn('rounded-xl border-border-subtle text-text-primary placeholder:text-text-disabled focus:border-action/40 focus:ring-2 focus:ring-action/10 text-[13px]',
                    item.isNew ? 'bg-action/3 border-action/20' : 'bg-sunken cursor-default')} />
                {!item.isNew && (
                  <Tooltip>
                    <TooltipTrigger asChild><div className="absolute inset-0 cursor-help" /></TooltipTrigger>
                    <TooltipContent>Remove this row and add a new one to change the ingredient.</TooltipContent>
                  </Tooltip>
                )}
              </div>

              <Input type="number" min="0" step="0.01" value={item.quantity}
                onChange={e => onUpdate(idx, { quantity: e.target.value })} placeholder="200"
                className={cn('rounded-xl border-border-subtle text-text-primary placeholder:text-text-disabled focus:border-action/40 focus:ring-2 focus:ring-action/10 tabular-nums text-[13px]',
                  item.isNew ? 'bg-action/3 border-action/20' : 'bg-sunken')} />

              <Input value={item.unit} readOnly placeholder="—"
                className="rounded-xl bg-sunken border-border-subtle text-text-disabled text-[13px] cursor-default" />

              <Tooltip>
                <TooltipTrigger asChild>
                  <button onClick={() => onRemove(idx)}
                    className="w-8 h-8 rounded-lg flex items-center justify-center text-text-disabled hover:text-critical hover:bg-critical/8 border border-transparent hover:border-critical/15 transition-all">
                    <X size={13} />
                  </button>
                </TooltipTrigger>
                <TooltipContent>Remove ingredient</TooltipContent>
              </Tooltip>
            </div>
          );
        })}

        {active.some(i => i.isNew) && (
          <div className="flex items-start gap-2 rounded-xl bg-info/5 border border-info/15 px-4 py-3">
            <Info size={12} className="text-info mt-0.5 shrink-0" />
            <p className="text-[11px] text-info leading-relaxed">
              New ingredients must match existing records by name. Create them in the Ingredients section first.
            </p>
          </div>
        )}

        {active.length === 0 && (
          <div className="rounded-xl border border-dashed border-border-subtle bg-sunken/50 py-8 flex flex-col items-center gap-2 text-text-disabled">
            <ChefHat size={20} />
            <p className="text-[12px] font-semibold">No ingredients yet</p>
          </div>
        )}

        <button onClick={onAdd}
          className="w-full h-11 rounded-xl border-2 border-dashed border-border-subtle hover:border-growth/30 bg-sunken/50 hover:bg-growth/5 flex items-center justify-center gap-2 text-text-disabled hover:text-growth transition-all text-[12px] font-semibold">
          <Plus size={14} /> Add ingredient
        </button>

        {pending.length > 0 && (
          <div className="flex items-start gap-2.5 rounded-xl bg-critical/5 border border-critical/15 px-4 py-3">
            <AlertTriangle size={13} className="text-critical shrink-0 mt-0.5" />
            <p className="text-[11px] text-critical leading-relaxed">
              <strong>{pending.length}</strong> ingredient{pending.length !== 1 ? 's' : ''} will be permanently removed on save.
            </p>
          </div>
        )}

        {active.filter(i => i.ingredientName).length > 0 && (
          <div className="rounded-xl bg-growth/5 border border-growth/15 px-4 py-3">
            <p className="text-[10px] font-bold uppercase tracking-wider text-growth mb-2">Recipe summary</p>
            <div className="flex flex-wrap gap-x-4 gap-y-1">
              {active.filter(i => i.ingredientName).map((item, i) => (
                <span key={i} className="text-[11px] text-text-secondary">
                  <strong className="text-text-primary font-semibold">{item.quantity || '?'}{item.unit}</strong>{' '}
                  {item.ingredientName}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </Section>
  );
}