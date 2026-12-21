// app/dashboard/schedule/page.tsx
"use client";

/**
 * Schedule — chronological timeline of shifts grouped by day.
 *
 * Replaces the old /shifts page. The header surfaces "on now" — anyone
 * currently clocked in. Pivots: Today / This week / Past / All. Filter by
 * team member. Each row shows time block, member, status, with clock-in /
 * clock-out actions for active shifts.
 *
 * Create-shift modal asks for member, scheduled start, duration, notes —
 * keeps planning fast.
 */

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Plus,
  Search,
  X,
  Users,
  Calendar,
  ChevronDown,
  ChevronRight,
  Check,
  PlayCircle,
  StopCircle,
  Loader2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  useShifts,
  useMembers,
  useCreateShift,
  useClockIn,
  useClockOut,
} from "@/lib/hooks/use-dashboard";
import { asArray } from "../_components/resource-page";

interface Shift {
  id?: string;
  memberId?: string | null;
  member?: {
    id?: string;
    role?: string;
    position?: string;
    user?: {
      firstName?: string;
      lastName?: string;
      avatar?: string;
    };
  };
  scheduledStart?: string | null;
  scheduledEnd?: string | null;
  clockInAt?: string | null;
  clockOutAt?: string | null;
  breakMinutes?: number | null;
  notes?: string | null;
  createdAt?: string | null;
}

interface Member {
  id?: string;
  role?: string;
  position?: string | null;
  user?: { firstName?: string; lastName?: string };
}

type ShiftState = "scheduled" | "late" | "active" | "completed" | "missed";

const STATE_META: Record<
  ShiftState,
  { label: string; dotCls: string; chipCls: string }
> = {
  scheduled: { label: "Scheduled", dotCls: "bg-text-secondary", chipCls: "bg-card text-text-secondary border-border-subtle" },
  late:      { label: "Late",      dotCls: "bg-critical",       chipCls: "bg-critical/10 text-critical border-critical/15" },
  active:    { label: "On shift",  dotCls: "bg-growth",         chipCls: "bg-growth/10 text-growth border-growth/15" },
  completed: { label: "Completed", dotCls: "bg-text-disabled",  chipCls: "bg-sunken text-text-tertiary border-border-subtle" },
  missed:    { label: "Missed",    dotCls: "bg-critical",       chipCls: "bg-critical/10 text-critical border-critical/15" },
};

function stateOf(s: Shift): ShiftState {
  if (s.clockOutAt) return "completed";
  if (s.clockInAt) return "active";
  const now = Date.now();
  const start = s.scheduledStart ? Date.parse(s.scheduledStart) : 0;
  const end   = s.scheduledEnd   ? Date.parse(s.scheduledEnd)   : 0;
  if (end && now > end) return "missed";
  if (start && now > start) return "late";
  return "scheduled";
}

type PivotId = "today" | "week" | "past" | "all";
const PIVOTS: { id: PivotId; label: string }[] = [
  { id: "today", label: "Today"     },
  { id: "week",  label: "This week" },
  { id: "past",  label: "Past"      },
  { id: "all",   label: "All"       },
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
function endOfWeek(): number {
  const d = new Date();
  const day = d.getDay(); // 0 (Sun) - 6 (Sat)
  const daysToSunday = 6 - day; // Treat Sat night as end of week
  d.setDate(d.getDate() + daysToSunday);
  d.setHours(23, 59, 59, 999);
  return d.getTime();
}

function SchedulePageInner() {
  const router       = useRouter();
  const searchParams = useSearchParams();
  const initialMember = searchParams.get("memberId") ?? "all";

  const shiftsQ       = useShifts({ limit: 200 } as any);
  const membersQ      = useMembers();
  const createShift   = useCreateShift();
  const clockIn       = useClockIn();
  const clockOut      = useClockOut();

  const shifts  = asArray<Shift>(shiftsQ.data);
  const members = asArray<Member>(membersQ.data);

  const [activeView, setActiveView] = useState<PivotId>("today");
  const [search,     setSearch]     = useState("");
  const [memberId,   setMemberId]   = useState<string>(initialMember);
  const [createOpen, setCreateOpen] = useState(false);

  // Live "on shift now" — clocked in, not clocked out
  const onShiftNow = useMemo(
    () => shifts.filter((s) => s.clockInAt && !s.clockOutAt),
    [shifts],
  );

  const counts = useMemo(() => {
    const t0 = startOfToday();
    const t1 = endOfToday();
    const wkEnd = endOfWeek();
    const c: Record<PivotId, number> = { today: 0, week: 0, past: 0, all: shifts.length };
    for (const s of shifts) {
      const at = s.scheduledStart ? Date.parse(s.scheduledStart) : 0;
      if (at >= t0 && at <= t1) c.today++;
      if (at >= t0 && at <= wkEnd) c.week++;
      if (at < t0) c.past++;
    }
    return c;
  }, [shifts]);

  const filtered = useMemo(() => {
    const t0 = startOfToday();
    const t1 = endOfToday();
    const wkEnd = endOfWeek();

    let r = shifts.filter((s) => {
      const at = s.scheduledStart ? Date.parse(s.scheduledStart) : 0;
      if (activeView === "today" && (at < t0 || at > t1)) return false;
      if (activeView === "week"  && (at < t0 || at > wkEnd)) return false;
      if (activeView === "past"  && at >= t0) return false;
      if (memberId !== "all") {
        const mid = s.member?.id ?? s.memberId;
        if (mid !== memberId) return false;
      }
      return true;
    });

    const q = search.trim().toLowerCase();
    if (q) {
      r = r.filter((s) => {
        const m = s.member;
        const name = `${m?.user?.firstName ?? ""} ${m?.user?.lastName ?? ""}`.trim();
        return [name, m?.position ?? "", s.notes ?? ""]
          .join(" ")
          .toLowerCase()
          .includes(q);
      });
    }

    return [...r].sort((a, b) => {
      const ta = a.scheduledStart ? Date.parse(a.scheduledStart) : 0;
      const tb = b.scheduledStart ? Date.parse(b.scheduledStart) : 0;
      return activeView === "past" ? tb - ta : ta - tb;
    });
  }, [shifts, activeView, memberId, search]);

  const grouped = useMemo(() => {
    const map = new Map<string, Shift[]>();
    for (const s of filtered) {
      const key = s.scheduledStart ? new Date(s.scheduledStart).toDateString() : "—";
      const arr = map.get(key) ?? [];
      arr.push(s);
      map.set(key, arr);
    }
    return [...map.entries()].map(([dayKey, items]) => ({ dayKey, items }));
  }, [filtered]);

  const activeMember = members.find((m) => m.id === memberId);
  const hasFilters =
    search.trim() !== "" || memberId !== "all" || activeView !== "today";

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-7 pb-12">
      <header className="flex flex-wrap items-start justify-between gap-4 mb-5">
        <p className="text-[13px] text-text-secondary max-w-md leading-relaxed">
          Who's working and when. Plan shifts ahead, see who's on the floor
          right now, and track actual hours via clock-in / clock-out.
        </p>
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex h-10 items-center gap-2 rounded-full bg-growth px-5 text-[12.5px] font-semibold text-growth-foreground shadow-[0_1px_3px_-1px_rgba(0,0,0,0.25),inset_0_1px_0_rgba(255,255,255,0.08)] hover:bg-growth/90 transition-colors"
        >
          <Plus size={14} strokeWidth={2.5} />
          New shift
        </button>
      </header>

      {/* On shift now */}
      {onShiftNow.length > 0 && (
        <section className="rounded-xl border border-border-subtle bg-card mb-5 px-4 py-3.5">
          <div className="flex items-baseline gap-2 mb-2.5">
            <span className="inline-flex h-2 w-2 rounded-full bg-growth animate-pulse" />
            <h2 className="font-display text-[11px] font-bold uppercase tracking-[0.22em] text-text-primary">
              On shift now
            </h2>
            <span className="text-[10.5px] font-bold tabular-nums text-text-disabled">
              {onShiftNow.length}
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {onShiftNow.map((s, i) => (
              <OnShiftChip
                key={s.id ?? i}
                shift={s}
                onClick={() => s.id && router.push(`/dashboard/schedule/${s.id}`)}
                onClockOut={() => s.id && clockOut.mutate({ shiftId: s.id })}
                isLoading={clockOut.isPending}
              />
            ))}
          </div>
        </section>
      )}

      {/* Pivot */}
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
            placeholder="Search by teammate, position, notes…"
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
          active={memberId !== "all"}
          icon={Users}
          label={
            activeMember
              ? `${activeMember.user?.firstName ?? ""} ${activeMember.user?.lastName ?? ""}`.trim() ||
                "Member"
              : "All teammates"
          }
        >
          <DropdownItem
            active={memberId === "all"}
            onSelect={() => setMemberId("all")}
          >
            All teammates
          </DropdownItem>
          <div className="my-1 h-px bg-border-subtle" />
          {members.map((m) => {
            const name = `${m.user?.firstName ?? ""} ${m.user?.lastName ?? ""}`.trim() || "Pending user";
            return (
              <DropdownItem
                key={m.id}
                active={memberId === m.id}
                onSelect={() => setMemberId(m.id ?? "")}
              >
                {name}
                {m.position && (
                  <span className="text-text-disabled font-normal"> · {m.position}</span>
                )}
              </DropdownItem>
            );
          })}
        </DropdownChip>
      </div>

      {hasFilters && (
        <div className="flex items-center justify-between mt-3 mb-2 text-[11px] text-text-disabled">
          <span className="tabular-nums">
            {filtered.length} {filtered.length === 1 ? "shift" : "shifts"}
          </span>
          <button
            type="button"
            onClick={() => {
              setSearch("");
              setMemberId("all");
              setActiveView("today");
            }}
            className="font-semibold text-text-tertiary hover:text-text-primary transition-colors"
          >
            Reset
          </button>
        </div>
      )}

      <div className="mt-6">
        {shiftsQ.isLoading ? (
          <TimelineSkeleton />
        ) : grouped.length === 0 ? (
          <EmptyState
            activeView={activeView}
            hasFilters={hasFilters}
            totalShifts={shifts.length}
            onAddNew={() => setCreateOpen(true)}
            onReset={() => {
              setSearch("");
              setMemberId("all");
              setActiveView("all");
            }}
          />
        ) : (
          <div className="space-y-8">
            {grouped.map((g) => (
              <DayGroup
                key={g.dayKey}
                dayKey={g.dayKey}
                items={g.items}
                onOpen={(id) => id && router.push(`/dashboard/schedule/${id}`)}
                onClockIn={(id) => clockIn.mutate(id)}
                onClockOut={(id) => clockOut.mutate({ shiftId: id })}
                isClockingIn={clockIn.isPending}
                isClockingOut={clockOut.isPending}
              />
            ))}
          </div>
        )}
      </div>

      {createOpen && (
        <CreateShiftModal
          members={members}
          presetMemberId={memberId !== "all" ? memberId : ""}
          isSaving={createShift.isPending}
          onCancel={() => setCreateOpen(false)}
          onSave={(data) =>
            createShift.mutate(data as any, {
              onSuccess: () => setCreateOpen(false),
            })
          }
        />
      )}
    </div>
  );
}

export default function SchedulePage() {
  return (
    <Suspense>
      <SchedulePageInner />
    </Suspense>
  );
}

// ─── On shift chip ──────────────────────────────────────────────────────

function OnShiftChip({
  shift,
  onClick,
  onClockOut,
  isLoading,
}: {
  shift:      Shift;
  onClick:    () => void;
  onClockOut: () => void;
  isLoading:  boolean;
}) {
  const u = shift.member?.user ?? {};
  const name = `${u.firstName ?? ""} ${u.lastName ?? ""}`.trim() || "Teammate";
  const initials =
    name
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0])
      .join("")
      .toUpperCase() || "?";

  const inSince = shift.clockInAt
    ? new Date(shift.clockInAt).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })
    : null;

  return (
    <div className="group inline-flex items-center gap-2 rounded-full border border-border-subtle bg-background px-1.5 py-1 hover:border-text-primary/15 transition-colors">
      <button type="button" onClick={onClick} className="flex items-center gap-2 min-w-0">
        <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full overflow-hidden bg-sunken">
          {u.avatar ? (
            <img src={u.avatar} alt="" className="h-full w-full object-cover" />
          ) : (
            <span className="text-[9.5px] font-bold text-text-secondary">{initials}</span>
          )}
        </div>
        <div className="text-left">
          <p className="text-[11.5px] font-semibold text-text-primary leading-tight">
            {name}
          </p>
          {inSince && (
            <p className="text-[9.5px] text-text-disabled leading-tight tabular-nums">
              In at {inSince}
            </p>
          )}
        </div>
      </button>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          if (!confirm(`Clock ${name} out?`)) return;
          onClockOut();
        }}
        disabled={isLoading}
        title="Clock out"
        className="flex h-6 w-6 items-center justify-center rounded-full text-text-disabled hover:text-critical hover:bg-critical/10 transition-colors disabled:opacity-50 shrink-0"
      >
        {isLoading ? <Loader2 size={11} className="animate-spin" /> : <StopCircle size={12} strokeWidth={2.25} />}
      </button>
    </div>
  );
}

// ─── Day group ──────────────────────────────────────────────────────────

function DayGroup({
  dayKey,
  items,
  onOpen,
  onClockIn,
  onClockOut,
  isClockingIn,
  isClockingOut,
}: {
  dayKey:        string;
  items:         Shift[];
  onOpen:        (id?: string) => void;
  onClockIn:     (id: string) => void;
  onClockOut:    (id: string) => void;
  isClockingIn:  boolean;
  isClockingOut: boolean;
}) {
  const totalHours = items.reduce((sum, s) => {
    if (!s.scheduledStart || !s.scheduledEnd) return sum;
    return sum + (Date.parse(s.scheduledEnd) - Date.parse(s.scheduledStart)) / 3_600_000;
  }, 0);

  return (
    <section>
      <header className="flex items-baseline gap-3 mb-3">
        <h2 className="font-display text-[12px] font-bold uppercase tracking-[0.22em] text-text-primary">
          {formatDayLabel(dayKey)}
        </h2>
        <span className="text-[10.5px] font-bold tabular-nums text-text-disabled">
          {items.length} {items.length === 1 ? "shift" : "shifts"} · {totalHours.toFixed(1)}h scheduled
        </span>
        <span className="flex-1 h-px bg-border-subtle" />
      </header>

      <div className="overflow-hidden rounded-xl border border-border-subtle">
        {items.map((s, i) => (
          <ShiftRow
            key={s.id ?? i}
            shift={s}
            isLast={i === items.length - 1}
            onClick={() => onOpen(s.id)}
            onClockIn={() => s.id && onClockIn(s.id)}
            onClockOut={() => s.id && onClockOut(s.id)}
            isClockingIn={isClockingIn}
            isClockingOut={isClockingOut}
          />
        ))}
      </div>
    </section>
  );
}

function ShiftRow({
  shift,
  isLast,
  onClick,
  onClockIn,
  onClockOut,
  isClockingIn,
  isClockingOut,
}: {
  shift:         Shift;
  isLast:        boolean;
  onClick:       () => void;
  onClockIn:     () => void;
  onClockOut:    () => void;
  isClockingIn:  boolean;
  isClockingOut: boolean;
}) {
  const state = stateOf(shift);
  const meta = STATE_META[state];

  const u = shift.member?.user ?? {};
  const name = `${u.firstName ?? ""} ${u.lastName ?? ""}`.trim() || "Pending teammate";
  const initials =
    name
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0])
      .join("")
      .toUpperCase() || "?";

  const startStr = formatTime(shift.scheduledStart);
  const endStr   = formatTime(shift.scheduledEnd);
  const clockInStr = shift.clockInAt ? formatTime(shift.clockInAt) : null;

  return (
    <div
      className={cn(
        "group flex items-center gap-4 w-full px-4 py-3 hover:bg-hover transition-colors",
        !isLast && "border-b border-border-subtle",
      )}
    >
      {/* Time column */}
      <button
        type="button"
        onClick={onClick}
        className="w-16 shrink-0 text-left"
      >
        <p className="font-display text-[15px] font-bold tabular-nums text-text-primary leading-none">
          {startStr}
        </p>
        {endStr && (
          <p className="text-[10px] text-text-disabled tabular-nums mt-1">
            → {endStr}
          </p>
        )}
      </button>

      <span className="h-9 w-px bg-border-subtle" />

      {/* Member + position */}
      <button
        type="button"
        onClick={onClick}
        className="flex items-center gap-3 min-w-0 flex-1 text-left"
      >
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full overflow-hidden bg-sunken border border-border-subtle">
          {u.avatar ? (
            <img src={u.avatar} alt="" className="h-full w-full object-cover" />
          ) : (
            <span className="text-[11px] font-bold text-text-secondary">{initials}</span>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[13px] font-semibold text-text-primary truncate">
            {name}
          </p>
          <p className="text-[10.5px] text-text-tertiary mt-0.5 truncate">
            {shift.member?.position ?? shift.member?.role ?? "—"}
            {clockInStr && (
              <span className="text-text-disabled"> · clocked in {clockInStr}</span>
            )}
          </p>
        </div>
      </button>

      {/* Status chip */}
      <span
        className={cn(
          "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10.5px] font-bold uppercase tracking-wider shrink-0",
          meta.chipCls,
        )}
      >
        <span className={cn("h-1.5 w-1.5 rounded-full", meta.dotCls)} />
        {meta.label}
      </span>

      {/* Action */}
      {state === "scheduled" || state === "late" ? (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onClockIn();
          }}
          disabled={isClockingIn}
          className="inline-flex h-8 items-center gap-1.5 rounded-full bg-primary px-3 text-[11.5px] font-semibold text-background hover:bg-primary/90 transition-colors disabled:opacity-50 shrink-0"
        >
          {isClockingIn ? <Loader2 size={11} className="animate-spin" /> : <PlayCircle size={11} strokeWidth={2.25} />}
          Clock in
        </button>
      ) : state === "active" ? (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onClockOut();
          }}
          disabled={isClockingOut}
          className="inline-flex h-8 items-center gap-1.5 rounded-full border border-border-subtle bg-card px-3 text-[11.5px] font-semibold text-text-secondary hover:text-text-primary hover:bg-hover transition-colors disabled:opacity-50 shrink-0"
        >
          {isClockingOut ? <Loader2 size={11} className="animate-spin" /> : <StopCircle size={11} strokeWidth={2.25} />}
          Clock out
        </button>
      ) : (
        <ChevronRight
          size={12}
          className="text-text-disabled opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
        />
      )}
    </div>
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

// ─── Create modal ──────────────────────────────────────────────────────

const DURATION_PRESETS = [
  { value: "240",  label: "4h"  },
  { value: "360",  label: "6h"  },
  { value: "480",  label: "8h"  },
  { value: "600",  label: "10h" },
  { value: "720",  label: "12h" },
];

function todayYMD(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function CreateShiftModal({
  members,
  presetMemberId,
  isSaving,
  onCancel,
  onSave,
}: {
  members:        Member[];
  presetMemberId: string;
  isSaving:       boolean;
  onCancel:       () => void;
  onSave:         (data: {
    memberId: string;
    scheduledStart: string;
    scheduledEnd: string;
    notes?: string;
  }) => void;
}) {
  const [memberId, setMemberId]       = useState(presetMemberId);
  const [date, setDate]               = useState(todayYMD());
  const [startTime, setStartTime]     = useState("09:00");
  const [durationMin, setDurationMin] = useState("480");
  const [notes, setNotes]             = useState("");

  const startsAtISO = useMemo(() => {
    if (!date || !startTime) return null;
    const d = new Date(`${date}T${startTime}:00`);
    return isNaN(d.getTime()) ? null : d.toISOString();
  }, [date, startTime]);

  const endsAtISO = useMemo(() => {
    if (!startsAtISO) return null;
    const d = new Date(startsAtISO);
    d.setMinutes(d.getMinutes() + parseInt(durationMin || "0", 10));
    return d.toISOString();
  }, [startsAtISO, durationMin]);

  const canSave = memberId !== "" && !!startsAtISO && !!endsAtISO;

  return (
    <>
      <div className="fixed inset-0 z-40 bg-black/40 backdrop-blur-[2px]" onClick={onCancel} />
      <div
        role="dialog"
        className="fixed left-1/2 top-1/2 z-50 -translate-x-1/2 -translate-y-1/2 w-[calc(100%-2rem)] max-w-lg max-h-[90vh] overflow-y-auto thin-scrollbar rounded-2xl border border-border-subtle bg-elevated p-6 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4 mb-4">
          <div>
            <h3 className="font-display text-[18px] font-extrabold text-text-primary tracking-tight">
              New shift
            </h3>
            <p className="text-[12px] text-text-tertiary mt-1">
              Schedule a teammate for a future block.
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

        <label className="block mb-4">
          <span className="block text-[11.5px] font-semibold text-text-tertiary uppercase tracking-wider mb-1.5">
            Teammate <span className="text-critical">*</span>
          </span>
          <div className="relative">
            <select
              value={memberId}
              onChange={(e) => setMemberId(e.target.value)}
              className="h-10 w-full rounded-xl border border-border-subtle bg-card px-3.5 pr-9 text-[13px] text-text-primary outline-none transition-colors focus:border-text-primary/30 focus:ring-1 focus:ring-text-primary/15 appearance-none cursor-pointer"
            >
              {memberId === "" && <option value="" disabled>Pick a teammate…</option>}
              {members.map((m) => {
                const name = `${m.user?.firstName ?? ""} ${m.user?.lastName ?? ""}`.trim() || "Pending user";
                return (
                  <option key={m.id} value={m.id}>
                    {name}
                    {m.position ? ` · ${m.position}` : ""}
                  </option>
                );
              })}
            </select>
            <ChevronDown
              size={13}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-text-tertiary pointer-events-none"
            />
          </div>
        </label>

        <div className="grid grid-cols-1 sm:grid-cols-[1fr_140px_1fr] gap-4 mb-4">
          <label className="block">
            <span className="block text-[11.5px] font-semibold text-text-tertiary uppercase tracking-wider mb-1.5">
              Date <span className="text-critical">*</span>
            </span>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="h-10 w-full rounded-xl border border-border-subtle bg-card px-3.5 text-[13px] text-text-primary outline-none transition-colors focus:border-text-primary/30 focus:ring-1 focus:ring-text-primary/15 tabular-nums"
            />
          </label>
          <label className="block">
            <span className="block text-[11.5px] font-semibold text-text-tertiary uppercase tracking-wider mb-1.5">
              Start <span className="text-critical">*</span>
            </span>
            <input
              type="time"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              className="h-10 w-full rounded-xl border border-border-subtle bg-card px-3.5 text-[13px] text-text-primary outline-none transition-colors focus:border-text-primary/30 focus:ring-1 focus:ring-text-primary/15 tabular-nums"
            />
          </label>
          <label className="block">
            <span className="block text-[11.5px] font-semibold text-text-tertiary uppercase tracking-wider mb-1.5">
              Length
            </span>
            <div className="relative">
              <select
                value={durationMin}
                onChange={(e) => setDurationMin(e.target.value)}
                className="h-10 w-full rounded-xl border border-border-subtle bg-card px-3.5 pr-9 text-[13px] text-text-primary outline-none transition-colors focus:border-text-primary/30 focus:ring-1 focus:ring-text-primary/15 appearance-none cursor-pointer"
              >
                {DURATION_PRESETS.map((d) => (
                  <option key={d.value} value={d.value}>{d.label}</option>
                ))}
              </select>
              <ChevronDown size={13} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-text-tertiary pointer-events-none" />
            </div>
          </label>
        </div>

        {endsAtISO && (
          <p className="text-[11px] text-text-disabled mb-4">
            Ends at{" "}
            <span className="font-semibold tabular-nums text-text-secondary">
              {new Date(endsAtISO).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}
            </span>
            .
          </p>
        )}

        <label className="block mb-1">
          <span className="block text-[11.5px] font-semibold text-text-tertiary uppercase tracking-wider mb-1.5">
            Notes <span className="text-text-disabled normal-case font-normal">(optional)</span>
          </span>
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="e.g. Cover for Tola, opening duties"
            className="h-10 w-full rounded-xl border border-border-subtle bg-card px-3.5 text-[13px] text-text-primary placeholder:text-text-disabled outline-none transition-colors focus:border-text-primary/30 focus:ring-1 focus:ring-text-primary/15"
          />
        </label>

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
                memberId,
                scheduledStart: startsAtISO!,
                scheduledEnd: endsAtISO!,
                ...(notes.trim() ? { notes: notes.trim() } : {}),
              })
            }
            disabled={!canSave || isSaving}
            className={cn(
              "inline-flex h-9 items-center gap-1.5 rounded-full bg-growth px-4 text-[12px] font-semibold text-growth-foreground transition-colors",
              canSave && !isSaving ? "hover:bg-growth/90" : "opacity-50 cursor-not-allowed",
            )}
          >
            {isSaving ? <Loader2 size={12} className="animate-spin" /> : <Plus size={12} strokeWidth={2.5} />}
            Schedule
          </button>
        </div>
      </div>
    </>
  );
}

// ─── Empty + skeleton ──────────────────────────────────────────────────

function EmptyState({
  activeView,
  hasFilters,
  totalShifts,
  onAddNew,
  onReset,
}: {
  activeView:  PivotId;
  hasFilters:  boolean;
  totalShifts: number;
  onAddNew:    () => void;
  onReset:     () => void;
}) {
  const truly = totalShifts === 0;
  const headline = truly
    ? "No shifts scheduled yet"
    : hasFilters
      ? "No shifts match"
      : activeView === "today"
        ? "Nothing scheduled today"
        : activeView === "week"
          ? "Empty week"
          : "No past shifts";
  const sub = truly
    ? "Plan ahead so your team knows when to show up. Add the first shift to get started."
    : hasFilters
      ? "Try clearing filters or switching to a different window."
      : activeView === "today"
        ? "Either it's a quiet day or you haven't planned yet."
        : "Once shifts are scheduled, they'll show up here.";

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
            onClick={onReset}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border-subtle bg-card px-4 text-[12px] font-semibold text-text-secondary hover:bg-hover hover:text-text-primary transition-colors"
          >
            Reset
          </button>
        )}
        <button
          type="button"
          onClick={onAddNew}
          className="inline-flex h-9 items-center gap-1.5 rounded-full bg-growth px-4 text-[12px] font-semibold text-growth-foreground hover:bg-growth/90 transition-colors"
        >
          <Plus size={13} strokeWidth={2.5} />
          New shift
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
                <div className="h-9 w-9 rounded-full bg-sunken" />
                <div className="flex-1 space-y-1.5">
                  <div className="h-3 w-1/3 rounded bg-sunken" />
                  <div className="h-2.5 w-1/4 rounded bg-sunken" />
                </div>
                <div className="h-5 w-20 rounded-full bg-sunken" />
                <div className="h-7 w-20 rounded-full bg-sunken" />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

// ─── Date helpers ──────────────────────────────────────────────────────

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
  return d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
}
