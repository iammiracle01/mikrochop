'use client';

import {
  DollarSign, BarChart2, Receipt,
  TrendingUp, Percent,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Tag } from 'lucide-react';
import { formatCurrency } from '@/lib/utils/format';

interface Props {
  price: number;
  compareAt: number | null;
  cost: number | null;
  profit: number | null;
  margin: number | null;
  hasDiscount: boolean;
  discountPct: number;
}

export function DetailPricing({
  price, compareAt, cost, profit, margin, hasDiscount, discountPct,
}: Props) {
  return (
    <Card className="rounded-2xl border-border-subtle bg-elevated p-5">
      <div className="flex items-center gap-2.5 mb-4">
        <div className="w-7 h-7 rounded-lg bg-action/8 text-action flex items-center justify-center">
          <Tag size={13} />
        </div>
        <h2 className="text-[13px] font-bold text-text-primary">Pricing breakdown</h2>
      </div>

      <div>
        {[
          {
            Icon: DollarSign, iconCls: 'text-action', label: 'Selling price',
            content: <span className="text-[13px] font-black text-text-primary tabular-nums">{formatCurrency(price)}</span>,
          },
          {
            Icon: BarChart2, iconCls: 'text-text-disabled', label: 'Compare-at price',
            content: compareAt !== null
              ? <span className="text-[13px] font-semibold text-text-secondary tabular-nums line-through">{formatCurrency(compareAt)}</span>
              : <span className="text-[12px] text-text-disabled">Not set</span>,
          },
          {
            Icon: Receipt, iconCls: 'text-text-disabled', label: 'Cost price',
            content: cost !== null
              ? <span className="text-[13px] font-semibold text-text-secondary tabular-nums">{formatCurrency(cost)}</span>
              : <span className="text-[12px] text-text-disabled">Not set</span>,
          },
          {
            Icon: TrendingUp, iconCls: 'text-growth', label: 'Profit / unit',
            content: profit !== null
              ? <span className="text-[13px] font-black text-growth tabular-nums">{formatCurrency(profit)}</span>
              : <span className="text-[12px] text-text-disabled">—</span>,
          },
          {
            Icon: Percent,
            iconCls: margin !== null
              ? margin > 50 ? 'text-growth' : margin > 20 ? 'text-info' : 'text-attention'
              : 'text-text-disabled',
            label: 'Gross margin',
            content: margin !== null
              ? <span className={cn('text-[13px] font-black tabular-nums', margin > 50 ? 'text-growth' : margin > 20 ? 'text-info' : 'text-attention')}>{margin}%</span>
              : <span className="text-[12px] text-text-disabled">—</span>,
          },
          {
            Icon: BarChart2, iconCls: 'text-critical', label: 'Discount',
            content: hasDiscount
              ? <Badge className="bg-critical/10 text-critical border-critical/20 border text-[10px] font-bold rounded-lg">{discountPct}% off</Badge>
              : <span className="text-[12px] text-text-disabled">No discount</span>,
          },
        ].map(({ Icon, iconCls, label, content }) => (
          <div key={label} className="flex items-center justify-between gap-4 py-3 border-b border-border-subtle last:border-0">
            <div className="flex items-center gap-2.5 shrink-0">
              <Icon size={13} className={iconCls} />
              <span className="text-[12px] text-text-secondary">{label}</span>
            </div>
            <div className="flex-1 flex justify-end">{content}</div>
          </div>
        ))}
      </div>
    </Card>
  );
}