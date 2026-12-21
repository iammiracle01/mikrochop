'use client';

import { Tag, BarChart2, Percent, TrendingUp, DollarSign, Info } from 'lucide-react';
import { cn } from '@/lib/utils';
import { formatCurrency } from '@/lib/utils/format';
import { Section, Field, PriceInput } from './edit-primitives';

interface Props {
  price: string;
  compareAtPrice: string;
  costPrice: string;
  onChangePrice: (v: string) => void;
  onChangeCompareAt: (v: string) => void;
  onChangeCost: (v: string) => void;
}

function deriveMargin(price: string, cost: string) {
  const p = parseFloat(price);
  const c = parseFloat(cost);
  if (!p || !c || isNaN(p) || isNaN(c) || p <= 0) return null;
  return { margin: Math.round((1 - c / p) * 100), profit: p - c };
}

export function EditPricing({
  price, compareAtPrice, costPrice,
  onChangePrice, onChangeCompareAt, onChangeCost,
}: Props) {
  const margin      = deriveMargin(price, costPrice);
  const hasDiscount = compareAtPrice && price
    && parseFloat(compareAtPrice) > parseFloat(price);
  const discountPct = hasDiscount
    ? Math.round((1 - parseFloat(price) / parseFloat(compareAtPrice)) * 100)
    : 0;

  return (
    <Section
      icon={Tag}
      iconCls="bg-growth/8 text-growth"
      title="Pricing"
      description="Selling price is required. Compare-at and cost prices are optional."
    >
      <div className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Field label="Selling price" required>
            <PriceInput value={price} onChange={onChangePrice} />
          </Field>
          <Field label="Compare-at price" hint="Shown as original">
            <PriceInput value={compareAtPrice} onChange={onChangeCompareAt} />
          </Field>
          <Field label="Cost price" hint="Not shown to customers">
            <PriceInput value={costPrice} onChange={onChangeCost} />
          </Field>
        </div>

        {margin !== null && (
          <div className={cn(
            'rounded-xl border px-4 py-3.5 space-y-2',
            margin.margin > 50 ? 'bg-growth/5 border-growth/20' : margin.margin > 20 ? 'bg-info/5 border-info/20' : 'bg-attention/5 border-attention/20',
          )}>
            <p className="text-[10px] font-bold uppercase tracking-wider text-text-disabled flex items-center gap-1.5">
              <BarChart2 size={10} /> Margin preview
            </p>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <p className="text-[10px] text-text-disabled flex items-center gap-1"><Percent size={9} /> Margin</p>
                <p className={cn('text-[18px] font-black tabular-nums leading-tight',
                  margin.margin > 50 ? 'text-growth' : margin.margin > 20 ? 'text-info' : 'text-attention')}>
                  {margin.margin}%
                </p>
              </div>
              <div>
                <p className="text-[10px] text-text-disabled flex items-center gap-1"><TrendingUp size={9} /> Profit/unit</p>
                <p className="text-[18px] font-black text-text-primary tabular-nums leading-tight">
                  {formatCurrency(margin.profit)}
                </p>
              </div>
              {hasDiscount && (
                <div>
                  <p className="text-[10px] text-text-disabled flex items-center gap-1"><DollarSign size={9} /> Discount</p>
                  <p className="text-[18px] font-black text-critical tabular-nums leading-tight">
                    {discountPct}%<span className="text-[11px] font-semibold ml-1">off</span>
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {hasDiscount && (
          <div className="flex items-center gap-2 p-3 rounded-xl bg-sunken border border-border-subtle">
            <Info size={13} className="text-text-disabled shrink-0" />
            <p className="text-[11px] text-text-secondary leading-relaxed">
              Customers will see a{' '}
              <strong className="text-critical">{discountPct}% discount</strong>{' '}
              — saving{' '}
              <strong className="text-text-primary">
                {formatCurrency(parseFloat(compareAtPrice) - parseFloat(price))}
              </strong>{' '}
              off the original price.
            </p>
          </div>
        )}
      </div>
    </Section>
  );
}