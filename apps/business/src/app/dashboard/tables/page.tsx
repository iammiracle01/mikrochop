// app/dashboard/tables/page.tsx
"use client";

/**
 * Tables — floor-plan-ish grouped grid.
 *
 * Tables are shown as compact tiles grouped by section. Each tile shows the
 * table name, capacity (chairs icon), and a status dot.
 *
 * Status changes inline via dropdown on each tile so the host can mark a
 * table OCCUPIED / RESERVED / AVAILABLE / OUT_OF_SERVICE without leaving
 * the floor plan view.
 *
 * Create-new uses an inline modal so adding a table doesn't require leaving
 * the page.
 */

import { useMemo, useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  Plus,
  Search,
  X,
  Users,
  MoreVertical,
  ChevronRight,
  Loader2,
  Pencil,
  Trash2,
  Sofa,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  useTables,
  useCreateTable,
  useUpdateTableStatus,
  useDeleteTable,
} from "@/lib/hooks/use-dashboard";
import { asArray } from "../_components/resource-page";

type TableStatus = "AVAILABLE" | "OCCUPIED" | "RESERVED" | "OUT_OF_SERVICE";

const STATUS_META: Record<
  TableStatus,
  { label: string; description: string; dotCls: string; chipCls: string }
> = {
  AVAILABLE:      { label: "Available",      description: "Open for seating",        dotCls: "bg-growth",         chipCls: "bg-growth/10 text-growth border-growth/15" },
  OCCUPIED:       { label: "Occupied",       description: "Guests are dining",       dotCls: "bg-critical",       chipCls: "bg-critical/10 text-critical border-critical/15" },
  RESERVED:       { label: "Reserved",       description: "Held for a booking",      dotCls: "bg-text-secondary", chipCls: "bg-card text-text-secondary border-border-subtle" },
  OUT_OF_SERVICE: { label: "Out of service", description: "Don't seat guests here",  dotCls: "bg-text-disabled",  chipCls: "bg-sunken text-text-tertiary border-border-subtle" },
};

interface Table {
  id?: string;
  name?: string | null;
  section?: string | null;
  capacity?: number | null;
  status?: TableStatus | string | null;
  sortOrder?: number | null;
}

const STATUSES: TableStatus[] = ["AVAILABLE", "OCCUPIED", "RESERVED", "OUT_OF_SERVICE"];

export default function TablesPage() {
  const router         = useRouter();
  const tablesQ        = useTables();
  const createTable    = useCreateTable();
  const updateStatus   = useUpdateTableStatus();
  const deleteTable    = useDeleteTable();

  const tables = asArray<Table>(tablesQ.data);

  const [createOpen, setCreateOpen]     = useState(false);
  const [search, setSearch]             = useState("");
  const [statusFilter, setStatusFilter] = useState<TableStatus | "all">("all");

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: tables.length };
    for (const s of STATUSES) c[s] = 0;
    for (const t of tables) {
      const s = (t.status ?? "AVAILABLE") as TableStatus;
      if (c[s] !== undefined) c[s]++;
    }
    return c;
  }, [tables]);

  const sections = useMemo(() => {
    const q = search.trim().toLowerCase();
    let r = tables.filter((t) => {
      if (q && !(t.name ?? "").toLowerCase().includes(q)) return false;
      if (statusFilter !== "all" && (t.status ?? "AVAILABLE") !== statusFilter) return false;
      return true;
    });

    r = [...r].sort((a, b) => {
      const so = (a.sortOrder ?? 0) - (b.sortOrder ?? 0);
      if (so !== 0) return so;
      return (a.name ?? "").localeCompare(b.name ?? "");
    });

    const map = new Map<string, Table[]>();
    for (const t of r) {
      const key = t.section?.trim() || "Main";
      const arr = map.get(key) ?? [];
      arr.push(t);
      map.set(key, arr);
    }
    return [...map.entries()].map(([name, items]) => ({ name, items }));
  }, [tables, search, statusFilter]);

  const totalCapacity = useMemo(
    () => tables.reduce((sum, t) => sum + Number(t.capacity ?? 0), 0),
    [tables],
  );
  const occupiedSeats = useMemo(
    () =>
      tables
        .filter((t) => t.status === "OCCUPIED")
        .reduce((sum, t) => sum + Number(t.capacity ?? 0), 0),
    [tables],
  );

  const handleStatusChange = (tableId: string, status: TableStatus) =>
    updateStatus.mutate({ tableId, status });

  const handleDelete = (t: Table) => {
    if (!t.id) return;
    if (!confirm(`Delete table "${t.name}"?`)) return;
    deleteTable.mutate({ tableId: t.id });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-7 pb-12">
      <header className="flex flex-wrap items-start justify-between gap-4 mb-5">
        <p className="text-[13px] text-text-secondary max-w-md leading-relaxed">
          Your dining floor at a glance. Tap any table to change its status,
          assign a reservation, or take a walk-in.
        </p>
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex h-10 items-center gap-2 rounded-full bg-growth px-5 text-[12.5px] font-semibold text-growth-foreground shadow-[0_1px_3px_-1px_rgba(0,0,0,0.25),inset_0_1px_0_rgba(255,255,255,0.08)] hover:bg-growth/90 transition-colors"
        >
          <Plus size={14} strokeWidth={2.5} />
          New table
        </button>
      </header>

      {tables.length > 0 && (
        <div className="rounded-xl border border-border-subtle bg-card mb-5 px-4 py-3 flex items-center gap-5 flex-wrap text-[12px]">
          <Stat
            label="Tables"
            value={tables.length}
            sub={`${counts.AVAILABLE} available`}
          />
          <span className="h-8 w-px bg-border-subtle" />
          <Stat
            label="Seats"
            value={totalCapacity}
            sub={
              totalCapacity > 0
                ? `${occupiedSeats} occupied (${Math.round((occupiedSeats / totalCapacity) * 100)}%)`
                : "—"
            }
          />
          <span className="h-8 w-px bg-border-subtle" />
          <Stat
            label="Sections"
            value={new Set(tables.map((t) => t.section?.trim() || "Main")).size}
          />
        </div>
      )}

      {tables.length > 0 && (
        <div className="flex items-center gap-1 overflow-x-auto overflow-y-hidden [&::-webkit-scrollbar]:hidden -mx-1 px-1 py-0.5 mb-3">
          {(
            [
              { id: "all", label: "All" },
              { id: "AVAILABLE", label: "Available" },
              { id: "OCCUPIED", label: "Occupied" },
              { id: "RESERVED", label: "Reserved" },
              { id: "OUT_OF_SERVICE", label: "Out of service" },
            ] as const
          ).map((v) => {
            const isActive = statusFilter === v.id;
            const count = counts[v.id] ?? 0;
            return (
              <button
                key={v.id}
                type="button"
                onClick={() => setStatusFilter(v.id as any)}
                className={cn(
                  "inline-flex items-center gap-2 h-9 px-3.5 rounded-full text-[12.5px] font-semibold whitespace-nowrap shrink-0 transition-colors",
                  isActive
                    ? "bg-primary text-primary-foreground"
                    : "text-text-tertiary hover:text-text-primary hover:bg-hover",
                )}
              >
                {v.id !== "all" && (
                  <span
                    className={cn("h-1.5 w-1.5 rounded-full", STATUS_META[v.id as TableStatus].dotCls)}
                  />
                )}
                {v.label}
                <span
                  className={cn(
                    "text-[10.5px] font-bold tabular-nums tracking-tight",
                    isActive ? "text-primary-foreground/70" : "text-text-disabled",
                  )}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {tables.length > 0 && (
        <div className="relative w-full max-w-sm mb-6">
          <Search
            size={13}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-text-disabled pointer-events-none"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search tables…"
            className="h-9 w-full rounded-full border border-border-subtle bg-card pl-9 pr-9 text-[13px] text-text-primary placeholder:text-text-disabled outline-none transition-colors focus:border-text-primary/30 focus:ring-1 focus:ring-text-primary/15"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-text-disabled hover:text-text-primary"
            >
              <X size={13} />
            </button>
          )}
        </div>
      )}

      {tablesQ.isLoading ? (
        <FloorSkeleton />
      ) : tables.length === 0 ? (
        <EmptyState onAddNew={() => setCreateOpen(true)} />
      ) : sections.length === 0 ? (
        <NoMatches
          onClear={() => {
            setSearch("");
            setStatusFilter("all");
          }}
        />
      ) : (
        <div className="space-y-10">
          {sections.map((section) => (
            <SectionGrid
              key={section.name}
              section={section.name}
              tables={section.items}
              onChangeStatus={handleStatusChange}
              onOpenDetail={(id) => id && router.push(`/dashboard/tables/${id}`)}
              onDelete={handleDelete}
              isUpdating={updateStatus.isPending}
            />
          ))}
        </div>
      )}

      {createOpen && (
        <CreateTableModal
          isSaving={createTable.isPending}
          onCancel={() => setCreateOpen(false)}
          onSave={(data) =>
            createTable.mutate(data as any, {
              onSuccess: () => setCreateOpen(false),
            })
          }
        />
      )}
    </div>
  );
}

// ─── Section + tile ────────────────────────────────────────────────────

function SectionGrid({
  section,
  tables,
  onChangeStatus,
  onOpenDetail,
  onDelete,
  isUpdating,
}: {
  section:        string;
  tables:         Table[];
  onChangeStatus: (id: string, status: TableStatus) => void;
  onOpenDetail:   (id?: string) => void;
  onDelete:       (t: Table) => void;
  isUpdating:     boolean;
}) {
  return (
    <section>
      <header className="flex items-baseline gap-3 mb-4">
        <h2 className="font-display text-[12px] font-bold uppercase tracking-[0.22em] text-text-primary">
          {section}
        </h2>
        <span className="text-[10.5px] font-bold tabular-nums text-text-disabled">
          {tables.length}
        </span>
        <span className="flex-1 h-px bg-border-subtle" />
      </header>

      <div className="grid gap-3 grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
        {tables.map((t) => (
          <TableTile
            key={t.id}
            table={t}
            onChangeStatus={(s) => t.id && onChangeStatus(t.id, s)}
            onOpenDetail={() => onOpenDetail(t.id)}
            onDelete={() => onDelete(t)}
            isUpdating={isUpdating}
          />
        ))}
      </div>
    </section>
  );
}

function TableTile({
  table,
  onChangeStatus,
  onOpenDetail,
  onDelete,
  isUpdating,
}: {
  table:          Table;
  onChangeStatus: (s: TableStatus) => void;
  onOpenDetail:   () => void;
  onDelete:       () => void;
  isUpdating:     boolean;
}) {
  const status = (table.status ?? "AVAILABLE") as TableStatus;
  const meta = STATUS_META[status] ?? STATUS_META.AVAILABLE;
  const [statusOpen, setStatusOpen] = useState(false);
  const [moreOpen, setMoreOpen]     = useState(false);

  useEffect(() => {
    if (!statusOpen && !moreOpen) return;
    const close = (e: MouseEvent) => {
      const el = (e.target as HTMLElement).closest("[data-popover]");
      if (!el) {
        setStatusOpen(false);
        setMoreOpen(false);
      }
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [statusOpen, moreOpen]);

  return (
    <article
      onClick={onOpenDetail}
      className={cn(
        "group relative rounded-xl border bg-card cursor-pointer transition-colors",
        status === "OUT_OF_SERVICE"
          ? "border-border-subtle opacity-70 hover:opacity-100"
          : "border-border-subtle hover:border-text-primary/15 hover:bg-hover",
      )}
    >
      <div className="flex items-start justify-between px-3.5 pt-3 pb-2">
        <div className="min-w-0">
          <p className="text-[14px] font-semibold text-text-primary truncate">
            {table.name ?? "Unnamed"}
          </p>
          {table.capacity != null && (
            <p className="text-[11px] text-text-tertiary mt-0.5 inline-flex items-center gap-1">
              <Users size={10} className="text-text-disabled" />
              <span className="tabular-nums">{table.capacity}</span> seats
            </p>
          )}
        </div>
        <div className="relative shrink-0" data-popover>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setMoreOpen((o) => !o);
              setStatusOpen(false);
            }}
            className="flex h-6 w-6 items-center justify-center rounded-md text-text-disabled hover:text-text-primary hover:bg-hover transition-colors"
            title="More"
          >
            <MoreVertical size={12} />
          </button>
          {moreOpen && (
            <div className="absolute right-0 top-full z-20 mt-1 min-w-32 rounded-lg border border-border-subtle bg-elevated p-1 shadow-[0_12px_32px_-8px_rgba(0,0,0,0.25)]">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setMoreOpen(false);
                  onOpenDetail();
                }}
                className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-[12px] text-text-secondary hover:bg-hover hover:text-text-primary transition-colors"
              >
                <Pencil size={11} strokeWidth={2} /> Edit
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setMoreOpen(false);
                  onDelete();
                }}
                className="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-[12px] text-critical hover:bg-critical/10 transition-colors"
              >
                <Trash2 size={11} strokeWidth={2} /> Delete
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="relative px-3.5 pb-3" data-popover>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setStatusOpen((o) => !o);
            setMoreOpen(false);
          }}
          disabled={isUpdating}
          className={cn(
            "w-full inline-flex items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition-colors",
            meta.chipCls,
          )}
        >
          <span className="inline-flex items-center gap-1.5">
            <span className={cn("h-1.5 w-1.5 rounded-full", meta.dotCls)} />
            {meta.label}
          </span>
          {isUpdating ? (
            <Loader2 size={10} className="animate-spin" />
          ) : (
            <ChevronRight size={10} className="rotate-90 opacity-60" />
          )}
        </button>

        {statusOpen && (
          <div className="absolute right-3.5 left-3.5 top-full z-20 mt-1 rounded-lg border border-border-subtle bg-elevated p-1 shadow-[0_12px_32px_-8px_rgba(0,0,0,0.25)]">
            {STATUSES.map((s) => {
              const m = STATUS_META[s];
              const isActive = status === s;
              return (
                <button
                  key={s}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setStatusOpen(false);
                    if (!isActive) onChangeStatus(s);
                  }}
                  className={cn(
                    "w-full flex items-start gap-2 rounded-md px-2 py-1.5 text-left transition-colors",
                    isActive ? "bg-sunken" : "hover:bg-hover",
                  )}
                >
                  <span className={cn("h-1.5 w-1.5 rounded-full mt-1.5 shrink-0", m.dotCls)} />
                  <div className="min-w-0 flex-1">
                    <p className="text-[11.5px] font-semibold text-text-primary">
                      {m.label}
                    </p>
                    <p className="text-[10px] text-text-tertiary mt-0.5 leading-snug">
                      {m.description}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </article>
  );
}

// ─── Stats / empty / skeleton / modal ────────────────────────────────────

function Stat({
  label,
  value,
  sub,
}: {
  label: string;
  value: number;
  sub?:  string;
}) {
  return (
    <div>
      <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-text-disabled">
        {label}
      </p>
      <div className="flex items-baseline gap-1.5 mt-0.5">
        <p className="font-display text-[18px] font-extrabold leading-none tracking-tight tabular-nums text-text-primary">
          {value.toLocaleString()}
        </p>
        {sub && <p className="text-[10.5px] text-text-disabled">{sub}</p>}
      </div>
    </div>
  );
}

function EmptyState({ onAddNew }: { onAddNew: () => void }) {
  return (
    <div className="rounded-2xl border border-dashed border-border-subtle bg-card/40 px-6 py-14 text-center">
      <div className="flex h-12 w-12 mx-auto items-center justify-center rounded-full border border-border-subtle bg-card mb-4">
        <Sofa size={18} className="text-text-tertiary" />
      </div>
      <p className="font-display text-[18px] font-extrabold text-text-primary tracking-tight">
        No tables yet
      </p>
      <p className="mt-1.5 text-[12.5px] text-text-tertiary max-w-sm mx-auto">
        Add your dining tables to start tracking seatings and taking
        reservations.
      </p>
      <button
        type="button"
        onClick={onAddNew}
        className="mt-5 inline-flex h-9 items-center gap-1.5 rounded-full bg-growth px-4 text-[12px] font-semibold text-growth-foreground hover:bg-growth/90 transition-colors"
      >
        <Plus size={13} strokeWidth={2.5} /> Add your first table
      </button>
    </div>
  );
}

function NoMatches({ onClear }: { onClear: () => void }) {
  return (
    <div className="rounded-xl border border-dashed border-border-subtle bg-card/40 px-4 py-10 text-center">
      <p className="text-[13px] font-semibold text-text-primary">No tables match</p>
      <p className="text-[11.5px] text-text-tertiary mt-1">Try clearing your filters.</p>
      <button
        type="button"
        onClick={onClear}
        className="mt-4 inline-flex h-8 items-center gap-1.5 rounded-full border border-border-subtle bg-card px-3.5 text-[11.5px] font-semibold text-text-secondary hover:bg-hover hover:text-text-primary transition-colors"
      >
        Clear filters
      </button>
    </div>
  );
}

function FloorSkeleton() {
  return (
    <div className="space-y-10 animate-pulse">
      {Array.from({ length: 2 }).map((_, s) => (
        <div key={s}>
          <div className="flex items-baseline gap-3 mb-4">
            <div className="h-3 w-16 rounded bg-sunken" />
            <div className="flex-1 h-px bg-border-subtle" />
          </div>
          <div className="grid gap-3 grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {Array.from({ length: 8 }).map((_, i) => (
              <div
                key={i}
                className="rounded-xl border border-border-subtle bg-card p-3 space-y-2"
              >
                <div className="h-3.5 w-16 rounded bg-sunken" />
                <div className="h-2.5 w-12 rounded bg-sunken" />
                <div className="h-6 w-full rounded-lg bg-sunken" />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function CreateTableModal({
  isSaving,
  onCancel,
  onSave,
}: {
  isSaving: boolean;
  onCancel: () => void;
  onSave:   (data: { name: string; section?: string; capacity: number; sortOrder: number }) => void;
}) {
  const [name, setName]         = useState("");
  const [section, setSection]   = useState("Main");
  const [capacity, setCapacity] = useState("4");

  const canSave = name.trim() !== "" && parseInt(capacity, 10) > 0;

  return (
    <>
      <div
        className="fixed inset-0 z-40 bg-black/40 backdrop-blur-[2px]"
        onClick={onCancel}
      />
      <div
        role="dialog"
        className="fixed left-1/2 top-1/2 z-50 -translate-x-1/2 -translate-y-1/2 w-[calc(100%-2rem)] max-w-md max-h-[90vh] overflow-y-auto thin-scrollbar rounded-2xl border border-border-subtle bg-elevated p-6 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4 mb-4">
          <div>
            <h3 className="font-display text-[18px] font-extrabold text-text-primary tracking-tight">
              New table
            </h3>
            <p className="text-[12px] text-text-tertiary mt-1">
              You can change everything later.
            </p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="flex h-7 w-7 items-center justify-center rounded-md text-text-tertiary hover:bg-hover transition-colors"
          >
            <X size={14} />
          </button>
        </div>

        <div className="space-y-4">
          <label className="block">
            <span className="block text-[11.5px] font-semibold text-text-tertiary uppercase tracking-wider mb-1.5">
              Name <span className="text-critical">*</span>
            </span>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. T1, Window 4, Patio A"
              maxLength={50}
              autoFocus
              className="h-10 w-full rounded-xl border border-border-subtle bg-card px-3.5 text-[13px] text-text-primary placeholder:text-text-disabled outline-none transition-colors focus:border-text-primary/30 focus:ring-1 focus:ring-text-primary/15"
            />
          </label>

          <div className="grid grid-cols-2 gap-4">
            <label className="block">
              <span className="block text-[11.5px] font-semibold text-text-tertiary uppercase tracking-wider mb-1.5">
                Section
              </span>
              <input
                type="text"
                value={section}
                onChange={(e) => setSection(e.target.value)}
                placeholder="Main, Patio, Bar…"
                className="h-10 w-full rounded-xl border border-border-subtle bg-card px-3.5 text-[13px] text-text-primary placeholder:text-text-disabled outline-none transition-colors focus:border-text-primary/30 focus:ring-1 focus:ring-text-primary/15"
              />
            </label>
            <label className="block">
              <span className="block text-[11.5px] font-semibold text-text-tertiary uppercase tracking-wider mb-1.5">
                Capacity <span className="text-critical">*</span>
              </span>
              <div className="relative">
                <input
                  type="number"
                  value={capacity}
                  onChange={(e) => setCapacity(e.target.value)}
                  min={1}
                  className="h-10 w-full rounded-xl border border-border-subtle bg-card pl-3.5 pr-14 text-[13px] text-text-primary tabular-nums outline-none transition-colors focus:border-text-primary/30 focus:ring-1 focus:ring-text-primary/15"
                />
                <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[11px] text-text-disabled pointer-events-none">
                  seats
                </span>
              </div>
            </label>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 mt-6">
          <button
            type="button"
            onClick={onCancel}
            disabled={isSaving}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border-subtle bg-card px-4 text-[12px] font-semibold text-text-secondary hover:bg-hover hover:text-text-primary transition-colors disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() =>
              canSave &&
              onSave({
                name: name.trim(),
                ...(section.trim() ? { section: section.trim() } : {}),
                capacity: parseInt(capacity, 10),
                sortOrder: 0,
              })
            }
            disabled={!canSave || isSaving}
            className={cn(
              "inline-flex h-9 items-center gap-1.5 rounded-full bg-growth px-4 text-[12px] font-semibold text-growth-foreground transition-colors",
              canSave && !isSaving ? "hover:bg-growth/90" : "opacity-50 cursor-not-allowed",
            )}
          >
            {isSaving ? (
              <Loader2 size={12} className="animate-spin" />
            ) : (
              <Plus size={12} strokeWidth={2.5} />
            )}
            Create
          </button>
        </div>
      </div>
    </>
  );
}
