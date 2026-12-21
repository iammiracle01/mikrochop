// analytics/page.tsx — editorial analytics with Recharts
'use client';

import { useState } from 'react';
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart,
  XAxis, YAxis,
} from 'recharts';
import { BarChart3, AlertTriangle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { formatCurrency } from '@/lib/utils/format';
import { useAnalytics } from '@/lib/hooks/use-dashboard';
import { RequirePermission } from '../_components/require-permission';
import {
  ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig,
} from '@/components/ui/chart';

const RANGES = [
  { days: 7,  label: '7 days'  },
  { days: 30, label: '30 days' },
  { days: 90, label: '90 days' },
];

const TYPE_LABEL: Record<string, string> = {
  DINE_IN: 'Dine-in', TAKEAWAY: 'Takeaway',
};
// Neutral graphite shades + one growth accent — no rainbow.
const TYPE_COLORS = ['var(--growth)', 'var(--text-tertiary)', 'var(--border-strong)', 'var(--text-primary)'];

interface Analytics {
  range: { days: number };
  totals: { revenue: number; orders: number; avgOrder: number };
  daily: { date: string; revenue: number; orders: number }[];
  byType: { type: string; orders: number; revenue: number }[];
  topProducts: { name: string; revenue: number; quantity: number }[];
}

const revenueConfig = { revenue: { label: 'Revenue', color: 'var(--growth)' } } satisfies ChartConfig;
const ordersConfig  = { orders:  { label: 'Orders',  color: 'var(--text-tertiary)' } } satisfies ChartConfig;

export default function AnalyticsPage() {
  const [days, setDays] = useState(30);
  const { data, isLoading, error } = useAnalytics(String(days)) as {
    data: Analytics | undefined; isLoading: boolean; error: unknown;
  };

  const fmtDate = (v: string) =>
    new Date(v).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

  return (
    <RequirePermission permission="analytics.view">
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-7 pb-12">
      <header className="flex items-start justify-between gap-4 flex-wrap mb-5">
        <p className="text-[13px] text-text-secondary max-w-md leading-relaxed">
          How your store is performing — revenue, order volume, channels, and
          your best sellers.
        </p>
        <div className="inline-flex items-center gap-1 rounded-full border border-border-subtle bg-card p-1">
          {RANGES.map((r) => (
            <button
              key={r.days}
              type="button"
              onClick={() => setDays(r.days)}
              className={cn(
                'h-7 px-3 rounded-full text-[12px] font-semibold transition-colors',
                days === r.days ? 'bg-primary text-primary-foreground' : 'text-text-tertiary hover:text-text-primary',
              )}
            >
              {r.label}
            </button>
          ))}
        </div>
      </header>

      {/* KPI ribbon */}
      <div className="rounded-xl border border-border-subtle bg-card mb-5 px-4 py-3 flex items-center gap-5 flex-wrap text-[12px]">
        <Kpi label="Revenue" value={data ? formatCurrency(data.totals.revenue) : '—'} loading={isLoading} />
        <span className="h-8 w-px bg-border-subtle" />
        <Kpi label="Orders" value={data ? String(data.totals.orders) : '—'} loading={isLoading} />
        <span className="h-8 w-px bg-border-subtle" />
        <Kpi label="Avg order" value={data ? formatCurrency(data.totals.avgOrder) : '—'} loading={isLoading} />
      </div>

      {error ? (
        <div className="flex items-center gap-3 rounded-xl border border-critical/25 bg-critical/5 px-4 py-3">
          <AlertTriangle size={15} className="text-critical shrink-0" />
          <p className="text-[12px] text-critical font-medium">Couldn't load analytics.</p>
        </div>
      ) : isLoading ? (
        <ChartSkeleton />
      ) : !data || data.totals.orders === 0 ? (
        <EmptyState />
      ) : (
        <div className="space-y-5">
          {/* Revenue area — full width */}
          <Card title="Revenue" subtitle={`Last ${data.range.days} days`}>
            <ChartContainer config={revenueConfig} className="h-64 w-full">
              <AreaChart data={data.daily} margin={{ left: 4, right: 8, top: 8 }}>
                <defs>
                  <linearGradient id="fillRevenue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--growth)" stopOpacity={0.25} />
                    <stop offset="100%" stopColor="var(--growth)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} stroke="var(--border-subtle)" />
                <XAxis dataKey="date" tickFormatter={fmtDate} tickLine={false} axisLine={false} minTickGap={32} tickMargin={8} className="text-[10px]" />
                <YAxis tickFormatter={(v) => formatCurrency(Number(v))} tickLine={false} axisLine={false} width={64} className="text-[10px]" />
                <ChartTooltip content={<ChartTooltipContent labelFormatter={(l) => fmtDate(String(l))} />} />
                <Area dataKey="revenue" type="monotone" stroke="var(--growth)" strokeWidth={2} fill="url(#fillRevenue)" />
              </AreaChart>
            </ChartContainer>
          </Card>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {/* Orders bar */}
            <div className="lg:col-span-2">
              <Card title="Orders" subtitle="Per day">
                <ChartContainer config={ordersConfig} className="h-56 w-full">
                  <BarChart data={data.daily} margin={{ left: 4, right: 8, top: 8 }}>
                    <CartesianGrid vertical={false} stroke="var(--border-subtle)" />
                    <XAxis dataKey="date" tickFormatter={fmtDate} tickLine={false} axisLine={false} minTickGap={32} tickMargin={8} className="text-[10px]" />
                    <YAxis allowDecimals={false} tickLine={false} axisLine={false} width={28} className="text-[10px]" />
                    <ChartTooltip content={<ChartTooltipContent labelFormatter={(l) => fmtDate(String(l))} />} />
                    <Bar dataKey="orders" fill="var(--text-tertiary)" radius={[3, 3, 0, 0]} maxBarSize={28} />
                  </BarChart>
                </ChartContainer>
              </Card>
            </div>

            {/* Order type donut */}
            <Card title="Order types" subtitle="By revenue">
              {data.byType.length === 0 ? (
                <p className="text-[12px] text-text-disabled py-8 text-center">No data.</p>
              ) : (
                <>
                  <ChartContainer config={{}} className="h-40 w-full">
                    <PieChart>
                      <ChartTooltip content={<ChartTooltipContent nameKey="type" />} />
                      <Pie data={data.byType} dataKey="revenue" nameKey="type" innerRadius={42} outerRadius={64} paddingAngle={2} strokeWidth={0}>
                        {data.byType.map((_, i) => <Cell key={i} fill={TYPE_COLORS[i % TYPE_COLORS.length]} />)}
                      </Pie>
                    </PieChart>
                  </ChartContainer>
                  <div className="mt-3 space-y-1.5">
                    {data.byType.map((t, i) => (
                      <div key={t.type} className="flex items-center gap-2 text-[11.5px]">
                        <span className="h-2 w-2 rounded-full shrink-0" style={{ background: TYPE_COLORS[i % TYPE_COLORS.length] }} />
                        <span className="text-text-secondary flex-1">{TYPE_LABEL[t.type] ?? t.type}</span>
                        <span className="text-text-primary font-medium tabular-nums">{formatCurrency(t.revenue)}</span>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </Card>
          </div>

          {/* Top products */}
          <Card title="Top products" subtitle="By revenue">
            {data.topProducts.length === 0 ? (
              <p className="text-[12px] text-text-disabled py-4">No sales yet.</p>
            ) : (
              <div className="space-y-2.5">
                {data.topProducts.map((p) => {
                  const max = data.topProducts[0]?.revenue || 1;
                  const pct = Math.max(4, Math.round((p.revenue / max) * 100));
                  return (
                    <div key={p.name} className="flex items-center gap-3">
                      <span className="w-40 truncate text-[12.5px] text-text-primary shrink-0">{p.name}</span>
                      <div className="flex-1 h-5 rounded-md bg-sunken overflow-hidden">
                        <div className="h-full rounded-md bg-growth/70" style={{ width: `${pct}%` }} />
                      </div>
                      <span className="w-24 text-right text-[12px] font-medium text-text-primary tabular-nums shrink-0">{formatCurrency(p.revenue)}</span>
                      <span className="w-14 text-right text-[11px] text-text-disabled tabular-nums shrink-0">{p.quantity} sold</span>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
        </div>
      )}
    </div>
    </RequirePermission>
  );
}

// ─── bits ────────────────────────────────────────────────────────────────

function Kpi({ label, value, loading }: { label: string; value: string; loading: boolean }) {
  return (
    <div>
      <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-text-disabled">{label}</p>
      {loading ? (
        <div className="h-5 w-20 rounded bg-sunken animate-pulse mt-1" />
      ) : (
        <p className="font-display text-[18px] font-extrabold leading-none tracking-tight tabular-nums text-text-primary mt-0.5">{value}</p>
      )}
    </div>
  );
}

function Card({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <section className="rounded-xl border border-border-subtle bg-card p-4 sm:p-5">
      <div className="flex items-baseline justify-between mb-4">
        <h2 className="font-display text-[12px] font-bold uppercase tracking-[0.2em] text-text-tertiary">{title}</h2>
        {subtitle && <span className="text-[10.5px] text-text-disabled">{subtitle}</span>}
      </div>
      {children}
    </section>
  );
}

function ChartSkeleton() {
  return (
    <div className="space-y-5 animate-pulse">
      <div className="h-72 rounded-xl border border-border-subtle bg-card" />
      <div className="grid lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 h-64 rounded-xl border border-border-subtle bg-card" />
        <div className="h-64 rounded-xl border border-border-subtle bg-card" />
      </div>
    </div>
  );
}

function EmptyState() {
  return (
    <div className="rounded-2xl border border-dashed border-border-subtle bg-card/40 px-6 py-16 text-center">
      <div className="flex h-12 w-12 mx-auto items-center justify-center rounded-full border border-border-subtle bg-card mb-4">
        <BarChart3 size={18} className="text-text-tertiary" />
      </div>
      <p className="font-display text-[18px] font-extrabold text-text-primary tracking-tight">No data yet</p>
      <p className="mt-1.5 text-[12.5px] text-text-tertiary max-w-sm mx-auto">
        Once you start taking orders, your revenue and sales trends will appear here.
      </p>
    </div>
  );
}
