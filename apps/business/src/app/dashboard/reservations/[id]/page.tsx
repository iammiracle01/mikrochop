// app/dashboard/reservations/[id]/page.tsx
"use client";

/**
 * Reservation detail — 2-column layout with status flow controls.
 *
 * Left   : guest + when + table + notes (inline editable)
 * Right  : status flow (Pending → Confirmed → Seated → Completed), cancel,
 *          quick stats, audit
 *
 * Status transitions are exposed as a vertical step-style picker so the host
 * can advance the booking with a single click.
 */

import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Save,
  Loader2,
  AlertTriangle,
  RefreshCw,
  User,
  Phone,
  Mail,
  Users,
  Calendar,
  Clock,
  Sofa,
  ChevronDown,
  Ban,
  CheckCircle2,
  CircleDashed,
  ArrowRight,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  useReservation,
  useUpdateReservation,
  useCancelReservation,
  useTables,
} from "@/lib/hooks/use-dashboard";
import { asArray } from "../../_components/resource-page";

type ReservationStatus =
  | "PENDING"
  | "CONFIRMED"
  | "SEATED"
  | "COMPLETED"
  | "CANCELLED"
  | "NO_SHOW";

const STATUS_META: Record<
  ReservationStatus,
  { label: string; description: string; dotCls: string }
> = {
  PENDING:   { label: "Pending",   description: "Not yet confirmed",          dotCls: "bg-text-secondary" },
  CONFIRMED: { label: "Confirmed", description: "Guest has confirmed",        dotCls: "bg-growth"         },
  SEATED:    { label: "Seated",    description: "Guest is dining",            dotCls: "bg-info"      },
  COMPLETED: { label: "Completed", description: "Service window finished",    dotCls: "bg-text-disabled"  },
  CANCELLED: { label: "Cancelled", description: "Cancelled by guest or host", dotCls: "bg-critical"       },
  NO_SHOW:   { label: "No show",   description: "Guest didn't turn up",       dotCls: "bg-critical"       },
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
  updatedAt?: string | null;
}

interface Table {
  id?: string;
  name?: string | null;
  section?: string | null;
  capacity?: number | null;
}

interface FormState {
  guestName: string;
  guestPhone: string;
  guestEmail: string;
  guestCount: string;
  date: string;
  startTime: string;
  durationMin: string;
  tableId: string;
  notes: string;
}

function isoToYMD(iso?: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "";
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
function isoToHHMM(iso?: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "";
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

function buildInitial(r: Reservation): FormState {
  const startMs = r.startsAt ? Date.parse(r.startsAt) : 0;
  const endMs   = r.endsAt   ? Date.parse(r.endsAt)   : 0;
  const dur = startMs && endMs ? Math.round((endMs - startMs) / 60_000) : 90;
  return {
    guestName:   r.guestName ?? "",
    guestPhone:  r.guestPhone ?? "",
    guestEmail:  r.guestEmail ?? "",
    guestCount:  r.guestCount != null ? String(r.guestCount) : "2",
    date:        isoToYMD(r.startsAt),
    startTime:   isoToHHMM(r.startsAt),
    durationMin: String(dur),
    tableId:     r.table?.id ?? r.tableId ?? "",
    notes:       r.notes ?? "",
  };
}

const DURATION_PRESETS = [
  { value: "60",  label: "1h"     },
  { value: "90",  label: "1h 30m" },
  { value: "120", label: "2h"     },
  { value: "150", label: "2h 30m" },
  { value: "180", label: "3h"     },
];

// Status flow stages (the "happy path")
const STATUS_FLOW: ReservationStatus[] = ["PENDING", "CONFIRMED", "SEATED", "COMPLETED"];

export default function ReservationDetailPage() {
  const router        = useRouter();
  const params        = useParams();
  const reservationId = String(params?.id ?? "");

  const { data: reservation, isLoading, error, refetch } = useReservation(reservationId) as {
    data:      Reservation | undefined;
    isLoading: boolean;
    error:     unknown;
    refetch:   () => void;
  };

  const tablesQ      = useTables();
  const updateRes    = useUpdateReservation();
  const cancelRes    = useCancelReservation();

  const tables = asArray<Table>(tablesQ.data);

  const [form, setForm] = useState<FormState | null>(null);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    if (reservation && !form) setForm(buildInitial(reservation));
  }, [reservation, form]);

  const initial = useMemo(
    () => (reservation ? buildInitial(reservation) : null),
    [reservation],
  );

  const set = useCallback(
    <K extends keyof FormState>(key: K, value: FormState[K]) =>
      setForm((prev) => (prev ? { ...prev, [key]: value } : prev)),
    [],
  );

  const isDirty = !!(form && initial) && (
    form.guestName   !== initial.guestName   ||
    form.guestPhone  !== initial.guestPhone  ||
    form.guestEmail  !== initial.guestEmail  ||
    form.guestCount  !== initial.guestCount  ||
    form.date        !== initial.date        ||
    form.startTime   !== initial.startTime   ||
    form.durationMin !== initial.durationMin ||
    form.tableId     !== initial.tableId     ||
    form.notes       !== initial.notes
  );

  const startsAtISO = useMemo(() => {
    if (!form?.date || !form.startTime) return null;
    const d = new Date(`${form.date}T${form.startTime}:00`);
    return isNaN(d.getTime()) ? null : d.toISOString();
  }, [form?.date, form?.startTime]);

  const endsAtISO = useMemo(() => {
    if (!startsAtISO) return null;
    const d = new Date(startsAtISO);
    d.setMinutes(d.getMinutes() + parseInt(form?.durationMin || "0", 10));
    return d.toISOString();
  }, [startsAtISO, form?.durationMin]);

  const canSave =
    !!form &&
    form.guestName.trim().length > 0 &&
    parseInt(form.guestCount || "0", 10) > 0 &&
    !!startsAtISO &&
    !!endsAtISO &&
    isDirty &&
    !updateRes.isPending;

  const handleSave = () => {
    if (!form || !canSave || !startsAtISO || !endsAtISO) return;
    setSubmitError(null);
    updateRes.mutate(
      {
        reservationId,
        data: {
          guestName:  form.guestName.trim(),
          guestCount: parseInt(form.guestCount, 10),
          startsAt:   startsAtISO,
          endsAt:     endsAtISO,
          guestPhone: form.guestPhone.trim() || null,
          guestEmail: form.guestEmail.trim() || null,
          tableId:    form.tableId || null,
          notes:      form.notes.trim() || null,
        } as any,
      } as any,
      {
        onError: (e: any) => setSubmitError(e?.message ?? "Could not save changes"),
      },
    );
  };

  const handleStatusChange = (status: ReservationStatus) => {
    if (!reservation || reservation.status === status) return;
    updateRes.mutate(
      {
        reservationId,
        data: { status } as any,
      } as any,
    );
  };

  const handleCancel = () => {
    cancelRes.mutate(
      {
        reservationId,
        reason: cancelReason.trim() || undefined,
      } as any,
      {
        onSuccess: () => {
          setCancelOpen(false);
          setCancelReason("");
        },
      },
    );
  };

  if (isLoading || !form) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 animate-pulse space-y-6">
        <div className="h-3 w-32 rounded bg-sunken" />
        <div className="h-9 w-72 rounded bg-sunken" />
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-8">
          <div className="space-y-3">
            <div className="h-44 rounded-xl bg-sunken" />
            <div className="h-44 rounded-xl bg-sunken" />
          </div>
          <div className="h-44 rounded-xl bg-sunken" />
        </div>
      </div>
    );
  }

  if (error || !reservation) {
    return (
      <div className="max-w-md mx-auto px-4 pt-28 text-center">
        <div className="flex h-12 w-12 mx-auto items-center justify-center rounded-full border border-border-subtle bg-card mb-5">
          <AlertTriangle size={18} className="text-text-tertiary" />
        </div>
        <p className="font-display text-[20px] font-extrabold text-text-primary tracking-tight">
          Reservation not found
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
            onClick={() => router.push("/dashboard/reservations")}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border-subtle bg-card px-4 text-[12px] font-semibold text-text-secondary hover:bg-hover hover:text-text-primary transition-colors"
          >
            <ArrowLeft size={12} /> Go back
          </button>
        </div>
      </div>
    );
  }

  const status = (reservation.status ?? "PENDING") as ReservationStatus;
  const meta   = STATUS_META[status];
  const isTerminal = status === "CANCELLED" || status === "NO_SHOW";

  const startsAt = reservation.startsAt ? new Date(reservation.startsAt) : null;
  const endsAt   = reservation.endsAt   ? new Date(reservation.endsAt)   : null;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 pb-32">
      <div className="flex items-center justify-between mb-7 flex-wrap gap-3">
        <button
          type="button"
          onClick={() => router.push("/dashboard/reservations")}
          className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-text-tertiary hover:text-text-primary transition-colors"
        >
          <ArrowLeft size={13} strokeWidth={2.25} />
          All reservations
        </button>

        {!isTerminal && (
          <button
            type="button"
            onClick={() => setCancelOpen(true)}
            className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-text-disabled hover:text-critical transition-colors"
          >
            <Ban size={12} strokeWidth={2.25} />
            Cancel reservation
          </button>
        )}
      </div>

      <header className="mb-8 max-w-3xl">
        <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-text-tertiary mb-1.5">
          Service · Reservation
        </p>
        <div className="flex items-baseline gap-3 flex-wrap">
          <h1 className="font-display text-[28px] sm:text-[34px] font-extrabold leading-[1.05] tracking-tight text-text-primary">
            {reservation.guestName ?? "Unnamed guest"}
          </h1>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-card border border-border-subtle px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-text-secondary">
            <span className={cn("h-1.5 w-1.5 rounded-full", meta.dotCls)} />
            {meta.label}
          </span>
        </div>
        {startsAt && (
          <p className="mt-3 text-[14px] text-text-secondary leading-relaxed">
            {startsAt.toLocaleDateString("en-US", {
              weekday: "long",
              month: "long",
              day: "numeric",
            })}{" "}
            ·{" "}
            <strong className="text-text-primary">
              {startsAt.toLocaleTimeString("en-US", {
                hour: "numeric",
                minute: "2-digit",
              })}
            </strong>
            {endsAt && (
              <>
                {" → "}
                {endsAt.toLocaleTimeString("en-US", {
                  hour: "numeric",
                  minute: "2-digit",
                })}
              </>
            )}
            {" · "}
            <strong className="text-text-primary tabular-nums">
              {reservation.guestCount ?? 0}
            </strong>{" "}
            {reservation.guestCount === 1 ? "guest" : "guests"}
            {reservation.table?.name && (
              <>
                {" · "}
                <strong className="text-text-primary">{reservation.table.name}</strong>
                {reservation.table.section && (
                  <span className="text-text-tertiary"> · {reservation.table.section}</span>
                )}
              </>
            )}
          </p>
        )}
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-8 lg:gap-10 items-start">
        <div className="min-w-0">

          <FormSection number="01" title="Guest">
            <Field label="Name">
              <InputWithIcon icon={User}>
                <input
                  type="text"
                  value={form.guestName}
                  onChange={(e) => set("guestName", e.target.value)}
                  maxLength={100}
                  className={cn(inputCls, "pl-9")}
                />
              </InputWithIcon>
            </Field>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Phone">
                <InputWithIcon icon={Phone}>
                  <input
                    type="tel"
                    value={form.guestPhone}
                    onChange={(e) => set("guestPhone", e.target.value)}
                    className={cn(inputCls, "pl-9")}
                  />
                </InputWithIcon>
              </Field>
              <Field label="Email">
                <InputWithIcon icon={Mail}>
                  <input
                    type="email"
                    value={form.guestEmail}
                    onChange={(e) => set("guestEmail", e.target.value)}
                    className={cn(inputCls, "pl-9")}
                  />
                </InputWithIcon>
              </Field>
            </div>

            <Field label="Party size">
              <div className="relative w-32">
                <input
                  type="number"
                  value={form.guestCount}
                  onChange={(e) => set("guestCount", e.target.value)}
                  min={1}
                  max={50}
                  className={cn(inputCls, "pr-14 tabular-nums text-center font-semibold")}
                />
                <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[11px] text-text-disabled pointer-events-none">
                  guests
                </span>
              </div>
            </Field>
          </FormSection>

          <FormSection number="02" title="When">
            <div className="grid grid-cols-1 sm:grid-cols-[1fr_140px_1fr] gap-4">
              <Field label="Date">
                <InputWithIcon icon={Calendar}>
                  <input
                    type="date"
                    value={form.date}
                    onChange={(e) => set("date", e.target.value)}
                    className={cn(inputCls, "pl-9 tabular-nums")}
                  />
                </InputWithIcon>
              </Field>
              <Field label="Start">
                <InputWithIcon icon={Clock}>
                  <input
                    type="time"
                    value={form.startTime}
                    onChange={(e) => set("startTime", e.target.value)}
                    className={cn(inputCls, "pl-9 tabular-nums")}
                  />
                </InputWithIcon>
              </Field>
              <Field label="Duration">
                <Select
                  value={form.durationMin}
                  onChange={(v) => set("durationMin", v)}
                  options={DURATION_PRESETS}
                />
              </Field>
            </div>
          </FormSection>

          <FormSection number="03" title="Table">
            {tables.length === 0 ? (
              <EmptyInline
                message="No tables defined."
                cta="Set up tables"
                onCta={() => router.push("/dashboard/tables")}
              />
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
                <button
                  type="button"
                  onClick={() => set("tableId", "")}
                  className={cn(
                    "rounded-xl border bg-card px-3 py-2.5 text-left transition-colors",
                    form.tableId === ""
                      ? "border-text-primary/40 ring-1 ring-text-primary/20"
                      : "border-dashed border-border-subtle hover:bg-hover",
                  )}
                >
                  <p className="text-[13px] font-semibold text-text-primary">Unassigned</p>
                  <p className="text-[10.5px] text-text-tertiary mt-0.5">
                    No specific table
                  </p>
                </button>
                {tables.map((t) => {
                  const isSelected = form.tableId === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => set("tableId", t.id ?? "")}
                      className={cn(
                        "rounded-xl border bg-card px-3 py-2.5 text-left transition-colors",
                        isSelected
                          ? "border-text-primary/40 ring-1 ring-text-primary/20"
                          : "border-border-subtle hover:border-text-primary/15 hover:bg-hover",
                      )}
                    >
                      <p className="text-[13px] font-semibold text-text-primary truncate">
                        {t.name}
                      </p>
                      <div className="flex items-center gap-2 mt-0.5 text-[10.5px] text-text-tertiary">
                        <Users size={9} className="text-text-disabled" />
                        <span className="tabular-nums">{t.capacity ?? 0}</span>
                        {t.section && (
                          <span className="text-text-disabled truncate">· {t.section}</span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </FormSection>

          <FormSection number="04" title="Notes" optional>
            <textarea
              value={form.notes}
              onChange={(e) => set("notes", e.target.value)}
              placeholder="Anniversary, allergies, special requests…"
              rows={3}
              className={cn(inputCls, "resize-none leading-relaxed h-auto py-2.5")}
            />
          </FormSection>

          <FormSection number="—" title="Audit">
            <dl className="text-[12px] space-y-2.5 max-w-md">
              <AuditRow label="Booked" value={formatDateLong(reservation.createdAt)} />
              <AuditRow label="Last edit" value={formatDateLong(reservation.updatedAt)} />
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
            {isTerminal ? (
              <div className="rounded-xl border border-critical/15 bg-critical/5 px-3 py-3">
                <div className="flex items-center gap-2">
                  <span className={cn("h-1.5 w-1.5 rounded-full", meta.dotCls)} />
                  <span className="text-[12.5px] font-semibold text-critical">
                    {meta.label}
                  </span>
                </div>
                <p className="text-[10.5px] text-critical/80 mt-1">
                  {meta.description}
                </p>
              </div>
            ) : (
              <div className="space-y-1">
                {STATUS_FLOW.map((s, i) => {
                  const m = STATUS_META[s];
                  const isCurrent = status === s;
                  const isPast =
                    STATUS_FLOW.indexOf(status) > STATUS_FLOW.indexOf(s);
                  const isFuture =
                    STATUS_FLOW.indexOf(status) < STATUS_FLOW.indexOf(s);
                  return (
                    <button
                      key={s}
                      type="button"
                      onClick={() => handleStatusChange(s)}
                      disabled={updateRes.isPending || isCurrent}
                      className={cn(
                        "group flex w-full items-start gap-3 rounded-lg px-2.5 py-2 text-left transition-colors",
                        isCurrent
                          ? "bg-sunken cursor-default"
                          : "hover:bg-hover",
                        isPast && "opacity-60",
                      )}
                    >
                      <span className="flex h-5 w-5 items-center justify-center shrink-0 mt-0.5">
                        {isCurrent ? (
                          <span className={cn("h-3 w-3 rounded-full ring-2 ring-background", meta.dotCls)} />
                        ) : isPast ? (
                          <CheckCircle2 size={13} className="text-growth" strokeWidth={2.25} />
                        ) : (
                          <CircleDashed size={13} className="text-text-disabled" />
                        )}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p
                          className={cn(
                            "text-[12.5px] font-semibold",
                            isCurrent ? "text-text-primary" : "text-text-secondary",
                          )}
                        >
                          {m.label}
                          {isCurrent && (
                            <span className="ml-2 text-[10px] font-bold uppercase tracking-wider text-text-disabled">
                              Now
                            </span>
                          )}
                        </p>
                        <p className="text-[10.5px] text-text-tertiary mt-0.5 leading-snug">
                          {m.description}
                        </p>
                      </div>
                      {isFuture && (
                        <ArrowRight
                          size={11}
                          className="text-text-disabled opacity-0 group-hover:opacity-100 transition-opacity mt-1.5 shrink-0"
                        />
                      )}
                    </button>
                  );
                })}

                {/* No-show as a separate terminal option */}
                <div className="pt-2 mt-2 border-t border-border-subtle">
                  <button
                    type="button"
                    onClick={() => handleStatusChange("NO_SHOW")}
                    disabled={updateRes.isPending}
                    className="flex w-full items-start gap-3 rounded-lg px-2.5 py-2 text-left hover:bg-critical/5 transition-colors"
                  >
                    <span className="flex h-5 w-5 items-center justify-center shrink-0 mt-0.5">
                      <Ban size={13} className="text-critical" strokeWidth={2.25} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[12.5px] font-semibold text-critical">
                        Mark no-show
                      </p>
                      <p className="text-[10.5px] text-text-tertiary mt-0.5">
                        Guest didn't turn up
                      </p>
                    </div>
                  </button>
                </div>
              </div>
            )}
          </MetaBlock>

          <MetaBlock title="Quick stats">
            <dl className="space-y-2 text-[12px]">
              <SpecRow icon={Users}    label="Party"     value={`${reservation.guestCount ?? 0}`} />
              <SpecRow icon={Calendar} label="Date"      value={startsAt ? startsAt.toLocaleDateString("en-US", { month: "short", day: "numeric" }) : "—"} />
              <SpecRow icon={Clock}    label="Time"      value={startsAt ? startsAt.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }) : "—"} />
              <SpecRow icon={Sofa}     label="Table"     value={reservation.table?.name ?? "—"} />
            </dl>
          </MetaBlock>
        </aside>
      </div>

      {/* Save bar */}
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
              {updateRes.isPending ? <Loader2 size={13} className="animate-spin" /> : <Save size={13} strokeWidth={2.5} />}
              Save changes
            </button>
          </div>
        </div>
      )}

      {cancelOpen && (
        <CancelDialog
          guestName={reservation.guestName ?? "this booking"}
          reason={cancelReason}
          onReasonChange={setCancelReason}
          isSaving={cancelRes.isPending}
          onCancel={() => setCancelOpen(false)}
          onConfirm={handleCancel}
        />
      )}
    </div>
  );
}

// ─── Primitives ──────────────────────────────────────────────────────────

const inputCls =
  "h-10 w-full rounded-xl border border-border-subtle bg-card px-3.5 text-[13px] text-text-primary placeholder:text-text-disabled outline-none transition-colors focus:border-text-primary/30 focus:ring-1 focus:ring-text-primary/15";

function FormSection({
  number, title, subtitle, optional, children,
}: { number: string; title: string; subtitle?: string; optional?: boolean; children: React.ReactNode }) {
  return (
    <section className="border-t border-border-subtle py-8 first-of-type:border-t-0 first-of-type:pt-0">
      <header className="flex items-baseline gap-4 mb-5">
        <span className="font-display text-[28px] font-black leading-none tracking-tight text-text-primary/12 tabular-nums">
          {number}
        </span>
        <div className="flex-1 min-w-0">
          <div className="flex items-baseline gap-2">
            <h2 className="font-display text-[18px] font-extrabold leading-tight tracking-tight text-text-primary">{title}</h2>
            {optional && (
              <span className="text-[10.5px] font-bold uppercase tracking-[0.18em] text-text-disabled">Optional</span>
            )}
          </div>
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

function InputWithIcon({ icon: Icon, children }: { icon: any; children: React.ReactNode }) {
  return (
    <div className="relative">
      <Icon
        size={12}
        strokeWidth={2}
        className="absolute left-3 top-1/2 -translate-y-1/2 text-text-disabled pointer-events-none"
      />
      {children}
    </div>
  );
}

function Select({
  value, onChange, options,
}: { value: string; onChange: (v: string) => void; options: { value: string; label: string }[] }) {
  return (
    <div className="relative">
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={cn(inputCls, "pr-9 appearance-none cursor-pointer")}
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>{opt.label}</option>
        ))}
      </select>
      <ChevronDown size={13} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-text-tertiary pointer-events-none" />
    </div>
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

function SpecRow({
  icon: Icon, label, value,
}: {
  icon: React.ComponentType<{ size?: number; strokeWidth?: number; className?: string }>;
  label: string; value: string;
}) {
  return (
    <div className="flex items-center gap-2">
      <Icon size={11} strokeWidth={2} className="text-text-disabled shrink-0" />
      <span className="text-text-tertiary">{label}</span>
      <span className="ml-auto text-text-primary tabular-nums truncate">{value}</span>
    </div>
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

function CancelDialog({
  guestName,
  reason,
  onReasonChange,
  isSaving,
  onCancel,
  onConfirm,
}: {
  guestName:      string;
  reason:         string;
  onReasonChange: (v: string) => void;
  isSaving:       boolean;
  onCancel:       () => void;
  onConfirm:      () => void;
}) {
  return (
    <>
      <div className="fixed inset-0 z-40 bg-black/40 backdrop-blur-[2px]" onClick={onCancel} />
      <div role="dialog" className="fixed left-1/2 top-1/2 z-50 -translate-x-1/2 -translate-y-1/2 w-[calc(100%-2rem)] max-w-md rounded-2xl border border-border-subtle bg-elevated p-6 shadow-2xl">
        <div className="flex items-center gap-3 mb-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-critical/10">
            <Ban size={14} className="text-critical" />
          </div>
          <h3 className="font-display text-[16px] font-extrabold text-text-primary tracking-tight">
            Cancel this reservation?
          </h3>
        </div>
        <p className="text-[12.5px] text-text-secondary leading-relaxed mb-3">
          <strong className="text-text-primary">{guestName}</strong>'s booking will
          be marked as cancelled. The table will be released.
        </p>
        <label className="block mb-1">
          <span className="block text-[11.5px] font-semibold text-text-tertiary uppercase tracking-wider mb-1.5">
            Reason <span className="text-text-disabled normal-case font-normal">(optional)</span>
          </span>
          <input
            type="text"
            value={reason}
            onChange={(e) => onReasonChange(e.target.value)}
            placeholder="e.g. Guest called to cancel"
            className="h-10 w-full rounded-xl border border-border-subtle bg-card px-3.5 text-[13px] text-text-primary placeholder:text-text-disabled outline-none transition-colors focus:border-text-primary/30 focus:ring-1 focus:ring-text-primary/15"
          />
        </label>
        <div className="flex items-center justify-end gap-2 mt-5">
          <button
            type="button"
            onClick={onCancel}
            disabled={isSaving}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border-subtle bg-card px-4 text-[12px] font-semibold text-text-secondary hover:bg-hover hover:text-text-primary transition-colors disabled:opacity-50"
          >
            Keep booking
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isSaving}
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-critical px-4 text-[12px] font-semibold text-background hover:bg-critical/90 transition-colors disabled:opacity-50"
          >
            {isSaving ? <Loader2 size={12} className="animate-spin" /> : <Ban size={12} strokeWidth={2.25} />}
            Cancel booking
          </button>
        </div>
      </div>
    </>
  );
}

function formatDateLong(iso?: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric" });
}
