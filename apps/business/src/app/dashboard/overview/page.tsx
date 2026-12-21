'use client';

import { useState, useMemo }   from 'react';
import { useRouter }           from 'next/navigation';
import { useBootstrap, useAnalytics } from '@/lib/hooks/use-dashboard';
import { useActiveTenant }     from '@/lib/stores/auth-store';
import { formatCurrency }      from '@/lib/utils/format';
import { cn }                  from '@/lib/utils';
import {
  TrendingUp, TrendingDown, ShoppingCart, Users, Package,
  AlertTriangle, ArrowUpRight, BarChart3, Target,
  DollarSign, Activity, PieChart, LineChart,
  Clock, CalendarDays, type LucideIcon,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart, Area,
  BarChart, Bar,
  LineChart as RechartsLineChart, Line,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  Cell,
  PieChart as RechartsPieChart, Pie,
} from 'recharts';

// ── Period config ────────────────────────────────────────────────────────────

type Period = 'today' | 'last7' | 'last30' | 'last90';

const PERIODS: { value: Period; label: string }[] = [
  { value: 'today',  label: 'Today'    },
  { value: 'last7',  label: 'Last 7d'  },
  { value: 'last30', label: 'Last 30d' },
  { value: 'last90', label: 'Last 90d' },
];

// ── Colour palette (all CSS vars from design system) ────────────────────────

const C = {
  growth:    'var(--color-growth)',
  action:    'var(--color-action)',
  premium:   'var(--color-premium)',
  attention: 'var(--color-attention)',
  critical:  'var(--color-critical)',
  info:      'var(--color-info)',
};

const TYPE_COLORS: Record<string, string> = {
  DINE_IN:  C.action,
  TAKEAWAY: C.premium,
  PICKUP:   C.growth,
};

const TOOLTIP_STYLE = {
  background:   'var(--color-elevated)',
  border:       '1px solid var(--color-border-subtle)',
  borderRadius: 10,
  fontSize:     11,
  boxShadow:    '0 4px 16px rgba(0,0,0,.12)',
};

const AXIS_TICK = { fontSize: 9, fill: 'var(--color-text-disabled)' };

const SURFACE = 'bg-elevated rounded-2xl border border-border-subtle';

// ═══════════════════════════════════════════════════════════════════════════════
// PAGE
// ═══════════════════════════════════════════════════════════════════════════════

export default function AnalyticsPage() {
  const router     = useRouter();
  const membership = useActiveTenant();
  const [period, setPeriod] = useState<Period>('last30');

  const { data: bootstrap, isLoading: bsLoading } = useBootstrap();
  const { data: analytics,  isLoading: anLoading  } = useAnalytics(period);

  const stats   = bootstrap?.dashboard;
  const profile = bootstrap?.profile;
  const tenantName = profile?.name ?? (membership as any)?.tenant?.name ?? '—';
  const loading    = (bsLoading && !stats) || (anLoading && !analytics);

  // ── Computed from bootstrap ────────────────────────────────────
  const insights = useMemo(() => {
    if (!stats) return null;
    const { today, month } = stats;
    const now          = new Date();
    const dayOfMonth   = now.getDate();
    const daysInMonth  = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    const daysLeft     = daysInMonth - dayOfMonth;
    const monthPct     = Math.round((dayOfMonth / daysInMonth) * 100);
    const dailyAvgRev  = dayOfMonth > 0 ? month.revenue / dayOfMonth : 0;
    const dailyAvgOrd  = dayOfMonth > 0 ? month.orders  / dayOfMonth : 0;
    const aovToday     = today.orders  > 0 ? today.revenue  / today.orders  : 0;
    const aovMonth     = month.orders  > 0 ? month.revenue  / month.orders  : 0;
    const revVsAvg     = dailyAvgRev > 0 ? Math.round(((today.revenue - dailyAvgRev) / dailyAvgRev) * 100) : null;
    const ordVsAvg     = dailyAvgOrd > 0 ? Math.round(((today.orders  - dailyAvgOrd) / dailyAvgOrd) * 100) : null;
    const projRev      = dailyAvgRev * daysInMonth;
    const projOrd      = Math.round(dailyAvgOrd * daysInMonth);
    return { aovToday, aovMonth, dailyAvgRev, dailyAvgOrd, revVsAvg, ordVsAvg,
             projRev, projOrd, dayOfMonth, daysInMonth, daysLeft, monthPct };
  }, [stats]);

  // ── Hourly data filtered to business hours ─────────────────────
  const hourlyData = useMemo(() => {
    if (!analytics?.byHour) return [];
    const open  = analytics.openingHours?.openHour  ?? 0;
    const close = analytics.openingHours?.closeHour ?? 23;
    return analytics.byHour.filter((h: any) => h.hour >= open && h.hour <= close);
  }, [analytics]);

  const nav = (href: string) => router.push(href);

  return (
    <div className="p-4 sm:p-6 space-y-5 max-w-350 mx-auto">

      {/* ── Header + period picker ────────────────────────────────── */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="space-y-0.5">
          <h1 className="text-lg sm:text-xl font-black text-text-primary leading-tight tracking-tight">
            Analytics
          </h1>
          <p className="text-xs text-text-secondary">
            {tenantName}
            <span className="mx-1.5 text-text-disabled">·</span>
            <span className="text-text-disabled">
              {new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
            </span>
          </p>
        </div>

        {/* Period picker */}
        <div className="flex items-center gap-1 bg-sunken border border-border-subtle rounded-xl p-1">
          {PERIODS.map((p) => (
            <button
              key={p.value}
              onClick={() => setPeriod(p.value)}
              className={cn(
                'px-3 py-1.5 rounded-lg text-[11px] font-semibold transition-all duration-150',
                period === p.value
                  ? 'bg-elevated text-text-primary shadow-sm'
                  : 'text-text-disabled hover:text-text-secondary',
              )}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* ── KPI strip ────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <KpiCard
          label="Revenue"
          value={loading ? null : formatCurrency(analytics?.totals?.revenue ?? 0)}
          sub={loading ? null : `${analytics?.totals?.orders ?? 0} orders`}
          change={period === 'today' ? insights?.revVsAvg : null}
          icon={DollarSign}
          color={C.growth}
          onClick={() => nav('/dashboard/receipts')}
        />
        <KpiCard
          label="Orders"
          value={loading ? null : String(analytics?.totals?.orders ?? 0)}
          sub={loading ? null : `${period === 'today' ? 'today' : `last ${period === 'last7' ? '7' : period === 'last30' ? '30' : '90'} days`}`}
          change={period === 'today' ? insights?.ordVsAvg : null}
          icon={ShoppingCart}
          color={C.action}
          onClick={() => nav('/dashboard/orders')}
        />
        <KpiCard
          label="Avg order value"
          value={loading ? null : formatCurrency(analytics?.totals?.avgOrder ?? 0)}
          sub={loading ? null : 'per order'}
          icon={BarChart3}
          color={C.premium}
        />
        <KpiCard
          label={period === 'today' ? 'Pending now' : 'Low stock alerts'}
          value={loading ? null : String(
            period === 'today'
              ? (stats?.pendingOrders ?? 0)
              : (stats?.lowStockIngredients ?? 0)
          )}
          sub={null}
          icon={period === 'today' ? Clock : AlertTriangle}
          color={(stats?.pendingOrders ?? 0) > 0 || (stats?.lowStockIngredients ?? 0) > 0
            ? C.critical : C.growth}
          onClick={() => nav(period === 'today' ? '/dashboard/orders' : '/dashboard/inventory/ingredients')}
        />
      </div>

      {/* ── Revenue trend + Orders by type ───────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">

        {/* Revenue trend — area chart */}
        <div className={cn(SURFACE, 'lg:col-span-2 p-5 space-y-4')}>
          <SectionHeader icon={LineChart} label="Revenue trend" color={C.growth} />
          {loading ? <Skel className="h-48 w-full" /> : analytics?.daily?.length ? (
            <div className="h-48">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={analytics.daily} margin={{ top: 4, right: 4, bottom: 0, left: -20 }}>
                  <defs>
                    <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%"  stopColor={C.growth} stopOpacity={0.3} />
                      <stop offset="95%" stopColor={C.growth} stopOpacity={0}   />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border-subtle)" vertical={false} />
                  <XAxis
                    dataKey="date"
                    tick={AXIS_TICK}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(d) => {
                      const dt = new Date(d + 'T00:00:00Z');
                      return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
                    }}
                    interval="preserveStartEnd"
                  />
                  <YAxis
                    tick={AXIS_TICK}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(v) => v >= 1000 ? `₦${(v/1000).toFixed(0)}k` : `₦${v}`}
                  />
                  <Tooltip
                    formatter={((v: any) => [formatCurrency(v), 'Revenue']) as any}
                    labelFormatter={((l: string) => new Date(l + 'T00:00:00Z').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' })) as any}
                    contentStyle={TOOLTIP_STYLE}
                  />
                  <Area type="monotone" dataKey="revenue" stroke={C.growth} strokeWidth={2} fill="url(#revGrad)" dot={false} activeDot={{ r: 4 }} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : <EmptyState label="No revenue data for this period" />}

          {/* Month progress bar — always visible */}
          {insights && (
            <div className="space-y-1.5 pt-1 border-t border-border-subtle">
              <div className="flex justify-between text-[10px] text-text-disabled">
                <span>Month progress — day {insights.dayOfMonth}/{insights.daysInMonth}</span>
                <span>{insights.daysLeft} days left · projected {formatCurrency(insights.projRev)}</span>
              </div>
              <div className="h-1.5 rounded-full bg-border-subtle overflow-hidden">
                <div
                  className="h-full rounded-full bg-growth transition-all duration-700"
                  style={{ width: `${insights.monthPct}%` }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Orders + Revenue dual-line */}
        <div className={cn(SURFACE, 'p-5 space-y-4')}>
          <SectionHeader icon={ShoppingCart} label="Orders per day" color={C.action} />
          {loading ? <Skel className="h-48 w-full" /> : analytics?.daily?.length ? (
            <div className="h-48">
              <ResponsiveContainer width="100%" height="100%">
                <RechartsLineChart data={analytics.daily} margin={{ top: 4, right: 4, bottom: 0, left: -28 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border-subtle)" vertical={false} />
                  <XAxis
                    dataKey="date"
                    tick={AXIS_TICK}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(d) => {
                      const dt = new Date(d + 'T00:00:00Z');
                      return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
                    }}
                    interval="preserveStartEnd"
                  />
                  <YAxis tick={AXIS_TICK} tickLine={false} axisLine={false} allowDecimals={false} />
                  <Tooltip
                    formatter={((v: any, name: string) => [v, name === 'orders' ? 'Orders' : 'Revenue']) as any}
                    labelFormatter={((l: string) => new Date(l + 'T00:00:00Z').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' })) as any}
                    contentStyle={TOOLTIP_STYLE}
                  />
                  <Line type="monotone" dataKey="orders" stroke={C.action} strokeWidth={2} dot={false} activeDot={{ r: 4 }} />
                </RechartsLineChart>
              </ResponsiveContainer>
            </div>
          ) : <EmptyState label="No orders data for this period" />}

          {/* projection chip */}
          {insights && (
            <div className="rounded-xl bg-action/5 border border-action/15 p-3">
              <div className="flex items-center gap-1.5 mb-1">
                <Target size={11} className="text-action" />
                <p className="text-[10px] font-bold text-action">Month-end projection</p>
              </div>
              <p className="text-xl font-black text-text-primary">{insights.projOrd} orders</p>
              <p className="text-[10px] text-text-disabled">{insights.dailyAvgOrd.toFixed(1)} avg/day</p>
            </div>
          )}
        </div>
      </div>

      {/* ── Orders by hour + Weekday heatmap ─────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">

        {/* Hourly breakdown */}
        <div className={cn(SURFACE, 'p-5 space-y-4')}>
          <div className="flex items-center justify-between">
            <SectionHeader icon={Clock} label="Orders by hour" color={C.premium} />
            {analytics?.openingHours && (
              <span className="text-[10px] text-text-disabled">
                Business hours: {String(analytics.openingHours.openHour).padStart(2,'0')}:00
                {' – '}
                {String(analytics.openingHours.closeHour).padStart(2,'0')}:00
              </span>
            )}
          </div>

          {loading ? <Skel className="h-44 w-full" /> : hourlyData.length ? (
            <div className="h-44">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={hourlyData} margin={{ top: 4, right: 4, bottom: 0, left: -28 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border-subtle)" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={AXIS_TICK}
                    tickLine={false}
                    axisLine={false}
                    interval={1}
                  />
                  <YAxis tick={AXIS_TICK} tickLine={false} axisLine={false} allowDecimals={false} />
                  <Tooltip
                    formatter={((v: any, name: string) => [
                      name === 'orders'  ? v : formatCurrency(v),
                      name === 'orders'  ? 'Orders' : 'Revenue',
                    ]) as any}
                    contentStyle={TOOLTIP_STYLE}
                  />
                  <Bar dataKey="orders" radius={[4,4,0,0]} barSize={14}>
                    {hourlyData.map((h: any, i: number) => {
                      // Peak hours get brighter colour
                      const maxOrd = Math.max(...hourlyData.map((x: any) => x.orders), 1);
                      const pct    = h.orders / maxOrd;
                      return (
                        <Cell
                          key={i}
                          fill={pct > 0.7 ? C.premium : pct > 0.35 ? C.action : 'var(--color-border-default)'}
                        />
                      );
                    })}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : <EmptyState label="No hourly data for this period" />}

          {/* Peak label */}
          {!loading && hourlyData.length > 0 && (() => {
            const peak = [...hourlyData].sort((a: any, b: any) => b.orders - a.orders)[0];
            return peak?.orders > 0 ? (
              <p className="text-[10px] text-text-disabled">
                Peak hour: <span className="font-semibold text-text-secondary">{peak.label}</span>
                {' '}·{' '}{peak.orders} orders · {formatCurrency(peak.revenue)} revenue
              </p>
            ) : null;
          })()}
        </div>

        {/* Weekday breakdown */}
        <div className={cn(SURFACE, 'p-5 space-y-4')}>
          <SectionHeader icon={CalendarDays} label="Orders by weekday" color={C.attention} />

          {loading ? <Skel className="h-44 w-full" /> : analytics?.byWeekday?.length ? (
            <div className="h-44">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={analytics.byWeekday}
                  margin={{ top: 4, right: 4, bottom: 0, left: -28 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border-subtle)" vertical={false} />
                  <XAxis dataKey="label" tick={AXIS_TICK} tickLine={false} axisLine={false} />
                  <YAxis tick={AXIS_TICK} tickLine={false} axisLine={false} allowDecimals={false} />
                  <Tooltip
                    formatter={((v: any, name: string) => [
                      name === 'orders' ? v : formatCurrency(v),
                      name === 'orders' ? 'Orders' : 'Revenue',
                    ]) as any}
                    contentStyle={TOOLTIP_STYLE}
                  />
                  <Bar dataKey="orders"  name="orders"  radius={[4,4,0,0]} fill={C.attention} barSize={20} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : <EmptyState label="No weekday data for this period" />}

          {/* Busiest day */}
          {!loading && analytics?.byWeekday?.length > 0 && (() => {
            const best = [...analytics.byWeekday].sort((a: any, b: any) => b.orders - a.orders)[0];
            return best?.orders > 0 ? (
              <p className="text-[10px] text-text-disabled">
                Busiest day: <span className="font-semibold text-text-secondary">{best.label}</span>
                {' '}·{' '}{best.orders} orders · {formatCurrency(best.revenue)}
              </p>
            ) : null;
          })()}
        </div>
      </div>

      {/* ── Weekly + Order type breakdown ────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">

        {/* Weekly bars */}
        <div className={cn(SURFACE, 'lg:col-span-2 p-5 space-y-4')}>
          <SectionHeader icon={BarChart3} label="Weekly revenue" color={C.info} />

          {loading ? <Skel className="h-44 w-full" /> : analytics?.weekly?.length ? (
            <div className="h-44">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics.weekly} margin={{ top: 4, right: 4, bottom: 0, left: -20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border-subtle)" vertical={false} />
                  <XAxis dataKey="label" tick={AXIS_TICK} tickLine={false} axisLine={false} />
                  <YAxis
                    tick={AXIS_TICK}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(v) => v >= 1000 ? `₦${(v/1000).toFixed(0)}k` : `₦${v}`}
                  />
                  <Tooltip
                    formatter={((v: any, name: string) => [
                      name === 'orders' ? v : formatCurrency(v),
                      name === 'orders' ? 'Orders' : 'Revenue',
                    ]) as any}
                    contentStyle={TOOLTIP_STYLE}
                  />
                  <Bar dataKey="revenue" name="revenue" radius={[4,4,0,0]} fill={C.info}   barSize={28} />
                  <Bar dataKey="orders"  name="orders"  radius={[4,4,0,0]} fill={C.action} barSize={14} />
                  <Legend
                    wrapperStyle={{ fontSize: 10, paddingTop: 8 }}
                    formatter={(v) => v === 'revenue' ? 'Revenue' : 'Orders'}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : <EmptyState label={period === 'today' || period === 'last7' ? 'Switch to last 30d or 90d for weekly view' : 'No weekly data yet'} />}
        </div>

        {/* Order type pie */}
        <div className={cn(SURFACE, 'p-5 space-y-4')}>
          <SectionHeader icon={PieChart} label="Order types" color={C.premium} />

          {loading ? <Skel className="h-44 w-full" /> : analytics?.byType?.length ? (
            <div className="space-y-4">
              <div className="flex justify-center">
                <div className="w-32 h-32">
                  <ResponsiveContainer width="100%" height="100%">
                    <RechartsPieChart>
                      <Pie
                        data={analytics.byType}
                        dataKey="orders"
                        nameKey="type"
                        innerRadius={34}
                        outerRadius={60}
                        paddingAngle={3}
                        strokeWidth={0}
                      >
                        {analytics.byType.map((t: any, i: number) => (
                          <Cell key={i} fill={TYPE_COLORS[t.type] ?? C.info} />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(v: any) => [v, 'Orders']}
                        contentStyle={TOOLTIP_STYLE}
                      />
                    </RechartsPieChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="space-y-2">
                {analytics.byType.map((t: any, i: number) => {
                  const total = analytics.byType.reduce((s: number, x: any) => s + x.orders, 0);
                  const pct   = total > 0 ? Math.round((t.orders / total) * 100) : 0;
                  const col   = TYPE_COLORS[t.type] ?? C.info;
                  return (
                    <div key={i} className="flex items-center gap-2.5">
                      <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: col }} />
                      <span className="text-[11px] text-text-secondary flex-1 capitalize">
                        {t.type.toLowerCase().replace('_', '-')}
                      </span>
                      <span className="text-[11px] font-bold text-text-primary tabular-nums">{t.orders}</span>
                      <span className="text-[10px] text-text-disabled w-8 text-right">{pct}%</span>
                    </div>
                  );
                })}
              </div>

              {/* Revenue by type */}
              <div className="pt-2 border-t border-border-subtle space-y-1.5">
                <p className="text-[9px] font-bold text-text-disabled uppercase tracking-widest">Revenue by type</p>
                {analytics.byType.map((t: any, i: number) => (
                  <div key={i} className="flex items-center justify-between">
                    <span className="text-[10px] text-text-secondary capitalize">
                      {t.type.toLowerCase().replace('_', '-')}
                    </span>
                    <span className="text-[10px] font-semibold text-text-primary tabular-nums">
                      {formatCurrency(t.revenue)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ) : <EmptyState label="No orders in this period" />}
        </div>
      </div>

      {/* ── Top products ─────────────────────────────────────────── */}
      <div className={cn(SURFACE, 'p-5 space-y-4')}>
        <div className="flex items-center justify-between">
          <SectionHeader icon={Package} label="Top products" color={C.premium} />
          <button
            onClick={() => nav('/dashboard/products')}
            className="text-[11px] font-semibold text-action hover:text-action/80 flex items-center gap-0.5 transition-colors"
          >
            All products <ArrowUpRight size={11} />
          </button>
        </div>

        {loading ? (
          <div className="space-y-3">
            {[0,1,2,3,4].map(i => <Skel key={i} className="h-10 w-full rounded-xl" />)}
          </div>
        ) : analytics?.topProducts?.length ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            {/* Left: horizontal bars */}
            <div className="h-52">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={analytics.topProducts.slice(0,8)}
                  layout="vertical"
                  margin={{ top: 0, right: 8, bottom: 0, left: 0 }}
                >
                  <XAxis type="number" hide />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={100}
                    tick={{ fontSize: 10, fill: 'var(--color-text-secondary)' }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip
                    formatter={((v: any, name: string) => [
                      name === 'quantity' ? v + ' sold' : formatCurrency(v),
                      name === 'quantity' ? 'Qty' : 'Revenue',
                    ]) as any}
                    contentStyle={TOOLTIP_STYLE}
                  />
                  <Bar dataKey="revenue" radius={4} fill={C.premium} barSize={12} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Right: ranked list */}
            <div className="space-y-1.5">
              {analytics.topProducts.slice(0,8).map((p: any, i: number) => {
                const maxRev = analytics.topProducts[0]?.revenue ?? 1;
                const pct    = Math.round((p.revenue / maxRev) * 100);
                return (
                  <div key={i} className="flex items-center gap-3">
                    <span className="text-[10px] font-black text-text-disabled w-4 shrink-0">{i + 1}</span>
                    <div className="flex-1 min-w-0 space-y-0.5">
                      <p className="text-[11px] font-semibold text-text-primary truncate">{p.name}</p>
                      <div className="h-1 rounded-full bg-border-subtle overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{ width: `${Math.max(pct, 3)}%`, background: C.premium }}
                        />
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-[11px] font-bold text-text-primary tabular-nums">{formatCurrency(p.revenue)}</p>
                      <p className="text-[9px] text-text-disabled">{p.quantity} sold</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : <EmptyState label="No product sales in this period" />}
      </div>

      {/* ── Business health ───────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">

        <div className={cn(SURFACE, 'p-5 space-y-4')}>
          <SectionHeader icon={Activity} label="Business health" color={C.growth} sub="Based on current activity" />

          {bsLoading && !stats ? (
            <div className="space-y-2">{[0,1,2,3,4,5].map(i => <Skel key={i} className="h-9 w-full" />)}</div>
          ) : (
            <div className="space-y-1">
              <HealthRow label="Today's orders"   value={stats?.today.orders ?? 0}    status={(stats?.today.orders ?? 0) > 0 ? 'good' : 'neutral'} />
              <HealthRow label="Pending orders"    value={stats?.pendingOrders ?? 0}   status={(stats?.pendingOrders ?? 0) === 0 ? 'good' : (stats?.pendingOrders ?? 0) <= 3 ? 'warn' : 'bad'} />
              <HealthRow label="Low stock items"   value={stats?.lowStockIngredients ?? 0} status={(stats?.lowStockIngredients ?? 0) === 0 ? 'good' : (stats?.lowStockIngredients ?? 0) <= 2 ? 'warn' : 'bad'} />
              <HealthRow label="Menu items"        value={stats?.totalProducts ?? 0}   status={(stats?.totalProducts ?? 0) >= 5 ? 'good' : (stats?.totalProducts ?? 0) > 0 ? 'warn' : 'bad'} />
              <HealthRow label="Customer base"     value={stats?.totalCustomers ?? 0}  status={(stats?.totalCustomers ?? 0) >= 10 ? 'good' : (stats?.totalCustomers ?? 0) > 0 ? 'warn' : 'neutral'} />
              {profile && (
                <HealthRow label="Avg rating" value={profile.avgRating > 0 ? profile.avgRating.toFixed(1) : '—'} status={profile.avgRating >= 4 ? 'good' : profile.avgRating >= 3 ? 'warn' : profile.avgRating > 0 ? 'bad' : 'neutral'} />
              )}
            </div>
          )}
        </div>

        {/* Insight cards 2x2 */}
        <div className="grid grid-cols-2 gap-3">
          <MiniInsight
            label="Avg order value today"
            value={bsLoading && !stats ? null : formatCurrency(insights?.aovToday ?? 0)}
            sub="per order"
            icon={DollarSign}
            color={C.premium}
          />
          <MiniInsight
            label="Avg order value (month)"
            value={bsLoading && !stats ? null : formatCurrency(insights?.aovMonth ?? 0)}
            sub="per order"
            icon={BarChart3}
            color={C.action}
          />
          <MiniInsight
            label="Rev / customer"
            value={bsLoading && !stats ? null : formatCurrency(
              stats && stats.totalCustomers > 0
                ? stats.month.revenue / stats.totalCustomers
                : 0
            )}
            sub="this month"
            icon={Users}
            color={C.growth}
          />
          <MiniInsight
            label="Orders / product"
            value={bsLoading && !stats ? null : (
              stats && stats.totalProducts > 0
                ? (stats.month.orders / stats.totalProducts).toFixed(1)
                : '—'
            )}
            sub="this month"
            icon={Package}
            color={C.attention}
          />
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// ATOMS
// ═══════════════════════════════════════════════════════════════════════════════

function Skel({ className }: { className?: string }) {
  return <div className={cn('rounded-xl bg-border-subtle animate-pulse', className)} />;
}

function EmptyState({ label }: { label: string }) {
  return (
    <div className="flex items-center justify-center h-24 rounded-xl border border-dashed border-border-subtle">
      <p className="text-[11px] text-text-disabled">{label}</p>
    </div>
  );
}

function SectionHeader({
  icon: Icon, label, color, sub,
}: { icon: LucideIcon; label: string; color: string; sub?: string }) {
  return (
    <div className="flex items-center gap-2">
      <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: `color-mix(in oklch, ${color} 12%, transparent)` }}>
        <Icon size={14} style={{ color }} />
      </div>
      <div>
        <p className="text-sm font-bold text-text-primary leading-tight">{label}</p>
        {sub && <p className="text-[10px] text-text-disabled">{sub}</p>}
      </div>
    </div>
  );
}

// ── KPI card ─────────────────────────────────────────────────────────────────

function KpiCard({
  label, value, sub, change, icon: Icon, color, onClick,
}: {
  label:    string;
  value:    string | null;
  sub:      string | null;
  change?:  number | null;
  icon:     LucideIcon;
  color:    string;
  onClick?: () => void;
}) {
  const Wrapper = onClick ? 'button' : 'div';
  return (
    <Wrapper
      onClick={onClick}
      className={cn(
        'bg-elevated rounded-2xl border border-border-subtle p-4 text-left space-y-3',
        onClick && 'group cursor-pointer hover:border-border-default hover:shadow-sm transition-all duration-200',
      )}
    >
      <div className="flex items-center justify-between">
        <p className="text-[10px] font-bold text-text-disabled uppercase tracking-widest truncate pr-2">{label}</p>
        <div className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
             style={{ background: `color-mix(in oklch, ${color} 12%, transparent)` }}>
          <Icon size={13} style={{ color }} />
        </div>
      </div>
      {value === null ? (
        <div className="space-y-1.5"><Skel className="h-8 w-24" /><Skel className="h-3 w-16" /></div>
      ) : (
        <div className="space-y-1">
          <p className="text-2xl font-black text-text-primary leading-none tabular-nums">{value}</p>
          <div className="flex items-center gap-2">
            {sub && <p className="text-[10px] text-text-disabled">{sub}</p>}
            {change != null && (
              <span className={cn(
                'inline-flex items-center gap-0.5 text-[9px] font-bold px-1.5 py-0.5 rounded-full',
                change >= 0 ? 'text-growth bg-growth/10' : 'text-critical bg-critical/10',
              )}>
                {change >= 0 ? <TrendingUp size={8} /> : <TrendingDown size={8} />}
                {change >= 0 ? '+' : ''}{change}% vs avg
              </span>
            )}
          </div>
        </div>
      )}
      {onClick && (
        <ArrowUpRight size={11} className="text-text-disabled opacity-0 group-hover:opacity-100 transition-opacity" />
      )}
    </Wrapper>
  );
}

// ── Mini insight card ─────────────────────────────────────────────────────────

function MiniInsight({ label, value, sub, icon: Icon, color }: {
  label: string; value: string | null; sub: string; icon: LucideIcon; color: string;
}) {
  return (
    <div className="bg-elevated rounded-2xl border border-border-subtle p-4 space-y-3">
      <div className="flex items-start justify-between gap-1">
        <p className="text-[10px] font-bold text-text-disabled uppercase tracking-widest leading-tight">{label}</p>
        <div className="w-6 h-6 rounded-lg flex items-center justify-center shrink-0"
             style={{ background: `color-mix(in oklch, ${color} 12%, transparent)` }}>
          <Icon size={11} style={{ color }} />
        </div>
      </div>
      {value === null ? (
        <Skel className="h-7 w-20" />
      ) : (
        <div>
          <p className="text-xl font-black text-text-primary tabular-nums">{value}</p>
          <p className="text-[10px] text-text-disabled">{sub}</p>
        </div>
      )}
    </div>
  );
}

// ── Health row ────────────────────────────────────────────────────────────────

function HealthRow({ label, value, status }: {
  label:  string;
  value:  string | number;
  status: 'good' | 'warn' | 'bad' | 'neutral';
}) {
  const dotCls =
    status === 'good' ? 'bg-growth' : status === 'warn' ? 'bg-attention'
    : status === 'bad' ? 'bg-critical' : 'bg-text-disabled';
  const badge = { good: 'Healthy', warn: 'Attention', bad: 'Action needed', neutral: 'No data' }[status];
  const badgeCls =
    status === 'good'   ? 'text-growth bg-growth/10'
    : status === 'warn' ? 'text-attention bg-attention/10'
    : status === 'bad'  ? 'text-critical bg-critical/10'
    :                     'text-text-disabled bg-border-subtle';

  return (
    <div className="flex items-center gap-3 py-2 border-b border-border-subtle last:border-0">
      <span className={cn('w-2 h-2 rounded-full shrink-0', dotCls)} />
      <span className="text-[11px] text-text-secondary flex-1">{label}</span>
      <span className="text-[12px] font-bold text-text-primary tabular-nums shrink-0">{value}</span>
      <span className={cn('text-[9px] font-bold px-1.5 py-0.5 rounded-full shrink-0', badgeCls)}>{badge}</span>
    </div>
  );
}
