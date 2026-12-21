'use client';

import { Package, ChefHat, Plus, Trash2, AlertTriangle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { formatCurrency } from '@/lib/utils/format';
import { Section, Field, PriceInput } from './edit-primitives';
import type { VariantFormItem } from '../page';


interface Props {
  variants: VariantFormItem[];
  basePrice: string;
  onUpdate: (idx: number, patch: Partial<VariantFormItem>) => void;
  onRemove: (idx: number) => void;
  onAdd: () => void;
}

export function EditVariants({ variants, basePrice, onUpdate, onRemove, onAdd }: Props) {
  const active  = variants.filter(v => !v.isDeleted);
  const pending = variants.filter(v => v.isDeleted && !v.isNew);

  return (
    <Section
      icon={Package}
      iconCls="bg-action/8 text-action"
      title="Variants"
      description="Different versions — sizes, options, etc. Each can have its own price."
      aside={
        <Badge variant="outline" className="text-[10px] font-bold text-text-disabled bg-sunken border-border-subtle rounded-full px-2 shrink-0">
          {active.length}
        </Badge>
      }
    >
      <div className="space-y-3">
        {variants.map((v, idx) => {
          if (v.isDeleted) return null;
          const diff = v.price && basePrice ? parseFloat(v.price) - parseFloat(basePrice) : null;

          return (
            <div key={v.id ?? `new-${idx}`} className={cn(
              'rounded-xl border overflow-hidden transition-all',
              v.isNew ? 'border-action/25 bg-action/3' : 'border-border-subtle bg-sunken',
            )}>
              {/* Header */}
              <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-border-subtle">
                <div className="flex items-center gap-2.5">
                  <div className={cn('w-7 h-7 rounded-lg flex items-center justify-center border',
                    v.isActive ? 'bg-action/10 border-action/20 text-action' : 'bg-elevated border-border-subtle text-text-disabled')}>
                    <ChefHat size={13} />
                  </div>
                  <div>
                    <p className="text-[12px] font-bold text-text-primary">
                      {v.name || <span className="text-text-disabled italic font-normal">Unnamed variant</span>}
                    </p>
                    {v.isNew && <span className="text-[10px] font-bold text-action">New</span>}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <button onClick={() => onUpdate(idx, { isActive: !v.isActive })}
                        className={cn('text-[10px] font-bold rounded-full px-2.5 py-1 border transition-all',
                          v.isActive ? 'text-growth bg-growth/8 border-growth/20' : 'text-text-disabled bg-elevated border-border-subtle')}>
                        {v.isActive ? 'Active' : 'Inactive'}
                      </button>
                    </TooltipTrigger>
                    <TooltipContent>Toggle variant availability</TooltipContent>
                  </Tooltip>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <button onClick={() => onRemove(idx)}
                        className="w-7 h-7 rounded-lg flex items-center justify-center text-text-disabled hover:text-critical hover:bg-critical/8 border border-transparent hover:border-critical/15 transition-all">
                        <Trash2 size={13} />
                      </button>
                    </TooltipTrigger>
                    <TooltipContent>Remove variant</TooltipContent>
                  </Tooltip>
                </div>
              </div>

              {/* Fields */}
              <div className="p-4 space-y-3">
                <Field label="Variant name" required>
                  <Input value={v.name} onChange={e => onUpdate(idx, { name: e.target.value })}
                    placeholder="e.g. Large, Spicy…"
                    className="rounded-xl bg-elevated border-border-subtle text-text-primary placeholder:text-text-disabled focus:border-action/40 focus:ring-2 focus:ring-action/10" />
                </Field>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <Field label="Price" required>
                    <PriceInput value={v.price} onChange={val => onUpdate(idx, { price: val })} />
                    {diff !== null && !isNaN(diff) && diff !== 0 && (
                      <p className={cn('text-[10px] font-semibold mt-1 tabular-nums', diff > 0 ? 'text-growth' : 'text-critical')}>
                        {diff > 0 ? '+' : ''}{formatCurrency(diff)} vs base
                      </p>
                    )}
                  </Field>

                  <Field label="SKU">
                    <Input value={v.sku} onChange={e => onUpdate(idx, { sku: e.target.value })} placeholder="CHK-LG"
                      className="rounded-xl bg-elevated border-border-subtle text-text-primary placeholder:text-text-disabled focus:border-action/40 focus:ring-2 focus:ring-action/10 font-mono text-[12px]" />
                  </Field>

                  <Field label="Prep time">
                    <div className="relative">
                      <Input type="number" min="0" value={v.prepTime} onChange={e => onUpdate(idx, { prepTime: e.target.value })}
                        className="pr-11 rounded-xl bg-elevated border-border-subtle text-text-primary placeholder:text-text-disabled focus:border-action/40 focus:ring-2 focus:ring-action/10 tabular-nums" />
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] text-text-disabled pointer-events-none">min</span>
                    </div>
                  </Field>

                  <Field label="Calories">
                    <div className="relative">
                      <Input type="number" min="0" value={v.calories} onChange={e => onUpdate(idx, { calories: e.target.value })}
                        className="pr-12 rounded-xl bg-elevated border-border-subtle text-text-primary placeholder:text-text-disabled focus:border-action/40 focus:ring-2 focus:ring-action/10 tabular-nums" />
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] text-text-disabled pointer-events-none">kcal</span>
                    </div>
                  </Field>
                </div>
              </div>
            </div>
          );
        })}

        {active.length === 0 && (
          <div className="rounded-xl border border-dashed border-border-subtle bg-sunken/50 py-8 flex flex-col items-center gap-2 text-text-disabled">
            <Package size={20} />
            <p className="text-[12px] font-semibold">No variants yet</p>
          </div>
        )}

        <button onClick={onAdd}
          className="w-full h-11 rounded-xl border-2 border-dashed border-border-subtle hover:border-action/30 bg-sunken/50 hover:bg-action/5 flex items-center justify-center gap-2 text-text-disabled hover:text-action transition-all text-[12px] font-semibold">
          <Plus size={14} /> Add variant
        </button>

        {pending.length > 0 && (
          <div className="flex items-start gap-2.5 rounded-xl bg-critical/5 border border-critical/15 px-4 py-3">
            <AlertTriangle size={13} className="text-critical shrink-0 mt-0.5" />
            <p className="text-[11px] text-critical leading-relaxed">
              <strong>{pending.length}</strong> variant{pending.length !== 1 ? 's' : ''} will be permanently removed on save.
            </p>
          </div>
        )}
      </div>
    </Section>
  );
}