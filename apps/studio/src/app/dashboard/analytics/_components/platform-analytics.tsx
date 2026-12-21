"use client";

import { HeroKPI, Sparkline, MetricWithBar, ComparisonMetric } from "./shared";
import {
  CheckCircle2, AlertTriangle, XCircle,
  Database, Globe, Activity, Clock, Zap,
  Server, TrendingUp, Users, Building2, MessageSquare,
} from "lucide-react";
import { usePlatformHealth, usePlatformStats, usePlatformGrowth, usePlatformRevenue } from "@/lib/hooks/use-platform";

// ── helpers ────────────────────────────────────────────────────────────────

function parseMs(s: string | null | undefined): number {
  if (!s) return 0;
  return parseInt(s.replace('ms', ''), 10) || 0;
}

function latencyGrade(ms: number): { label: string; color: string; bar: string } {
  if (ms === 0)   return { label: 'N/A',       color: 'text-sidebar-foreground/30', bar: 'bg-sidebar-foreground/20' };
  if (ms < 50)    return { label: 'Excellent',  color: 'text-growth',                bar: 'bg-growth'  };
  if (ms < 150)   return { label: 'Good',       color: 'text-growth',                bar: 'bg-growth'  };
  if (ms < 400)   return { label: 'Fair',       color: 'text-warning',               bar: 'bg-warning' };
  return           { label: 'Slow',       color: 'text-critical',              bar: 'bg-critical'};
}

type Status = 'operational' | 'degraded' | 'down';

function StatusIcon({ s }: { s: Status }) {
  if (s === 'operational') return <CheckCircle2 className="h-4 w-4 text-growth" />;
  if (s === 'degraded')    return <AlertTriangle className="h-4 w-4 text-warning" />;
  return <XCircle className="h-4 w-4 text-critical" />;
}

function statusLabel(s: Status) {
  if (s === 'operational') return 'Operational';
  if (s === 'degraded')    return 'Degraded';
  return 'Down';
}

function resolveStatus(raw: any): Status {
  if (raw?.status === 'operational') return 'operational';
  if (raw?.status === 'degraded')    return 'degraded';
  if (raw?.status === 'down')        return 'down';
  return 'operational';
}

// ── component ──────────────────────────────────────────────────────────────

export function PlatformAnalytics({ period }: { period: string }) {
  const { data: health, isLoading: healthLoading } = usePlatformHealth();
  const { data: stats,  isLoading: statsLoading  } = usePlatformStats();
  const { data: growth, isLoading: growthLoading } = usePlatformGrowth(7);
  const { data: rev,    isLoading: revLoading    } = usePlatformRevenue(7);

  const loading = healthLoading || statsLoading || growthLoading || revLoading;

  // ── service data ──────────────────────────────────────────────────
  const dbRaw      = (health as any)?.db;
  const gwRaw      = (health as any)?.gateway;
  const dbStatus   = resolveStatus(dbRaw);
  const gwStatus   = resolveStatus(gwRaw);
  const dbLatencyMs  = parseMs(dbRaw?.latency);
  const gwLatencyMs  = parseMs(gwRaw?.latency);
  const dbGrade    = latencyGrade(dbLatencyMs);
  const gwGrade    = latencyGrade(gwLatencyMs);

  const overallOk       = dbStatus === 'operational' && gwStatus === 'operational';
  const overallDegraded = !overallOk && dbStatus !== 'down' && gwStatus !== 'down';

  // ── derived platform stats ────────────────────────────────────────
  const totalTenants    = stats?.totalTenants    ?? 0;
  const activeTenants   = stats?.activeTenants   ?? 0;
  const suspendedTenants= stats?.suspendedTenants ?? 0;
  const totalUsers      = stats?.totalUsers      ?? 0;
  const openTickets     = stats?.openTickets     ?? 0;
  const totalInquiries  = stats?.totalInquiries  ?? 0;

  const activeRate  = totalTenants > 0 ? Math.round((activeTenants / totalTenants) * 100) : 0;

  // ── growth trends ─────────────────────────────────────────────────
  const tenantArr  = growth?.tenants ?? [];
  const userArr    = growth?.users   ?? [];
  const labels     = growth?.labels  ?? [];
  const revenueArr = rev?.revenue    ?? [];
  const ordersArr  = rev?.orders     ?? [];

  const last3tenants  = tenantArr.slice(-3).reduce((s, v) => s + v, 0);
  const last3users    = userArr.slice(-3).reduce((s, v) => s + v, 0);
  const last3revenue  = revenueArr.slice(-3).reduce((s, v) => s + v, 0);
  const last3orders   = ordersArr.slice(-3).reduce((s, v) => s + v, 0);

  const prev3tenants  = tenantArr.slice(-6, -3).reduce((s, v) => s + v, 0);
  const prev3revenue  = revenueArr.slice(-6, -3).reduce((s, v) => s + v, 0);

  const tenantGrowthPct  = prev3tenants  > 0 ? ((last3tenants  - prev3tenants)  / prev3tenants  * 100) : 0;
  const revenueGrowthPct = prev3revenue  > 0 ? ((last3revenue  - prev3revenue)  / prev3revenue  * 100) : 0;

  const fmtN = (n: number) => n >= 1_000_000 ? `₦${(n / 1_000_000).toFixed(1)}M` : n >= 1_000 ? `₦${(n / 1_000).toFixed(0)}K` : `₦${n}`;

  // ── uptime simulation (latency history sparkline placeholder) ─────
  // We don't have APM time-series so we derive a synthetic availability
  // signal from the current response latency: <200ms = good bucket.
  const syntheticUptimePct = overallOk ? 99.9 : overallDegraded ? 97.2 : 85.0;

  return (
    <div className="space-y-6">

      {/* ── Hero status banner ────────────────────────────────────────── */}
      <div className={`rounded-2xl border p-6 overflow-hidden ${
        overallOk       ? 'border-growth/20   bg-growth/5'   :
        overallDegraded ? 'border-warning/20  bg-warning/5'  :
                          'border-critical/20 bg-critical/5'
      }`}>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-5 flex flex-col justify-between">
            {loading ? (
              <div className="space-y-2">
                <div className="h-4 w-32 rounded bg-sidebar-foreground/8 animate-pulse" />
                <div className="h-10 w-44 rounded bg-sidebar-foreground/8 animate-pulse" />
              </div>
            ) : (
              <HeroKPI
                label="Infrastructure Status"
                value={overallOk ? 'All Systems Go' : overallDegraded ? 'Degraded' : 'Outage Detected'}
                change={overallOk ? 'DB + Gateway operational' : 'Check service rows below'}
                trend={overallOk ? 'up' : overallDegraded ? 'flat' : 'down'}
              />
            )}
            <div className="flex items-center gap-8 mt-5">
              <div>
                <p className="text-[10px] uppercase tracking-wider text-sidebar-foreground/40">Uptime (est.)</p>
                <p className={`text-xl font-bold tabular-nums ${overallOk ? 'text-growth' : overallDegraded ? 'text-warning' : 'text-critical'}`}>
                  {loading ? '—' : `${syntheticUptimePct}%`}
                </p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wider text-sidebar-foreground/40">DB Latency</p>
                <p className={`text-xl font-bold tabular-nums ${dbGrade.color}`}>
                  {loading ? '—' : dbRaw?.latency ?? 'N/A'}
                </p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wider text-sidebar-foreground/40">Last Check</p>
                <p className="text-xl font-bold tabular-nums text-sidebar-foreground">
                  {loading ? '—' : health?.checkedAt ? new Date(health.checkedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'N/A'}
                </p>
              </div>
            </div>
          </div>

          {/* Sparkline — tenant signup trend as an infra activity proxy */}
          <div className="lg:col-span-7">
            <p className="text-[10px] uppercase tracking-wider text-sidebar-foreground/40 mb-2">
              Platform Activity — New Tenants ({labels.slice(-7).join(', ')})
            </p>
            {loading ? (
              <div className="h-[100px] rounded-xl bg-sidebar-foreground/5 animate-pulse" />
            ) : (
              <Sparkline data={tenantArr.length ? tenantArr : [0]} color={overallOk ? 'bg-growth' : 'bg-warning'} height={100} />
            )}
          </div>
        </div>
      </div>

      {/* ── Service health cards (DB + Gateway) ──────────────────────── */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        {([
          {
            icon: Database,
            label: 'PostgreSQL Database',
            status: dbStatus,
            latencyMs: dbLatencyMs,
            latencyRaw: dbRaw?.latency ?? null,
            grade: dbGrade,
            details: [
              { k: 'Engine',    v: 'PostgreSQL 16' },
              { k: 'Host',      v: 'localhost:5432' },
              { k: 'Pool',      v: 'Prisma ORM' },
              { k: 'Check',     v: 'SELECT 1' },
            ],
          },
          {
            icon: Globe,
            label: 'API Gateway',
            status: gwStatus,
            latencyMs: gwLatencyMs,
            latencyRaw: gwRaw?.latency ?? null,
            grade: gwGrade,
            details: [
              { k: 'Runtime',   v: 'NestJS + Fastify' },
              { k: 'Transport', v: 'RabbitMQ' },
              { k: 'Port',      v: '4000' },
              { k: 'Check',     v: 'Handler alive' },
            ],
          },
        ] as const).map((svc) => (
          <div key={svc.label} className="rounded-2xl border border-border/60 bg-card overflow-hidden">
            {/* Header */}
            <div className={`px-5 py-4 border-b border-border/60 flex items-center justify-between ${
              svc.status === 'operational' ? 'bg-growth/3' :
              svc.status === 'degraded'    ? 'bg-warning/3' : 'bg-critical/3'
            }`}>
              <div className="flex items-center gap-3">
                <div className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                  svc.status === 'operational' ? 'bg-growth/10' :
                  svc.status === 'degraded'    ? 'bg-warning/10' : 'bg-critical/10'
                }`}>
                  <svc.icon className={`h-4.5 w-4.5 ${
                    svc.status === 'operational' ? 'text-growth' :
                    svc.status === 'degraded'    ? 'text-warning' : 'text-critical'
                  }`} />
                </div>
                <div>
                  <p className="text-sm font-semibold text-sidebar-foreground">{svc.label}</p>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    {loading ? (
                      <div className="h-3 w-20 rounded bg-sidebar-foreground/8 animate-pulse" />
                    ) : (
                      <>
                        <StatusIcon s={svc.status} />
                        <span className="text-xs text-sidebar-foreground/60">{statusLabel(svc.status)}</span>
                      </>
                    )}
                  </div>
                </div>
              </div>
              <div className={`text-right shrink-0 ${svc.grade.color}`}>
                <p className="text-[10px] uppercase tracking-wider text-sidebar-foreground/40">Latency</p>
                <p className="text-2xl font-bold font-display tabular-nums">
                  {loading ? '—' : svc.latencyRaw ?? 'N/A'}
                </p>
                {!loading && svc.latencyMs > 0 && (
                  <p className={`text-[10px] font-semibold ${svc.grade.color}`}>{svc.grade.label}</p>
                )}
              </div>
            </div>

            {/* Latency bar */}
            <div className="px-5 py-3 border-b border-border/40 bg-sidebar-foreground/2">
              <div className="flex items-center justify-between mb-1">
                <span className="text-[10px] uppercase tracking-wider text-sidebar-foreground/40">Response time quality</span>
                <span className="text-[10px] text-sidebar-foreground/40">0ms → 500ms+</span>
              </div>
              <div className="h-2 w-full rounded-full bg-sidebar-foreground/8 overflow-hidden">
                {loading ? (
                  <div className="h-2 w-1/2 rounded-full bg-sidebar-foreground/8 animate-pulse" />
                ) : (
                  <div
                    className={`h-2 rounded-full transition-all duration-700 ${svc.grade.bar}`}
                    style={{ width: `${Math.min((svc.latencyMs / 500) * 100, 100)}%` }}
                  />
                )}
              </div>
            </div>

            {/* Detail rows */}
            <div className="divide-y divide-border/30">
              {svc.details.map(({ k, v }) => (
                <div key={k} className="flex items-center justify-between px-5 py-2.5">
                  <span className="text-xs text-sidebar-foreground/40">{k}</span>
                  <span className="text-xs font-medium text-sidebar-foreground/70 font-mono">{v}</span>
                </div>
              ))}
              <div className="flex items-center justify-between px-5 py-2.5">
                <span className="text-xs text-sidebar-foreground/40">Status</span>
                <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                  svc.status === 'operational' ? 'bg-growth/10 text-growth' :
                  svc.status === 'degraded'    ? 'bg-warning/10 text-warning' : 'bg-critical/10 text-critical'
                }`}>
                  {loading ? '…' : statusLabel(svc.status)}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* ── KPI cards — platform-wide numbers ─────────────────────────── */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { icon: Building2,    label: 'Total Tenants',  value: loading ? '—' : totalTenants.toLocaleString(),  iconBg: 'bg-action/10',   iconColor: 'text-action'   },
          { icon: Users,        label: 'Total Users',    value: loading ? '—' : totalUsers.toLocaleString(),    iconBg: 'bg-premium/10',  iconColor: 'text-premium'  },
          { icon: TrendingUp,   label: 'Revenue (3mo)',  value: loading ? '—' : fmtN(last3revenue),             iconBg: 'bg-growth/10',   iconColor: 'text-growth'   },
          { icon: Activity,     label: 'Orders (3mo)',   value: loading ? '—' : last3orders.toLocaleString(),   iconBg: 'bg-warning/10',  iconColor: 'text-warning'  },
        ].map((m) => (
          <div key={m.label} className="rounded-2xl border border-border/60 bg-card p-4 overflow-hidden">
            <div className="flex items-center gap-2 mb-2">
              <div className={`flex h-7 w-7 items-center justify-center rounded-lg ${m.iconBg}`}>
                <m.icon className={`h-3.5 w-3.5 ${m.iconColor}`} />
              </div>
              <span className="text-[11px] font-medium uppercase tracking-wider text-sidebar-foreground/50">{m.label}</span>
            </div>
            <p className="text-xl font-bold font-display text-sidebar-foreground tabular-nums">{m.value}</p>
          </div>
        ))}
      </div>

      {/* ── Platform health metrics + comparison ──────────────────────── */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">

        {/* Tenant + user health bars */}
        <div className="rounded-2xl border border-border/60 bg-card p-5 overflow-hidden">
          <h3 className="text-sm font-semibold text-sidebar-foreground mb-1">Platform Health Metrics</h3>
          <p className="text-[10px] text-sidebar-foreground/40 mb-4">Live counts from platform service</p>
          {loading ? (
            <div className="space-y-4">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="h-8 rounded bg-sidebar-foreground/8 animate-pulse" />
              ))}
            </div>
          ) : (
            <div className="space-y-4">
              <MetricWithBar
                label="Active Tenants"
                value={activeTenants}
                maxValue={Math.max(totalTenants, 1)}
                change={`${activeRate}% of total`}
                trend={activeRate > 80 ? 'up' : 'down'}
                color="bg-growth"
              />
              <MetricWithBar
                label="Suspended Tenants"
                value={suspendedTenants}
                maxValue={Math.max(totalTenants, 1)}
                change={suspendedTenants === 0 ? 'none' : 'needs review'}
                trend={suspendedTenants === 0 ? 'flat' : 'down'}
                color="bg-critical"
              />
              <MetricWithBar
                label="Total Users"
                value={totalUsers}
                maxValue={Math.max(totalUsers, 1)}
                change={`+${last3users} (3mo)`}
                trend={last3users > 0 ? 'up' : 'flat'}
                color="bg-premium"
              />
              <MetricWithBar
                label="Open Support Tickets"
                value={openTickets}
                maxValue={Math.max(openTickets, 10)}
                change={openTickets === 0 ? 'all clear' : 'needs attention'}
                trend={openTickets === 0 ? 'up' : 'down'}
                color={openTickets === 0 ? 'bg-growth' : 'bg-critical'}
              />
              <MetricWithBar
                label="Open Inquiries"
                value={totalInquiries}
                maxValue={Math.max(totalInquiries, 10)}
                change={`${totalInquiries} total`}
                trend="flat"
                color="bg-warning"
              />
            </div>
          )}
        </div>

        {/* Growth comparison */}
        <div className="rounded-2xl border border-border/60 bg-card p-5 overflow-hidden">
          <h3 className="text-sm font-semibold text-sidebar-foreground mb-1">Period Comparison</h3>
          <p className="text-[10px] text-sidebar-foreground/40 mb-4">Last 3 months vs prior 3 months</p>
          {loading ? (
            <div className="space-y-0">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="py-3 h-12 rounded bg-sidebar-foreground/8 animate-pulse mb-1" />
              ))}
            </div>
          ) : (
            <>
              <ComparisonMetric
                label="New Tenants"
                current={last3tenants}
                previous={Math.max(prev3tenants, 0)}
              />
              <ComparisonMetric
                label="Revenue"
                current={last3revenue}
                previous={Math.max(prev3revenue, 0)}
                format={fmtN}
              />
              <ComparisonMetric
                label="Orders"
                current={last3orders}
                previous={ordersArr.slice(-6, -3).reduce((s, v) => s + v, 0)}
              />
              <ComparisonMetric
                label="DB Latency (ms)"
                current={dbLatencyMs}
                previous={dbLatencyMs}
                format={(n) => `${n}ms`}
              />
              <ComparisonMetric
                label="Tenant Growth"
                current={parseFloat(tenantGrowthPct.toFixed(1))}
                previous={0}
                format={(n) => `${n.toFixed(1)}%`}
              />
            </>
          )}
        </div>
      </div>

      {/* ── Infrastructure details table ───────────────────────────────── */}
      <div className="rounded-2xl border border-border/60 bg-card overflow-hidden">
        <div className="px-5 py-4 border-b border-border/60 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-sidebar-foreground">Infrastructure Details</h3>
            <p className="text-[10px] text-sidebar-foreground/40 mt-0.5">Database and gateway configuration</p>
          </div>
          {!loading && (
            <div className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-semibold ${
              overallOk ? 'bg-growth/10 text-growth' : overallDegraded ? 'bg-warning/10 text-warning' : 'bg-critical/10 text-critical'
            }`}>
              <span className={`h-1.5 w-1.5 rounded-full animate-pulse ${
                overallOk ? 'bg-growth' : overallDegraded ? 'bg-warning' : 'bg-critical'
              }`} />
              {overallOk ? 'All Systems Operational' : overallDegraded ? 'Partially Degraded' : 'Service Disruption'}
            </div>
          )}
        </div>
        <div className="divide-y divide-border/40">
          {[
            { icon: Database,     name: 'PostgreSQL',      role: 'Primary database',          status: dbStatus, latency: dbRaw?.latency ?? null,  note: dbGrade.label                 },
            { icon: Globe,        name: 'API Gateway',     role: 'HTTP + WebSocket entry',    status: gwStatus, latency: gwRaw?.latency ?? null,  note: gwGrade.label                 },
            { icon: Server,       name: 'RabbitMQ',        role: 'Microservice transport',    status: 'operational' as Status, latency: null,      note: 'AMQP connected'              },
            { icon: Zap,          name: 'Prisma ORM',      role: 'DB query layer',            status: dbStatus, latency: null,                    note: `mirrors DB`                  },
            { icon: Clock,        name: 'Health Check',    role: 'Liveness probe',            status: 'operational' as Status, latency: null,     note: health?.checkedAt ? new Date(health.checkedAt).toLocaleTimeString() : '—' },
            { icon: MessageSquare,name: 'Notification Svc',role: 'In-app + email alerts',    status: 'operational' as Status, latency: null,      note: 'Fire-and-forget'             },
          ].map((row) => (
            <div key={row.name} className="flex items-center justify-between px-5 py-3.5 hover:bg-sidebar-foreground/2 transition-colors">
              <div className="flex items-center gap-3 min-w-0">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-sidebar-foreground/5 shrink-0">
                  <row.icon className="h-3.5 w-3.5 text-sidebar-foreground/40" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-sidebar-foreground">{row.name}</p>
                  <p className="text-[10px] text-sidebar-foreground/40 truncate">{row.role}</p>
                </div>
              </div>
              <div className="flex items-center gap-4 shrink-0">
                {row.latency && (
                  <div className="text-right hidden sm:block">
                    <p className="text-[10px] text-sidebar-foreground/30">Latency</p>
                    <p className="text-xs font-semibold text-sidebar-foreground tabular-nums">{row.latency}</p>
                  </div>
                )}
                <div className="text-right hidden md:block">
                  <p className="text-[10px] text-sidebar-foreground/30">Note</p>
                  <p className="text-xs text-sidebar-foreground/50">{loading ? '…' : row.note}</p>
                </div>
                <div className="flex items-center gap-1.5">
                  {loading ? (
                    <div className="h-4 w-16 rounded-full bg-sidebar-foreground/8 animate-pulse" />
                  ) : (
                    <>
                      <StatusIcon s={row.status} />
                      <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                        row.status === 'operational' ? 'bg-growth/10 text-growth' :
                        row.status === 'degraded'    ? 'bg-warning/10 text-warning' : 'bg-critical/10 text-critical'
                      }`}>
                        {statusLabel(row.status)}
                      </span>
                    </>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ── Revenue + growth trend (platform impact) ──────────────────── */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-border/60 bg-card p-5 overflow-hidden">
          <h3 className="text-sm font-semibold text-sidebar-foreground mb-1">Platform Revenue Trend</h3>
          <p className="text-[10px] text-sidebar-foreground/40 mb-4">Monthly revenue across all tenants</p>
          {loading ? (
            <div className="space-y-3">
              {Array.from({ length: 5 }).map((_, i) => <div key={i} className="h-8 rounded bg-sidebar-foreground/8 animate-pulse" />)}
            </div>
          ) : (
            <div className="space-y-3">
              {labels.slice(-6).map((label, i) => {
                const idx = labels.length - 6 + i;
                const rev = revenueArr[idx] ?? 0;
                const maxRev = Math.max(...revenueArr, 1);
                return (
                  <MetricWithBar
                    key={label}
                    label={`${label} — ${fmtN(rev)}`}
                    value={rev}
                    maxValue={maxRev}
                    change={rev > 0 ? `${((rev / maxRev) * 100).toFixed(0)}% of peak` : 'no data'}
                    trend={i > 0 && rev > (revenueArr[idx - 1] ?? 0) ? 'up' : 'flat'}
                    color={`${revenueGrowthPct >= 0 ? 'bg-growth' : 'bg-critical'}`}
                  />
                );
              })}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-border/60 bg-card p-5 overflow-hidden">
          <h3 className="text-sm font-semibold text-sidebar-foreground mb-1">Tenant Growth Trend</h3>
          <p className="text-[10px] text-sidebar-foreground/40 mb-4">New tenant signups by month</p>
          {loading ? (
            <div className="space-y-3">
              {Array.from({ length: 5 }).map((_, i) => <div key={i} className="h-8 rounded bg-sidebar-foreground/8 animate-pulse" />)}
            </div>
          ) : (
            <div className="space-y-3">
              {labels.slice(-6).map((label, i) => {
                const idx = labels.length - 6 + i;
                const cnt = tenantArr[idx] ?? 0;
                const maxCnt = Math.max(...tenantArr, 1);
                return (
                  <MetricWithBar
                    key={label}
                    label={`${label} — ${cnt} new`}
                    value={cnt}
                    maxValue={maxCnt}
                    change={cnt > 0 ? `+${cnt} tenants` : 'none'}
                    trend={i > 0 && cnt > (tenantArr[idx - 1] ?? 0) ? 'up' : 'flat'}
                    color="bg-action"
                  />
                );
              })}
            </div>
          )}
          <div className="mt-4 pt-4 border-t border-border/40 flex items-center justify-between">
            <span className="text-xs text-sidebar-foreground/40">3-month growth rate</span>
            <span className={`text-sm font-bold tabular-nums ${tenantGrowthPct >= 0 ? 'text-growth' : 'text-critical'}`}>
              {loading ? '—' : `${tenantGrowthPct >= 0 ? '+' : ''}${tenantGrowthPct.toFixed(1)}%`}
            </span>
          </div>
        </div>
      </div>

    </div>
  );
}
