// app/dashboard/tables/[id]/page.tsx
"use client";

/**
 * Table detail — inline-editable form + upcoming reservations.
 *
 * Tables are simple objects (name / section / capacity) so we don't ship a
 * separate /edit route. Everything is editable in place; status changes
 * persist immediately, other fields save on "Save changes".
 */

import { useMemo, useState, useEffect, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Save,
  AlertTriangle,
  Loader2,
  RefreshCw,
  Trash2,
  Users,
  Calendar,
  ChevronRight,
  ChevronDown,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  useTable,
  useUpdateTable,
  useUpdateTableStatus,
  useDeleteTable,
  useReservations,
} from "@/lib/hooks/use-dashboard";
import { asArray } from "../../_components/resource-page";

type TableStatus = "AVAILABLE" | "OCCUPIED" | "RESERVED" | "OUT_OF_SERVICE";

const STATUS_META: Record<
  TableStatus,
  { label: string; description: string; dotCls: string }
> = {
  AVAILABLE:      { label: "Available",      description: "Open for seating",        dotCls: "bg-growth"          },
  OCCUPIED:       { label: "Occupied",       description: "Guests are dining",       dotCls: "bg-critical"        },
  RESERVED:       { label: "Reserved",       description: "Held for a booking",      dotCls: "bg-text-secondary"  },
  OUT_OF_SERVICE: { label: "Out of service", description: "Don't seat guests here",  dotCls: "bg-text-disabled"   },
};

const STATUSES: TableStatus[] = ["AVAILABLE", "OCCUPIED", "RESERVED", "OUT_OF_SERVICE"];

interface Table {
  id?: string;
  name?: string | null;
  section?: string | null;
  capacity?: number | null;
  status?: TableStatus | string | null;
  sortOrder?: number | null;
  createdAt?: string | null;
  updatedAt?: string | null;
}

interface Reservation {
  id?: string;
  tableId?: string | null;
  table?: { id?: string } | null;
  guestName?: string | null;
  guestCount?: number | null;
  startsAt?: string | null;
  endsAt?: string | null;
  status?: string | null;
}

interface FormState {
  name: string;
  section: string;
  capacity: string;
  sortOrder: string;
}

function buildInitial(t: Table): FormState {
  return {
    name:      t.name ?? "",
    section:   t.section ?? "",
    capacity:  t.capacity != null ? String(t.capacity) : "0",
    sortOrder: t.sortOrder != null ? String(t.sortOrder) : "0",
  };
}

export default function TableDetailPage() {
  const router  = useRouter();
  const params  = useParams();
  const tableId = String(params?.id ?? "");

  const { data: table, isLoading, error, refetch } = useTable(tableId) as {
    data:      Table | undefined;
    isLoading: boolean;
    error:     unknown;
    refetch:   () => void;
  };

  // Fetch reservations for this table (the listing endpoint returns all then
  // we filter — keeps us from needing a per-table endpoint that doesn't exist).
  const reservationsQ = useReservations({ limit: 200 } as any);

  const updateTable   = useUpdateTable();
  const updateStatus  = useUpdateTableStatus();
  const deleteTable   = useDeleteTable();

  const [form, setForm] = useState<FormState | null>(null);
  const [statusOpen, setStatusOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    if (table && !form) setForm(buildInitial(table));
  }, [table, form]);

  // Recompute initial when table changes (e.g. after save success) so dirty
  // check is accurate.
  const initial = useMemo(() => (table ? buildInitial(table) : null), [table]);

  const set = useCallback(
    <K extends keyof FormState>(key: K, value: FormState[K]) =>
      setForm((prev) => (prev ? { ...prev, [key]: value } : prev)),
    [],
  );

  const isDirty = !!(form && initial) && (
    form.name !== initial.name ||
    form.section !== initial.section ||
    form.capacity !== initial.capacity ||
    form.sortOrder !== initial.sortOrder
  );

  const canSave =
    !!form &&
    form.name.trim().length > 0 &&
    parseInt(form.capacity || "0", 10) > 0 &&
    isDirty &&
    !updateTable.isPending;

  const handleSave = () => {
    if (!form || !canSave) return;
    setSubmitError(null);
    updateTable.mutate(
      {
        tableId,
        data: {
          name:      form.name.trim(),
          capacity:  parseInt(form.capacity, 10),
          sortOrder: parseInt(form.sortOrder || "0", 10),
          ...(form.section.trim() ? { section: form.section.trim() } : { section: null }),
        } as any,
      } as any,
      {
        onError: (e: any) => setSubmitError(e?.message ?? "Could not save changes"),
      },
    );
  };

  const handleDelete = () =>
    deleteTable.mutate({ tableId } as any, {
      onSuccess: () => router.push("/dashboard/tables"),
    });

  const handleStatusChange = (status: TableStatus) => {
    updateStatus.mutate({ tableId, status });
    setStatusOpen(false);
  };

  if (isLoading || !form) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 animate-pulse space-y-6">
        <div className="h-3 w-32 rounded bg-sunken" />
        <div className="h-9 w-72 rounded bg-sunken" />
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_300px] gap-8">
          <div className="space-y-3">
            <div className="h-44 rounded-xl bg-sunken" />
            <div className="h-44 rounded-xl bg-sunken" />
          </div>
          <div className="h-44 rounded-xl bg-sunken" />
        </div>
      </div>
    );
  }

  if (error || !table) {
    return (
      <div className="max-w-md mx-auto px-4 pt-28 text-center">
        <div className="flex h-12 w-12 mx-auto items-center justify-center rounded-full border border-border-subtle bg-card mb-5">
          <AlertTriangle size={18} className="text-text-tertiary" />
        </div>
        <p className="font-display text-[20px] font-extrabold text-text-primary tracking-tight">
          Table not found
        </p>
        <div className="flex items-center justify-center gap-2 mt-6">
          <button
            type="button"
            onClick={() => refetch()}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border-subtle bg-card px-4 text-[12px] font-semibold text-text-secondary hover:bg-hover hover:text-text-primary transition-colors"
          >
            <RefreshCw size={12} /> Try again
          </button>
          <button
            type="button"
            onClick={() => router.push("/dashboard/tables")}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border-subtle bg-card px-4 text-[12px] font-semibold text-text-secondary hover:bg-hover hover:text-text-primary transition-colors"
          >
            <ArrowLeft size={12} /> Go back
          </button>
        </div>
      </div>
    );
  }

  const status = (table.status ?? "AVAILABLE") as TableStatus;
  const meta   = STATUS_META[status];

  // Upcoming reservations for THIS table (active, future)
  const now = Date.now();
  const upcoming = asArray<Reservation>(reservationsQ.data)
    .filter((r) => {
      const tid = r.table?.id ?? r.tableId;
      if (tid !== tableId) return false;
      if (r.status === "CANCELLED") return false;
      const t = r.startsAt ? Date.parse(r.startsAt) : 0;
      return t >= now - 60 * 60_000; // include reservations starting in the next hour or already started
    })
    .sort((a, b) => Date.parse(a.startsAt ?? "0") - Date.parse(b.startsAt ?? "0"));

  // Past reservations (for history)
  const past = asArray<Reservation>(reservationsQ.data)
    .filter((r) => {
      const tid = r.table?.id ?? r.tableId;
      if (tid !== tableId) return false;
      const t = r.endsAt ? Date.parse(r.endsAt) : 0;
      return t < now && r.status !== "CANCELLED";
    })
    .sort((a, b) => Date.parse(b.startsAt ?? "0") - Date.parse(a.startsAt ?? "0"))
    .slice(0, 5);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 pb-32">
      <div className="flex items-center justify-between mb-7 flex-wrap gap-3">
        <button
          type="button"
          onClick={() => router.push("/dashboard/tables")}
          className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-text-tertiary hover:text-text-primary transition-colors"
        >
          <ArrowLeft size={13} strokeWidth={2.25} />
          Floor plan
        </button>

        <button
          type="button"
          onClick={() => setDeleteOpen(true)}
          className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-text-disabled hover:text-critical transition-colors"
        >
          <Trash2 size={12} strokeWidth={2.25} />
          Delete table
        </button>
      </div>

      <header className="mb-8 max-w-3xl">
        <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-text-tertiary mb-1.5">
          Service · Tables
          {table.section && (
            <>
              {" · "}
              <span className="lowercase tracking-normal">{table.section}</span>
            </>
          )}
        </p>
        <div className="flex items-baseline gap-3 flex-wrap">
          <h1 className="font-display text-[28px] sm:text-[34px] font-extrabold leading-[1.05] tracking-tight text-text-primary">
            {table.name ?? "Unnamed table"}
          </h1>
          {table.capacity != null && (
            <span className="inline-flex items-center gap-1 rounded-full bg-card border border-border-subtle px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-text-secondary">
              <Users size={9} />
              {table.capacity} seats
            </span>
          )}
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_300px] gap-8 lg:gap-10 items-start">
        <div className="min-w-0">

          <FormSection number="01" title="Basics">
            <Field label="Name" required>
              <input
                type="text"
                value={form.name}
                onChange={(e) => set("name", e.target.value)}
                placeholder="e.g. T1, Window 4"
                maxLength={50}
                className={inputCls}
              />
              <CharCount value={form.name.length} max={50} />
            </Field>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Field label="Section">
                <input
                  type="text"
                  value={form.section}
                  onChange={(e) => set("section", e.target.value)}
                  placeholder="Main, Patio, Bar"
                  className={inputCls}
                />
              </Field>
              <Field label="Capacity" required>
                <div className="relative">
                  <input
                    type="number"
                    value={form.capacity}
                    onChange={(e) => set("capacity", e.target.value)}
                    min={1}
                    className={cn(inputCls, "pr-14 tabular-nums")}
                  />
                  <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[11px] text-text-disabled pointer-events-none">
                    seats
                  </span>
                </div>
              </Field>
              <Field label="Sort order">
                <input
                  type="number"
                  value={form.sortOrder}
                  onChange={(e) => set("sortOrder", e.target.value)}
                  min={0}
                  className={cn(inputCls, "tabular-nums")}
                />
                <p className="text-[10.5px] text-text-disabled mt-1">
                  Lower = first in section
                </p>
              </Field>
            </div>
          </FormSection>

          <FormSection number="02" title="Upcoming reservations" subtitle="Bookings on this table from now onwards.">
            {reservationsQ.isLoading ? (
              <div className="space-y-2 animate-pulse">
                {Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="h-14 rounded-lg bg-sunken/50" />
                ))}
              </div>
            ) : upcoming.length === 0 ? (
              <EmptyInline
                message="No upcoming reservations on this table."
                cta="Take one now"
                onCta={() => router.push(`/dashboard/reservations/new?tableId=${tableId}`)}
              />
            ) : (
              <div className="overflow-hidden rounded-xl border border-border-subtle">
                {upcoming.map((r, i) => (
                  <button
                    key={r.id ?? i}
                    type="button"
                    onClick={() => r.id && router.push(`/dashboard/reservations/${r.id}`)}
                    className={cn(
                      "group flex items-center gap-3 w-full px-4 py-3 text-left hover:bg-hover transition-colors",
                      i < upcoming.length - 1 && "border-b border-border-subtle",
                    )}
                  >
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-sunken border border-border-subtle text-text-tertiary shrink-0">
                      <Calendar size={13} strokeWidth={2} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-[12.5px] font-semibold text-text-primary truncate">
                        {r.guestName}{" "}
                        <span className="text-text-tertiary font-normal">· party of {r.guestCount}</span>
                      </p>
                      <p className="text-[10.5px] text-text-tertiary mt-0.5">
                        {formatReservationTime(r.startsAt, r.endsAt)}
                      </p>
                    </div>
                    <ChevronRight size={12} className="text-text-disabled group-hover:text-text-primary transition-colors" />
                  </button>
                ))}
              </div>
            )}
          </FormSection>

          {past.length > 0 && (
            <FormSection number="03" title="Recent seatings" subtitle="The last few bookings hosted at this table.">
              <div className="overflow-hidden rounded-xl border border-border-subtle">
                {past.map((r, i) => (
                  <button
                    key={r.id ?? i}
                    type="button"
                    onClick={() => r.id && router.push(`/dashboard/reservations/${r.id}`)}
                    className={cn(
                      "group flex items-center gap-3 w-full px-4 py-3 text-left hover:bg-hover transition-colors opacity-80 hover:opacity-100",
                      i < past.length - 1 && "border-b border-border-subtle",
                    )}
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-[12.5px] font-semibold text-text-secondary truncate">
                        {r.guestName}{" "}
                        <span className="text-text-disabled font-normal">· party of {r.guestCount}</span>
                      </p>
                      <p className="text-[10.5px] text-text-disabled mt-0.5">
                        {formatReservationTime(r.startsAt, r.endsAt)}
                      </p>
                    </div>
                    <ChevronRight size={11} className="text-text-disabled opacity-0 group-hover:opacity-100 transition-opacity" />
                  </button>
                ))}
              </div>
            </FormSection>
          )}

          <FormSection number="—" title="Audit">
            <dl className="text-[12px] space-y-2.5 max-w-md">
              <AuditRow label="Created" value={formatDateLong(table.createdAt)} />
              <AuditRow label="Last edit" value={formatDateLong(table.updatedAt)} />
            </dl>
          </FormSection>

          {submitError && (
            <div className="mt-6 flex items-start gap-2 rounded-xl border border-critical/20 bg-critical/5 px-4 py-3">
              <AlertTriangle size={13} className="text-critical mt-0.5 shrink-0" />
              <p className="text-[12px] text-critical leading-relaxed">{submitError}</p>
            </div>
          )}
        </div>

        {/* Right sidebar */}
        <aside className="lg:sticky lg:top-20 space-y-5">
          <MetaBlock title="Status">
            <div className="relative" data-popover>
              <button
                type="button"
                onClick={() => setStatusOpen((o) => !o)}
                disabled={updateStatus.isPending}
                className="flex w-full items-center gap-2.5 rounded-xl border border-border-subtle bg-card px-3 py-2.5 text-left hover:bg-hover transition-colors disabled:opacity-50"
              >
                <span className={cn("h-1.5 w-1.5 rounded-full shrink-0", meta.dotCls)} />
                <div className="min-w-0 flex-1">
                  <p className="text-[12.5px] font-semibold text-text-primary">
                    {meta.label}
                  </p>
                  <p className="text-[10.5px] text-text-tertiary mt-0.5">
                    {meta.description}
                  </p>
                </div>
                {updateStatus.isPending ? (
                  <Loader2 size={11} className="animate-spin text-text-disabled" />
                ) : (
                  <ChevronDown
                    size={12}
                    strokeWidth={2.25}
                    className={cn(
                      "text-text-tertiary transition-transform",
                      statusOpen && "rotate-180",
                    )}
                  />
                )}
              </button>
              {statusOpen && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setStatusOpen(false)} />
                  <div className="absolute left-0 right-0 top-full z-20 mt-1.5 rounded-xl border border-border-subtle bg-elevated p-1.5 shadow-[0_12px_32px_-8px_rgba(0,0,0,0.25)]">
                    {STATUSES.map((s) => {
                      const m = STATUS_META[s];
                      const isActive = status === s;
                      return (
                        <button
                          key={s}
                          type="button"
                          onClick={() => handleStatusChange(s)}
                          className={cn(
                            "w-full text-left rounded-lg px-2.5 py-2 transition-colors",
                            isActive ? "bg-sunken" : "hover:bg-hover",
                          )}
                        >
                          <div className="flex items-center gap-2">
                            <span className={cn("h-1.5 w-1.5 rounded-full", m.dotCls)} />
                            <span className="text-[12.5px] font-semibold text-text-primary">
                              {m.label}
                            </span>
                          </div>
                          <p className="text-[10.5px] text-text-tertiary mt-0.5 ml-3.5">
                            {m.description}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </>
              )}
            </div>
          </MetaBlock>

          <MetaBlock title="Quick actions">
            <div className="space-y-2">
              <button
                type="button"
                onClick={() => router.push(`/dashboard/reservations/new?tableId=${tableId}`)}
                className="w-full inline-flex h-9 items-center justify-center gap-1.5 rounded-full bg-primary px-4 text-[12px] font-semibold text-primary-foreground hover:bg-primary/90 transition-colors"
              >
                <Calendar size={12} strokeWidth={2.5} />
                Take a reservation
              </button>
              <button
                type="button"
                onClick={() =>
                  router.push(`/dashboard/reservations?tableId=${tableId}`)
                }
                className="w-full inline-flex h-9 items-center justify-center gap-1.5 rounded-full border border-border-subtle bg-card px-4 text-[12px] font-semibold text-text-secondary hover:bg-hover hover:text-text-primary transition-colors"
              >
                See all bookings
              </button>
            </div>
          </MetaBlock>
        </aside>
      </div>

      {/* Sticky save bar */}
      {isDirty && (
        <div className="mt-10 pt-5 border-t border-border-subtle flex items-center justify-between gap-3 sticky bottom-0 bg-background/95 backdrop-blur-md -mx-4 sm:-mx-6 px-4 sm:px-6 pb-5 z-20">
          <p className="text-[11px] text-text-disabled hidden sm:block">
            You have unsaved changes.
          </p>
          <div className="flex items-center gap-2 ml-auto">
            <button
              type="button"
              onClick={() => setForm(initial)}
              className="inline-flex h-10 items-center gap-1.5 rounded-full px-5 text-[12.5px] font-semibold text-text-tertiary hover:text-text-primary transition-colors"
            >
              Discard
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={!canSave}
              className={cn(
                "inline-flex h-10 items-center gap-2 rounded-full bg-growth px-5 text-[12.5px] font-semibold text-growth-foreground shadow-[0_1px_3px_-1px_rgba(0,0,0,0.25),inset_0_1px_0_rgba(255,255,255,0.08)] transition-colors",
                canSave ? "hover:bg-growth/90" : "opacity-50 cursor-not-allowed",
              )}
            >
              {updateTable.isPending ? <Loader2 size={13} className="animate-spin" /> : <Save size={13} strokeWidth={2.5} />}
              Save changes
            </button>
          </div>
        </div>
      )}

      {deleteOpen && (
        <DeleteConfirm
          name={table.name ?? "this table"}
          upcomingCount={upcoming.length}
          isDeleting={deleteTable.isPending}
          onCancel={() => setDeleteOpen(false)}
          onConfirm={handleDelete}
        />
      )}
    </div>
  );
}

// ─── Primitives ──────────────────────────────────────────────────────────

const inputCls =
  "h-10 w-full rounded-xl border border-border-subtle bg-card px-3.5 text-[13px] text-text-primary placeholder:text-text-disabled outline-none transition-colors focus:border-primary/30 focus:ring-1 focus:ring-text-primary/15";

function FormSection({
  number, title, subtitle, children,
}: { number: string; title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <section className="border-t border-border-subtle py-8 first-of-type:border-t-0 first-of-type:pt-0">
      <header className="flex items-baseline gap-4 mb-5">
        <span className="font-display text-[28px] font-black leading-none tracking-tight text-text-primary/12 tabular-nums">
          {number}
        </span>
        <div className="flex-1 min-w-0">
          <h2 className="font-display text-[18px] font-extrabold leading-tight tracking-tight text-text-primary">
            {title}
          </h2>
          {subtitle && <p className="text-[12px] text-text-tertiary mt-1 leading-relaxed">{subtitle}</p>}
        </div>
      </header>
      <div className="space-y-5">{children}</div>
    </section>
  );
}

function Field({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="block text-[11.5px] font-semibold text-text-tertiary uppercase tracking-wider mb-1.5">
        {label}
        {required && <span className="ml-1 text-critical">*</span>}
      </span>
      {children}
    </label>
  );
}

function CharCount({ value, max }: { value: number; max: number }) {
  return (
    <p className={cn("text-[10.5px] tabular-nums mt-1 text-right", value > max * 0.9 ? "text-critical" : "text-text-disabled")}>
      {value}/{max}
    </p>
  );
}

function MetaBlock({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="border-t border-border-subtle pt-5 first-of-type:border-t-0 first-of-type:pt-0">
      <h3 className="text-[10.5px] font-bold uppercase tracking-[0.22em] text-text-tertiary mb-3">{title}</h3>
      {children}
    </section>
  );
}

function AuditRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className="text-text-tertiary">{label}</dt>
      <dd className="text-text-primary tabular-nums">{value}</dd>
    </div>
  );
}

function EmptyInline({
  message, cta, onCta,
}: { message: string; cta?: string; onCta?: () => void }) {
  return (
    <div className="rounded-xl border border-dashed border-border-subtle bg-card/40 px-4 py-6 text-center">
      <p className="text-[12px] text-text-tertiary">
        {message}
        {cta && onCta && (
          <>
            {" "}
            <button
              type="button"
              onClick={onCta}
              className="underline underline-offset-2 hover:text-text-primary"
            >
              {cta}
            </button>
            .
          </>
        )}
      </p>
    </div>
  );
}

function DeleteConfirm({
  name, upcomingCount, isDeleting, onCancel, onConfirm,
}: {
  name: string; upcomingCount: number; isDeleting: boolean; onCancel: () => void; onConfirm: () => void;
}) {
  return (
    <>
      <div className="fixed inset-0 z-40 bg-black/40 backdrop-blur-[2px]" onClick={onCancel} />
      <div role="dialog" className="fixed left-1/2 top-1/2 z-50 -translate-x-1/2 -translate-y-1/2 w-[calc(100%-2rem)] max-w-md rounded-2xl border border-border-subtle bg-elevated p-6 shadow-2xl">
        <div className="flex items-center gap-3 mb-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-critical/10">
            <Trash2 size={14} className="text-critical" />
          </div>
          <h3 className="font-display text-[16px] font-extrabold text-text-primary tracking-tight">
            Delete this table?
          </h3>
        </div>
        <p className="text-[12.5px] text-text-secondary leading-relaxed">
          <strong className="text-text-primary">{name}</strong> will be removed from
          the floor plan.{" "}
          {upcomingCount > 0 ? (
            <>
              You have{" "}
              <strong className="text-text-primary tabular-nums">{upcomingCount}</strong>{" "}
              upcoming {upcomingCount === 1 ? "reservation" : "reservations"} on this
              table — they'll need to be reassigned manually.
            </>
          ) : (
            "No upcoming reservations are affected."
          )}
        </p>
        <div className="flex items-center justify-end gap-2 mt-5">
          <button
            type="button"
            onClick={onCancel}
            disabled={isDeleting}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border-subtle bg-card px-4 text-[12px] font-semibold text-text-secondary hover:bg-hover hover:text-text-primary transition-colors disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isDeleting}
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-critical px-4 text-[12px] font-semibold text-background hover:bg-critical/90 transition-colors disabled:opacity-50"
          >
            {isDeleting ? <Loader2 size={12} className="animate-spin" /> : <Trash2 size={12} strokeWidth={2.25} />}
            Delete
          </button>
        </div>
      </div>
    </>
  );
}

// ─── Date helpers ────────────────────────────────────────────────────────

function formatReservationTime(start?: string | null, end?: string | null): string {
  if (!start) return "—";
  const s = new Date(start);
  if (isNaN(s.getTime())) return "—";

  const today = new Date();
  const tomorrow = new Date();
  tomorrow.setDate(today.getDate() + 1);
  const sameDay = (a: Date, b: Date) =>
    a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

  let dayLabel: string;
  if (sameDay(s, today)) dayLabel = "Today";
  else if (sameDay(s, tomorrow)) dayLabel = "Tomorrow";
  else
    dayLabel = s.toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
    });

  const timeStr = s.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });

  if (end) {
    const e = new Date(end);
    if (!isNaN(e.getTime())) {
      const endStr = e.toLocaleTimeString("en-US", {
        hour: "numeric",
        minute: "2-digit",
      });
      return `${dayLabel} · ${timeStr} – ${endStr}`;
    }
  }
  return `${dayLabel} · ${timeStr}`;
}

function formatDateLong(iso?: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric" });
}
