'use client';

import { cn } from '@/lib/utils';
import {
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  AlertTriangle,
  Plus,
  RefreshCw,
  Search,
  X,
  type LucideIcon,
} from "lucide-react";

export interface MetricItem {
  label: string;
  value: string | number;
  sub?: string;
  icon: LucideIcon;
  tone?: 'action' | 'warning' | 'growth' | 'critical' | 'info' | 'premium';
}

export interface Column<T> {
  header: string;
  cell: (item: T) => ReactNode;
  className?: string;
}

interface ResourcePageProps<T> {
  title: string;
  description: string;
  icon: LucideIcon;
  actionLabel?: string;
  onAction?: () => void;
  metrics: MetricItem[];
  data: T[];
  isLoading: boolean;
  isFetching?: boolean;
  error?: unknown;
  searchPlaceholder: string;
  searchText: (item: T) => string;
  columns: Column<T>[];
  getKey: (item: T, index: number) => string;
  emptyTitle: string;
  emptyDescription: string;
  children?: ReactNode;
}

export function ResourcePage<T>({
  title,
  description,
  icon: Icon,
  actionLabel,
  onAction,
  metrics,
  data,
  isLoading,
  isFetching,
  error,
  searchPlaceholder,
  searchText,
  columns,
  getKey,
  emptyTitle,
  emptyDescription,
  children,
}: ResourcePageProps<T>) {
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return data;
    return data.filter((item) => searchText(item).toLowerCase().includes(q));
  }, [data, search, searchText]);

  return (
    <div className="p-4 sm:p-6 space-y-5 max-w-6xl mx-auto">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-2xl bg-action/10 flex items-center justify-center shrink-0">
            <Icon size={18} className="text-action" />
          </div>
          <div>
            <h2 className="text-xl font-extrabold text-text-primary tracking-tight">
              {title}
            </h2>
            <p className="text-sm text-text-secondary mt-0.5">{description}</p>
          </div>
        </div>

        {actionLabel && (
          <button
            type="button"
            onClick={onAction}
            className="h-9 px-3 rounded-xl bg-action text-action-foreground hover:bg-action/90 transition-colors flex items-center gap-2 text-[13px] font-bold"
          >
            <Plus size={15} />
            {actionLabel}
          </button>
        )}
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {metrics.map((metric) => (
          <MetricCard key={metric.label} metric={metric} loading={isLoading} />
        ))}
      </div>

      {children}

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative max-w-md flex-1">
          <Search
            size={14}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-text-disabled"
          />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={searchPlaceholder}
            className="h-10 w-full rounded-xl border border-border-subtle bg-elevated pl-9 pr-9 text-sm text-text-primary placeholder:text-text-disabled outline-none focus:border-action/40 focus:ring-2 focus:ring-action/15"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-text-disabled hover:text-text-primary"
              aria-label="Clear search"
            >
              <X size={14} />
            </button>
          )}
        </div>

        {isFetching && !isLoading && (
          <div className="flex items-center gap-2 text-[12px] font-semibold text-text-disabled">
            <RefreshCw size={13} className="animate-spin" />
            Updating
          </div>
        )}
      </div>

      {error ? (
        <div className="rounded-2xl border border-critical/25 bg-critical/5 px-4 py-3 flex items-center gap-3">
          <AlertTriangle size={16} className="text-critical shrink-0" />
          <p className="text-[13px] text-critical font-medium">
            Failed to load {title.toLowerCase()}. Check your connection and try refreshing.
          </p>
        </div>
      ) : (
        <DataTable
          rows={filtered}
          columns={columns}
          loading={isLoading}
          getKey={getKey}
          emptyTitle={emptyTitle}
          emptyDescription={emptyDescription}
        />
      )}
    </div>
  );
}

function MetricCard({
  metric,
  loading,
}: {
  metric: MetricItem;
  loading: boolean;
}) {
  const Icon = metric.icon;
  const tone = {
    action: 'bg-action/10 text-action',
    warning: 'bg-warning/10 text-warning',
    growth: 'bg-growth/10 text-growth',
    critical: 'bg-critical/10 text-critical',
    info: 'bg-info/10 text-info',
    premium: 'bg-premium/10 text-premium',
  }[metric.tone ?? 'action'];

  return (
    <div className="rounded-2xl border border-border-subtle bg-elevated p-4 space-y-3">
      <div className="flex items-center justify-between gap-3">
        <p className="text-[10px] font-bold text-text-disabled uppercase tracking-wider">
          {metric.label}
        </p>
        <div className={cn('w-8 h-8 rounded-xl flex items-center justify-center', tone)}>
          <Icon size={15} />
        </div>
      </div>
      {loading ? (
        <div className="space-y-2">
          <div className="h-8 w-16 rounded-lg bg-sunken animate-pulse" />
          <div className="h-3 w-24 rounded-md bg-sunken animate-pulse" />
        </div>
      ) : (
        <div>
          <p className="text-3xl font-black text-text-primary tabular-nums leading-none">
            {metric.value}
          </p>
          {metric.sub && (
            <p className="text-[11px] text-text-disabled mt-1.5">{metric.sub}</p>
          )}
        </div>
      )}
    </div>
  );
}

function DataTable<T>({
  rows,
  columns,
  loading,
  getKey,
  emptyTitle,
  emptyDescription,
}: {
  rows: T[];
  columns: Column<T>[];
  loading: boolean;
  getKey: (item: T, index: number) => string;
  emptyTitle: string;
  emptyDescription: string;
}) {
  return (
    <div className="rounded-2xl border border-border-subtle bg-elevated overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full min-w-195 text-left">
          <thead>
            <tr className="border-b border-border-subtle bg-sunken/60">
              {columns.map((column) => (
                <th
                  key={column.header}
                  className={cn(
                    'px-4 py-3 text-[10px] font-bold uppercase tracking-wider text-text-disabled',
                    column.className,
                  )}
                >
                  {column.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              Array.from({ length: 6 }).map((_, index) => (
                <tr key={index} className="border-b border-border-subtle last:border-b-0">
                  <td colSpan={columns.length} className="px-4 py-3">
                    <div className="h-11 rounded-xl bg-sunken animate-pulse" />
                  </td>
                </tr>
              ))
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="px-4 py-16 text-center">
                  <p className="text-sm font-bold text-text-primary">{emptyTitle}</p>
                  <p className="text-[12px] text-text-disabled mt-1">{emptyDescription}</p>
                </td>
              </tr>
            ) : (
              rows.map((row, index) => (
                <tr
                  key={getKey(row, index)}
                  className="border-b border-border-subtle last:border-b-0 hover:bg-hover/50 transition-colors"
                >
                  {columns.map((column) => (
                    <td key={column.header} className={cn('px-4 py-3', column.className)}>
                      {column.cell(row)}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function StatusPill({
  label,
  tone = 'default',
}: {
  label: string;
  tone?: 'default' | 'growth' | 'warning' | 'critical' | 'action' | 'info';
}) {
  const styles = {
    default: 'bg-sunken text-text-secondary border-border-subtle',
    growth: 'bg-growth/10 text-growth border-growth/25',
    warning: 'bg-warning/10 text-warning border-warning/25',
    critical: 'bg-critical/10 text-critical border-critical/25',
    action: 'bg-action/10 text-action border-action/25',
    info: 'bg-info/10 text-info border-info/25',
  }[tone];

  return (
    <span className={cn('inline-flex rounded-full border px-2 py-0.5 text-[10px] font-bold', styles)}>
      {label}
    </span>
  );
}

export function titleCase(value: unknown) {
  const text = String(value ?? '-');
  return text
    .toLowerCase()
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

export function asArray<T = Record<string, unknown>>(value: unknown): T[] {
  if (Array.isArray(value)) return value as T[];
  if (value && typeof value === 'object' && Array.isArray((value as { data?: unknown }).data)) {
    return (value as { data: T[] }).data;
  }
  return [];
}
