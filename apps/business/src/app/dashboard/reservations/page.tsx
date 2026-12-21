// app/dashboard/reservations/page.tsx
"use client";

/**
 * Reservations — timeline view grouped by day.
 *
 * Each entry shows the time, guest name + party size, table assignment, and
 * status. Pivots: Today / Upcoming / Past / All. Filters: search, table,
 * status.
 */

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Plus,
  Search,
  X,
  Users,
  Calendar,
  AlertTriangle,
  ChevronDown,
  ChevronRight,
  Check,
  Sofa,
  Phone,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useReservations, useTables } from "@/lib/hooks/use-dashboard";
import { asArray } from "../_components/resource-page";

type ReservationStatus =
  | "PENDING"
  | "CONFIRMED"
  | "SEATED"
  | "COMPLETED"
  | "CANCELLED"
  | "NO_SHOW";

const STATUS_META: Record<
  ReservationStatus,
  { label: string; dotCls: string; chipCls: string }
> = {
  PENDING:   { label: "Pending",   dotCls: "bg-text-secondary", chipCls: "bg-card text-text-secondary border-border-subtle" },
  CONFIRMED: { label: "Confirmed", dotCls: "bg-growth",         chipCls: "bg-growth/10 text-growth border-growth/15" },
  SEATED:    { label: "Seated",    dotCls: "bg-info",      chipCls: "bg-sunken text-text-primary border-border-subtle" },
  COMPLETED: { label: "Completed", dotCls: "bg-text-disabled",  chipCls: "bg-sunken text-text-tertiary border-border-subtle" },
  CANCELLED: { label: "Cancelled", dotCls: "bg-critical",       chipCls: "bg-critical/10 text-critical border-critical/15" },
  NO_SHOW:   { label: "No show",   dotCls: "bg-critical",       chipCls: "bg-critical/10 text-critical border-critical/15" },
};

interface Reservation {
  id?: string;
  tableId?: string | null;
  table?: { id?: string; name?: string; section?: string } | null;
  customerId?: string | null;
  customer?: { id?: string; name?: string } | null;
  guestName?: string | null;
  guestEmail?: string | null;
  guestPhone?: string | null;
  guestCount?: number | null;
  startsAt?: string | null;
  endsAt?: string | null;
  status?: ReservationStatus | string | null;
  notes?: string | null;
  createdAt?: string | null;
}

interface Table {
  id?: string;
  name?: string | null;
  section?: string | null;
  capacity?: number | null;
}

type PivotId = "today" | "upcoming" | "past" | "all";

const PIVOTS: { id: PivotId; label: string }[] = [
  { id: "today",    label: "Today"    },
  { id: "upcoming", label: "Upcoming" },
  { id: "past",     label: "Past"     },
  { id: "all",      label: "All"      },
];

const STATUSES: ReservationStatus[] = [
  "PENDING", "CONFIRMED", "SEATED", "COMPLETED", "CANCELLED", "NO_SHOW",
];

function startOfToday(): number {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}
function endOfToday(): number {
  const d = new Date();
  d.setHours(23, 59, 59, 999);
  return d.getTime();
}

function ReservationsPageInner() {
  const router         = useRouter();
  const searchParams   = useSearchParams();
  const initialTableId = searchParams.get("tableId") ?? "all";

  const reservationsQ = useReservations({ limit: 200 } as any);
  const tablesQ       = useTables();

  const reservations = asArray<Reservation>(reservationsQ.data);
  const tables       = asArray<Table>(tablesQ.data);

  const [activeView,   setActiveView]   = useState<PivotId>("today");
  const [search,       setSearch]       = useState("");
  const [tableId,      setTableId]      = useState<string>(initialTableId);
  const [statusFilter, setStatusFilter] = useState<ReservationStatus | "all">("all");

  // Counts per pivot
  const counts = useMemo(() => {
    const t0 = startOfToday();
    const t1 = endOfToday();
    const c: Record<PivotId, number> = {
      today: 0, upcoming: 0, past: 0, all: reservations.length,
    };
    for (const r of reservations) {
      const at = r.startsAt ? Date.parse(r.startsAt) : 0;
      if (at >= t0 && at <= t1) c.today++;
      if (at > t1) c.upcoming++;
      if (at < t0) c.past++;
    }
    return c;
  }, [reservations]);

  // Pending today
  const pendingTodayCount = useMemo(() => {
    const t0 = startOfToday();
    const t1 = endOfToday();
    return reservations.filter((r) => {
      const at = r.startsAt ? Date.parse(r.startsAt) : 0;
      return at >= t0 && at <= t1 && r.status === "PENDING";
    }).length;
  }, [reservations]);

  const filtered = useMemo(() => {
    const t0 = startOfToday();
    const t1 = endOfToday();

    let r = reservations.filter((res) => {
      const at = res.startsAt ? Date.parse(res.startsAt) : 0;

      if (activeView === "today"    && (at < t0 || at > t1)) return false;
      if (activeView === "upcoming" && at <= t1) return false;
      if (activeView === "past"     && at >= t0) return false;

      if (tableId !== "all") {
        const rt = res.table?.id ?? res.tableId;
        if (rt !== tableId) return false;
      }

      if (statusFilter !== "all" && res.status !== statusFilter) return false;

      return true;
    });

    const q = search.trim().toLowerCase();
    if (q) {
      r = r.filter((res) =>
        [
          res.guestName ?? "",
          res.guestEmail ?? "",
          res.guestPhone ?? "",
          res.notes ?? "",
        ]
          .join(" ")
          .toLowerCase()
          .includes(q),
      );
    }

    return [...r].sort((a, b) => {
      const ta = a.startsAt ? Date.parse(a.startsAt) : 0;
      const tb = b.startsAt ? Date.parse(b.startsAt) : 0;
      return activeView === "past" ? tb - ta : ta - tb;
    });
  }, [reservations, activeView, tableId, statusFilter, search]);

  // Group by day
  const grouped = useMemo(() => {
    const map = new Map<string, Reservation[]>();
    for (const r of filtered) {
      const key = r.startsAt ? new Date(r.startsAt).toDateString() : "—";
      const arr = map.get(key) ?? [];
      arr.push(r);
      map.set(key, arr);
    }
    return [...map.entries()].map(([dayKey, items]) => ({ dayKey, items }));
  }, [filtered]);

  const activeTable = tables.find((t) => t.id === tableId);
  const hasFilters =
    search.trim() !== "" || tableId !== "all" || statusFilter !== "all";

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-7 pb-12">
      <header className="flex flex-wrap items-start justify-between gap-4 mb-5">
        <p className="text-[13px] text-text-secondary max-w-md leading-relaxed">
          Track who's coming, when, and where they're sitting. Take walk-ins,
          confirm phone bookings, mark guests as seated.
        </p>
        <button
          type="button"
          onClick={() => router.push("/dashboard/reservations/new")}
          className="inline-flex h-10 items-center gap-2 rounded-full bg-growth px-5 text-[12.5px] font-semibold text-growth-foreground shadow-[0_1px_3px_-1px_rgba(0,0,0,0.25),inset_0_1px_0_rgba(255,255,255,0.08)] hover:bg-growth/90 transition-colors"
        >
          <Plus size={14} strokeWidth={2.5} />
          New reservation
        </button>
      </header>

      {/* Pending-today banner */}
      {pendingTodayCount > 0 && activeView !== "today" && (
        <button
          type="button"
          onClick={() => {
            setActiveView("today");
            setStatusFilter("PENDING");
          }}
          className="group flex w-full items-center gap-3 rounded-xl border border-border-subtle bg-card px-4 py-3 mb-5 text-left hover:border-text-primary/20 hover:bg-hover transition-colors"
        >
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-critical/10">
            <AlertTriangle size={13} className="text-critical" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[12.5px] font-semibold text-text-primary">
              <span className="tabular-nums">{pendingTodayCount}</span>{" "}
              {pendingTodayCount === 1 ? "reservation" : "reservations"} today
              still awaiting confirmation
            </p>
            <p className="text-[11px] text-text-tertiary">
              Confirm with the guest so the host knows to expect them.
            </p>
          </div>
          <span className="text-[11.5px] font-semibold text-text-tertiary group-hover:text-text-primary transition-colors flex items-center gap-1">
            Review
            <ChevronRight size={12} className="transition-transform group-hover:translate-x-0.5" />
          </span>
        </button>
      )}

      {/* Pivot strip */}
      <div className="flex items-center gap-1 overflow-x-auto overflow-y-hidden [&::-webkit-scrollbar]:hidden -mx-1 px-1 py-0.5">
        {PIVOTS.map((v) => {
          const isActive = activeView === v.id;
          const count = counts[v.id];
          return (
            <button
              key={v.id}
              type="button"
              onClick={() => setActiveView(v.id)}
              className={cn(
                "inline-flex items-center gap-2 h-9 px-3.5 rounded-full text-[12.5px] font-semibold whitespace-nowrap shrink-0 transition-colors",
                isActive
                  ? "bg-primary text-primary-foreground"
                  : "text-text-tertiary hover:text-text-primary hover:bg-hover",
              )}
            >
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

      {/* Toolbar */}
      <div className="flex items-center gap-2 mt-3 flex-wrap">
        <div className="relative flex-1 min-w-50">
          <Search
            size={13}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-text-disabled pointer-events-none"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search guests, phone, email…"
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

        <DropdownChip
          active={tableId !== "all"}
          icon={Sofa}
          label={activeTable?.name ?? "All tables"}
        >
          <DropdownItem
            active={tableId === "all"}
            onSelect={() => setTableId("all")}
          >
            All tables
          </DropdownItem>
          <div className="my-1 h-px bg-border-subtle" />
          {tables.map((t) => (
            <DropdownItem
              key={t.id}
              active={tableId === t.id}
              onSelect={() => setTableId(t.id ?? "")}
            >
              {t.name}
              {t.section && (
                <span className="text-text-disabled font-normal"> · {t.section}</span>
              )}
            </DropdownItem>
          ))}
        </DropdownChip>

        <DropdownChip
          active={statusFilter !== "all"}
          label={
            statusFilter === "all"
              ? "Any status"
              : STATUS_META[statusFilter].label
          }
        >
          <DropdownItem
            active={statusFilter === "all"}
            onSelect={() => setStatusFilter("all")}
          >
            Any status
          </DropdownItem>
          <div className="my-1 h-px bg-border-subtle" />
          {STATUSES.map((s) => (
            <DropdownItem
              key={s}
              active={statusFilter === s}
              onSelect={() => setStatusFilter(s)}
            >
              <span className="inline-flex items-center gap-2">
                <span
                  className={cn("h-1.5 w-1.5 rounded-full", STATUS_META[s].dotCls)}
                />
                {STATUS_META[s].label}
              </span>
            </DropdownItem>
          ))}
        </DropdownChip>
      </div>

      {hasFilters && (
        <div className="flex items-center justify-between mt-3 mb-2 text-[11px] text-text-disabled">
          <span className="tabular-nums">
            {filtered.length} {filtered.length === 1 ? "match" : "matches"}
          </span>
          <button
            type="button"
            onClick={() => {
              setSearch("");
              setTableId("all");
              setStatusFilter("all");
            }}
            className="font-semibold text-text-tertiary hover:text-text-primary transition-colors"
          >
            Clear filters
          </button>
        </div>
      )}

      {/* Timeline */}
      <div className="mt-6">
        {reservationsQ.isLoading ? (
          <TimelineSkeleton />
        ) : grouped.length === 0 ? (
          <EmptyState
            activeView={activeView}
            hasFilters={hasFilters}
            totalReservations={reservations.length}
            onAddNew={() => router.push("/dashboard/reservations/new")}
            onClearFilters={() => {
              setSearch("");
              setTableId("all");
              setStatusFilter("all");
              setActiveView("all");
            }}
          />
        ) : (
          <div className="space-y-8">
            {grouped.map((group) => (
              <DayGroup
                key={group.dayKey}
                dayKey={group.dayKey}
                items={group.items}
                onOpen={(id) =>
                  id && router.push(`/dashboard/reservations/${id}`)
                }
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default function ReservationsPage() {
  return (
    <Suspense>
      <ReservationsPageInner />
    </Suspense>
  );
}

// ─── Day group ──────────────────────────────────────────────────────────

function DayGroup({
  dayKey,
  items,
  onOpen,
}: {
  dayKey: string;
  items:  Reservation[];
  onOpen: (id?: string) => void;
}) {
  const totalGuests = items.reduce((sum, r) => sum + Number(r.guestCount ?? 0), 0);

  return (
    <section>
      <header className="flex items-baseline gap-3 mb-3">
        <h2 className="font-display text-[12px] font-bold uppercase tracking-[0.22em] text-text-primary">
          {formatDayLabel(dayKey)}
        </h2>
        <span className="text-[10.5px] font-bold tabular-nums text-text-disabled">
          {items.length} {items.length === 1 ? "booking" : "bookings"} ·{" "}
          {totalGuests} {totalGuests === 1 ? "guest" : "guests"}
        </span>
        <span className="flex-1 h-px bg-border-subtle" />
      </header>

      <div className="overflow-hidden rounded-xl border border-border-subtle">
        {items.map((r, i) => (
          <ReservationRow
            key={r.id ?? i}
            reservation={r}
            isLast={i === items.length - 1}
            onClick={() => onOpen(r.id)}
          />
        ))}
      </div>
    </section>
  );
}

function ReservationRow({
  reservation,
  isLast,
  onClick,
}: {
  reservation: Reservation;
  isLast:      boolean;
  onClick:     () => void;
}) {
  const r = reservation;
  const status = (r.status ?? "PENDING") as ReservationStatus;
  const meta = STATUS_META[status] ?? STATUS_META.PENDING;
  const timeStr = formatTime(r.startsAt);
  const endStr = formatTime(r.endsAt);
  const guestName = r.guestName ?? r.customer?.name ?? "Unnamed guest";

  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "group flex items-center gap-4 w-full px-4 py-3 text-left hover:bg-hover transition-colors",
        !isLast && "border-b border-border-subtle",
      )}
    >
      <div className="w-16 shrink-0">
        <p className="font-display text-[15px] font-bold tabular-nums text-text-primary leading-none">
          {timeStr}
        </p>
        {endStr && (
          <p className="text-[10px] text-text-disabled tabular-nums mt-1">
            → {endStr}
          </p>
        )}
      </div>

      <span className="h-9 w-px bg-border-subtle" />

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2 flex-wrap">
          <p className="text-[13px] font-semibold text-text-primary truncate">
            {guestName}
          </p>
          <span className="inline-flex items-center gap-1 text-[11px] text-text-tertiary">
            <Users size={10} className="text-text-disabled" />
            <span className="tabular-nums font-medium">{r.guestCount ?? 0}</span>
          </span>
        </div>
        <div className="flex items-center gap-2 mt-0.5 text-[11px] text-text-tertiary">
          {r.table?.name ? (
            <span className="inline-flex items-center gap-1">
              <Sofa size={10} className="text-text-disabled" />
              {r.table.name}
              {r.table.section && (
                <span className="text-text-disabled">· {r.table.section}</span>
              )}
            </span>
          ) : (
            <span className="text-text-disabled italic">No table assigned</span>
          )}
          {r.guestPhone && (
            <>
              <span className="text-border-default">·</span>
              <span className="inline-flex items-center gap-1">
                <Phone size={9} className="text-text-disabled" />
                {r.guestPhone}
              </span>
            </>
          )}
        </div>
      </div>

      <span
        className={cn(
          "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10.5px] font-bold uppercase tracking-wider shrink-0",
          meta.chipCls,
        )}
      >
        <span className={cn("h-1.5 w-1.5 rounded-full", meta.dotCls)} />
        {meta.label}
      </span>

      <ChevronRight
        size={12}
        className="text-text-disabled opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
      />
    </button>
  );
}

// ─── Dropdown ───────────────────────────────────────────────────────────

function DropdownChip({
  active,
  icon: Icon,
  label,
  children,
}: {
  active:   boolean;
  icon?:    React.ComponentType<{ size?: number; strokeWidth?: number; className?: string }>;
  label:    string;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  return (
    <div className="relative shrink-0" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={cn(
          "inline-flex h-9 items-center gap-1.5 rounded-full border bg-card px-3 text-[12px] font-semibold transition-colors",
          active
            ? "border-text-primary/30 text-text-primary"
            : "border-border-subtle text-text-secondary hover:text-text-primary hover:bg-hover",
        )}
      >
        {Icon && <Icon size={12} className="text-text-tertiary" />}
        <span className="truncate max-w-40">{label}</span>
        <ChevronDown size={11} className="text-text-tertiary" />
      </button>
      {open && (
        <div
          className="absolute right-0 top-full z-30 mt-2 min-w-56 rounded-xl border border-border-subtle bg-elevated p-1 shadow-[0_12px_32px_-8px_rgba(0,0,0,0.25)] max-h-80 overflow-y-auto thin-scrollbar"
          onClick={() => setOpen(false)}
        >
          {children}
        </div>
      )}
    </div>
  );
}

function DropdownItem({
  active,
  onSelect,
  children,
}: {
  active:   boolean;
  onSelect: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className={cn(
        "flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-[12.5px] transition-colors",
        active
          ? "bg-sunken text-text-primary font-semibold"
          : "text-text-secondary hover:bg-hover hover:text-text-primary",
      )}
    >
      <span
        className={cn(
          "flex h-4 w-4 shrink-0 items-center justify-center rounded-md border",
          active ? "border-text-primary bg-primary" : "border-border-subtle",
        )}
      >
        {active && <Check size={9} strokeWidth={3} className="text-primary-foreground" />}
      </span>
      <span className="truncate">{children}</span>
    </button>
  );
}

// ─── Empty + skeleton ───────────────────────────────────────────────────

function EmptyState({
  activeView,
  hasFilters,
  totalReservations,
  onAddNew,
  onClearFilters,
}: {
  activeView:        PivotId;
  hasFilters:        boolean;
  totalReservations: number;
  onAddNew:          () => void;
  onClearFilters:    () => void;
}) {
  const truly = totalReservations === 0;
  const headline = truly
    ? "No reservations yet"
    : hasFilters
      ? "No matches"
      : activeView === "today"
        ? "Nothing booked today"
        : activeView === "upcoming"
          ? "Nothing booked yet"
          : "No past bookings";
  const sub = truly
    ? "Take a walk-in or accept a phone booking to start your reservation log."
    : hasFilters
      ? "Try a different search or clear filters."
      : activeView === "today"
        ? "Take a walk-in or pull up upcoming bookings."
        : activeView === "upcoming"
          ? "When customers book ahead, they'll show up here."
          : "Bookings move here once their service window ends.";

  return (
    <div className="rounded-2xl border border-dashed border-border-subtle bg-card/40 px-6 py-14 text-center">
      <div className="flex h-12 w-12 mx-auto items-center justify-center rounded-full border border-border-subtle bg-card mb-4">
        <Calendar size={18} className="text-text-tertiary" />
      </div>
      <p className="font-display text-[18px] font-extrabold text-text-primary tracking-tight">
        {headline}
      </p>
      <p className="mt-1.5 text-[12.5px] text-text-tertiary max-w-sm mx-auto">
        {sub}
      </p>
      <div className="mt-5 flex items-center justify-center gap-2">
        {hasFilters && (
          <button
            type="button"
            onClick={onClearFilters}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border-subtle bg-card px-4 text-[12px] font-semibold text-text-secondary hover:bg-hover hover:text-text-primary transition-colors"
          >
            Clear filters
          </button>
        )}
        <button
          type="button"
          onClick={onAddNew}
          className="inline-flex h-9 items-center gap-1.5 rounded-full bg-growth px-4 text-[12px] font-semibold text-growth-foreground hover:bg-growth/90 transition-colors"
        >
          <Plus size={13} strokeWidth={2.5} />
          New reservation
        </button>
      </div>
    </div>
  );
}

function TimelineSkeleton() {
  return (
    <div className="space-y-8 animate-pulse">
      {Array.from({ length: 2 }).map((_, s) => (
        <div key={s}>
          <div className="flex items-baseline gap-3 mb-3">
            <div className="h-3 w-16 rounded bg-sunken" />
            <div className="flex-1 h-px bg-border-subtle" />
          </div>
          <div className="rounded-xl border border-border-subtle overflow-hidden">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className={cn(
                  "flex items-center gap-4 px-4 py-3",
                  i < 3 && "border-b border-border-subtle",
                )}
              >
                <div className="w-16 space-y-1.5">
                  <div className="h-4 w-12 rounded bg-sunken" />
                  <div className="h-2.5 w-10 rounded bg-sunken" />
                </div>
                <span className="h-9 w-px bg-border-subtle" />
                <div className="flex-1 space-y-1.5">
                  <div className="h-3 w-1/3 rounded bg-sunken" />
                  <div className="h-2.5 w-1/4 rounded bg-sunken" />
                </div>
                <div className="h-5 w-20 rounded-full bg-sunken" />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

// ─── Date helpers ───────────────────────────────────────────────────────

function formatDayLabel(dayKey: string): string {
  if (dayKey === "—") return "—";
  const d = new Date(dayKey);
  if (isNaN(d.getTime())) return dayKey;

  const today = new Date();
  const tomorrow = new Date();
  tomorrow.setDate(today.getDate() + 1);
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);

  const sameDay = (a: Date, b: Date) =>
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate();

  const dateStr = d.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });

  if (sameDay(d, today)) return `Today · ${dateStr}`;
  if (sameDay(d, tomorrow)) return `Tomorrow · ${dateStr}`;
  if (sameDay(d, yesterday)) return `Yesterday · ${dateStr}`;
  return dateStr;
}

function formatTime(iso?: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "—";
  return d.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });
}
