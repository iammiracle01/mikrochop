'use client';

import { cn } from '@/lib/utils';
import { formatCurrency } from '@/lib/utils/format';

interface Props {
  orders: number;
  revenue: number;
  price: number;
  margin: number | null;
  profit: number | null;
}

export function DetailStats({ orders, revenue, price, margin, profit }: Props) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
      <StatTile label="Total orders" value={orders} sub="all time" valueClass="text-action" />
      <StatTile label="Gross revenue" value={formatCurrency(revenue)} sub={`${orders} × ${formatCurrency(price)}`} valueClass="text-growth" />
      {margin !== null ? (
        <StatTile
          label="Gross margin"
          value={`${margin}%`}
          sub="per unit sold"
          valueClass={margin > 50 ? 'text-growth' : margin > 20 ? 'text-info' : 'text-attention'}
        />
      ) : (
        <StatTile label="Gross margin" value="—" sub="cost price not set" />
      )}
      {profit !== null && orders > 0 ? (
        <StatTile label="Net profit" value={formatCurrency(profit * orders)} sub="all orders combined" valueClass="text-growth" />
      ) : (
        <StatTile label="Net profit" value="—" sub="no orders yet" />
      )}
    </div>
  );
}

function StatTile({ label, value, sub, valueClass = 'text-text-primary' }: {
  label: string;
  value: React.ReactNode;
  sub?: string;
  valueClass?: string;
}) {
  return (
    <div className="bg-sunken rounded-2xl border border-border-subtle px-4 py-4 flex flex-col gap-1">
      <p className="text-[10px] font-bold uppercase tracking-widest text-text-disabled">{label}</p>
      <p className={cn('text-2xl font-black tabular-nums leading-none', valueClass)}>{value}</p>
      {sub && <p className="text-[11px] text-text-disabled">{sub}</p>}
    </div>
  );
}