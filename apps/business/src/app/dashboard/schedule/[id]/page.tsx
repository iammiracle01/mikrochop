// app/dashboard/schedule/[id]/page.tsx
"use client";

/**
 * Shift detail — 2-column inline-editable.
 *
 * Left: scheduled times + notes (editable). Clock-in / clock-out actions
 * sit at the very top of the page as the primary affordance.
 * Right: teammate, computed durations, audit, danger zone.
 */

import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Save,
  Loader2,
  AlertTriangle,
  RefreshCw,
  Trash2,
  PlayCircle,
  StopCircle,
  Calendar,
  Clock,
  Users,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  useShift,
  useUpdateShift,
  useDeleteShift,
  useClockIn,
  useClockOut,
} from "@/lib/hooks/use-dashboard";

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
      email?: string;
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
  updatedAt?: string | null;
}

type ShiftState = "scheduled" | "late" | "active" | "completed" | "missed";

const STATE_META: Record<
  ShiftState,
  { label: string; description: string; dotCls: string; chipCls: string }
> = {
  scheduled: { label: "Scheduled", description: "Hasn't started yet",       dotCls: "bg-text-secondary", chipCls: "bg-card text-text-secondary border-border-subtle" },
  late:      { label: "Late",      description: "Past start, no clock-in",  dotCls: "bg-critical",       chipCls: "bg-critical/10 text-critical border-critical/15" },
  active:    { label: "On shift",  description: "Currently working",        dotCls: "bg-growth",         chipCls: "bg-growth/10 text-growth border-growth/15" },
  completed: { label: "Completed", description: "Clocked out",              dotCls: "bg-text-disabled",  chipCls: "bg-sunken text-text-tertiary border-border-subtle" },
  missed:    { label: "Missed",    description: "Past end, never clocked in", dotCls: "bg-critical",     chipCls: "bg-critical/10 text-critical border-critical/15" },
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

interface FormState {
  date: string;
  startTime: string;
  endTime: string;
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

function buildInitial(s: Shift): FormState {
  return {
    date:      isoToYMD(s.scheduledStart),
    startTime: isoToHHMM(s.scheduledStart),
    endTime:   isoToHHMM(s.scheduledEnd),
    notes:     s.notes ?? "",
  };
}

export default function ShiftDetailPage() {
  const router  = useRouter();
  const params  = useParams();
  const shiftId = String(params?.id ?? "");

  const { data: shift, isLoading, error, refetch } = useShift(shiftId) as {
    data:      Shift | undefined;
    isLoading: boolean;
    error:     unknown;
    refetch:   () => void;
  };

  const updateShift = useUpdateShift();
  const deleteShift = useDeleteShift();
  const clockIn     = useClockIn();
  const clockOut    = useClockOut();

  const [form, setForm] = useState<FormState | null>(null);
  const [breakInput, setBreakInput] = useState("0");
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [clockOutOpen, setClockOutOpen] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    if (shift && !form) setForm(buildInitial(shift));
  }, [shift, form]);

  const initial = useMemo(
    () => (shift ? buildInitial(shift) : null),
    [shift],
  );

  const set = useCallback(
    <K extends keyof FormState>(key: K, value: FormState[K]) =>
      setForm((prev) => (prev ? { ...prev, [key]: value } : prev)),
    [],
  );

  const startsAtISO = useMemo(() => {
    if (!form?.date || !form.startTime) return null;
    const d = new Date(`${form.date}T${form.startTime}:00`);
    return isNaN(d.getTime()) ? null : d.toISOString();
  }, [form?.date, form?.startTime]);

  const endsAtISO = useMemo(() => {
    if (!form?.date || !form.endTime) return null;
    const d = new Date(`${form.date}T${form.endTime}:00`);
    if (isNaN(d.getTime())) return null;
    // If end is before start, assume next day
    if (startsAtISO && d.getTime() < Date.parse(startsAtISO)) {
      d.setDate(d.getDate() + 1);
    }
    return d.toISOString();
  }, [form?.date, form?.endTime, startsAtISO]);

  const isDirty = !!(form && initial) && (
    form.date      !== initial.date      ||
    form.startTime !== initial.startTime ||
    form.endTime   !== initial.endTime   ||
    form.notes     !== initial.notes
  );

  const canSave =
    !!form &&
    !!startsAtISO &&
    !!endsAtISO &&
    isDirty &&
    !updateShift.isPending;

  const handleSave = () => {
    if (!form || !canSave || !startsAtISO || !endsAtISO) return;
    setSubmitError(null);
    updateShift.mutate(
      {
        shiftId,
        data: {
          scheduledStart: startsAtISO,
          scheduledEnd:   endsAtISO,
          ...(form.notes.trim() ? { notes: form.notes.trim() } : { notes: "" }),
        } as any,
      } as any,
      {
        onError: (e: any) => setSubmitError(e?.message ?? "Could not save changes"),
      },
    );
  };

  const handleClockIn = () => clockIn.mutate(shiftId);
  const handleClockOutConfirm = () => {
    clockOut.mutate(
      { shiftId, breakMinutes: parseInt(breakInput || "0", 10) },
      { onSuccess: () => setClockOutOpen(false) },
    );
  };
  const handleDelete = () =>
    deleteShift.mutate({ shiftId } as any, {
      onSuccess: () => router.push("/dashboard/schedule"),
    });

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

  if (error || !shift) {
    return (
      <div className="max-w-md mx-auto px-4 pt-28 text-center">
        <div className="flex h-12 w-12 mx-auto items-center justify-center rounded-full border border-border-subtle bg-card mb-5">
          <AlertTriangle size={18} className="text-text-tertiary" />
        </div>
        <p className="font-display text-[20px] font-extrabold text-text-primary tracking-tight">
          Shift not found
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
            onClick={() => router.push("/dashboard/schedule")}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border-subtle bg-card px-4 text-[12px] font-semibold text-text-secondary hover:bg-hover hover:text-text-primary transition-colors"
          >
            <ArrowLeft size={12} /> Go back
          </button>
        </div>
      </div>
    );
  }

  const state = stateOf(shift);
  const meta = STATE_META[state];
  const u = shift.member?.user ?? {};
  const memberName = `${u.firstName ?? ""} ${u.lastName ?? ""}`.trim() || "Pending teammate";
  const initials =
    memberName
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0])
      .join("")
      .toUpperCase() || "?";

  // Computed durations
  const scheduledMs =
    shift.scheduledStart && shift.scheduledEnd
      ? Date.parse(shift.scheduledEnd) - Date.parse(shift.scheduledStart)
      : 0;
  const workedMs =
    shift.clockInAt && shift.clockOutAt
      ? Date.parse(shift.clockOutAt) - Date.parse(shift.clockInAt)
      : shift.clockInAt
        ? Date.now() - Date.parse(shift.clockInAt)
        : 0;
  const breakMs = (Number(shift.breakMinutes ?? 0)) * 60_000;

  const fmtHours = (ms: number) => {
    if (!ms) return "—";
    const totalMin = Math.max(0, Math.floor(ms / 60_000));
    const h = Math.floor(totalMin / 60);
    const m = totalMin % 60;
    return h > 0 ? `${h}h ${m}m` : `${m}m`;
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 pb-32">
      <div className="flex items-center justify-between mb-7 flex-wrap gap-3">
        <button
          type="button"
          onClick={() => router.push("/dashboard/schedule")}
          className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-text-tertiary hover:text-text-primary transition-colors"
        >
          <ArrowLeft size={13} strokeWidth={2.25} />
          All shifts
        </button>

        {state !== "completed" && (
          <button
            type="button"
            onClick={() => setDeleteOpen(true)}
            className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-text-disabled hover:text-critical transition-colors"
          >
            <Trash2 size={12} strokeWidth={2.25} />
            Delete shift
          </button>
        )}
      </div>

      <header className="mb-8 max-w-3xl">
        <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-text-tertiary mb-1.5">
          People · Shift
        </p>
        <div className="flex items-center gap-4 flex-wrap">
          <button
            type="button"
            onClick={() =>
              shift.member?.id && router.push(`/dashboard/team/${shift.member.id}`)
            }
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full overflow-hidden bg-sunken border border-border-subtle hover:border-text-primary/15 transition-colors"
          >
            {u.avatar ? (
              <img src={u.avatar} alt="" className="h-full w-full object-cover" />
            ) : (
              <span className="text-[13px] font-bold text-text-secondary">{initials}</span>
            )}
          </button>
          <div>
            <h1 className="font-display text-[28px] sm:text-[32px] font-extrabold leading-[1.05] tracking-tight text-text-primary">
              {memberName}
            </h1>
            <p className="text-[13px] text-text-tertiary mt-1">
              {shift.member?.position ?? shift.member?.role ?? "—"}
              {shift.scheduledStart && (
                <span className="text-text-disabled">
                  {" · "}
                  {new Date(shift.scheduledStart).toLocaleDateString("en-US", {
                    weekday: "short",
                    month: "short",
                    day: "numeric",
                  })}
                </span>
              )}
            </p>
          </div>
        </div>
      </header>

      {/* Status hero + primary action */}
      <section className="rounded-2xl border border-border-subtle bg-card p-5 mb-8 flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-4 min-w-0">
          <span
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[10.5px] font-bold uppercase tracking-wider",
              meta.chipCls,
            )}
          >
            <span className={cn("h-1.5 w-1.5 rounded-full", meta.dotCls)} />
            {meta.label}
          </span>
          <div className="min-w-0">
            <p className="text-[12.5px] font-semibold text-text-primary">
              {meta.description}
            </p>
            {state === "active" && shift.clockInAt && (
              <p className="text-[10.5px] text-text-tertiary mt-0.5 tabular-nums">
                Clocked in at{" "}
                {new Date(shift.clockInAt).toLocaleTimeString("en-US", {
                  hour: "numeric",
                  minute: "2-digit",
                })}{" "}
                · {fmtHours(workedMs)} so far
              </p>
            )}
            {state === "completed" && (
              <p className="text-[10.5px] text-text-tertiary mt-0.5 tabular-nums">
                Worked {fmtHours(workedMs)}
                {shift.breakMinutes
                  ? ` · ${shift.breakMinutes}m break`
                  : ""}
              </p>
            )}
          </div>
        </div>

        <div className="shrink-0">
          {(state === "scheduled" || state === "late") && (
            <button
              type="button"
              onClick={handleClockIn}
              disabled={clockIn.isPending}
              className="inline-flex h-10 items-center gap-2 rounded-full bg-primary px-5 text-[12.5px] font-semibold text-background hover:bg-primary/90 transition-colors disabled:opacity-50"
            >
              {clockIn.isPending ? (
                <Loader2 size={13} className="animate-spin" />
              ) : (
                <PlayCircle size={13} strokeWidth={2.25} />
              )}
              Clock in
            </button>
          )}
          {state === "active" && (
            <button
              type="button"
              onClick={() => setClockOutOpen(true)}
              className="inline-flex h-10 items-center gap-2 rounded-full border border-border-subtle bg-card px-5 text-[12.5px] font-semibold text-text-primary hover:bg-hover transition-colors"
            >
              <StopCircle size={13} strokeWidth={2.25} />
              Clock out
            </button>
          )}
          {state === "missed" && (
            <p className="text-[11px] text-text-disabled italic">
              Past end window — clock-in disabled.
            </p>
          )}
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-8 lg:gap-10 items-start">
        <div className="min-w-0">

          <FormSection number="01" title="Scheduled window">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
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
              <Field label="End">
                <InputWithIcon icon={Clock}>
                  <input
                    type="time"
                    value={form.endTime}
                    onChange={(e) => set("endTime", e.target.value)}
                    className={cn(inputCls, "pl-9 tabular-nums")}
                  />
                </InputWithIcon>
              </Field>
            </div>
            {scheduledMs > 0 && (
              <p className="text-[11px] text-text-disabled mt-2">
                Scheduled for{" "}
                <span className="font-semibold tabular-nums text-text-secondary">
                  {fmtHours(scheduledMs)}
                </span>
                .
              </p>
            )}
          </FormSection>

          <FormSection number="02" title="Notes" optional>
            <textarea
              value={form.notes}
              onChange={(e) => set("notes", e.target.value)}
              placeholder="Cover instructions, prep duties, who they're shadowing…"
              rows={3}
              className={cn(inputCls, "resize-none leading-relaxed h-auto py-2.5")}
            />
          </FormSection>

          <FormSection number="—" title="Audit">
            <dl className="text-[12px] space-y-2.5 max-w-md">
              <AuditRow label="Created" value={formatDateLong(shift.createdAt)} />
              <AuditRow label="Last edit" value={formatDateLong(shift.updatedAt)} />
              {shift.clockInAt && (
                <AuditRow label="Clocked in" value={formatDateLong(shift.clockInAt)} />
              )}
              {shift.clockOutAt && (
                <AuditRow label="Clocked out" value={formatDateLong(shift.clockOutAt)} />
              )}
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
          <MetaBlock title="Teammate">
            <button
              type="button"
              onClick={() =>
                shift.member?.id && router.push(`/dashboard/team/${shift.member.id}`)
              }
              className="flex w-full items-center gap-3 rounded-xl border border-border-subtle bg-card px-3 py-2.5 hover:bg-hover transition-colors group"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full overflow-hidden bg-sunken border border-border-subtle">
                {u.avatar ? (
                  <img src={u.avatar} alt="" className="h-full w-full object-cover" />
                ) : (
                  <span className="text-[11px] font-bold text-text-secondary">{initials}</span>
                )}
              </div>
              <div className="min-w-0 flex-1 text-left">
                <p className="text-[12.5px] font-semibold text-text-primary truncate">
                  {memberName}
                </p>
                <p className="text-[10.5px] text-text-tertiary truncate">
                  {shift.member?.position ?? shift.member?.role ?? "—"}
                </p>
              </div>
              <Users size={11} className="text-text-disabled shrink-0" />
            </button>
          </MetaBlock>

          <MetaBlock title="Time">
            <dl className="space-y-2 text-[12px]">
              <SpecLine label="Scheduled" value={fmtHours(scheduledMs)} />
              {(shift.clockInAt || shift.clockOutAt) && (
                <SpecLine
                  label={state === "active" ? "On clock" : "Worked"}
                  value={fmtHours(workedMs)}
                />
              )}
              {breakMs > 0 && (
                <SpecLine label="Break" value={fmtHours(breakMs)} />
              )}
              {state === "completed" && workedMs > 0 && (
                <SpecLine
                  label="Net"
                  value={fmtHours(Math.max(0, workedMs - breakMs))}
                />
              )}
            </dl>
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
              {updateShift.isPending ? <Loader2 size={13} className="animate-spin" /> : <Save size={13} strokeWidth={2.5} />}
              Save changes
            </button>
          </div>
        </div>
      )}

      {clockOutOpen && (
        <ClockOutDialog
          memberName={memberName}
          breakInput={breakInput}
          onBreakChange={setBreakInput}
          isSaving={clockOut.isPending}
          onCancel={() => setClockOutOpen(false)}
          onConfirm={handleClockOutConfirm}
        />
      )}

      {deleteOpen && (
        <DeleteConfirm
          memberName={memberName}
          isDeleting={deleteShift.isPending}
          onCancel={() => setDeleteOpen(false)}
          onConfirm={handleDelete}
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

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="block text-[11.5px] font-semibold text-text-tertiary uppercase tracking-wider mb-1.5">
        {label}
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

function MetaBlock({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="border-t border-border-subtle pt-5 first-of-type:border-t-0 first-of-type:pt-0">
      <h3 className="text-[10.5px] font-bold uppercase tracking-[0.22em] text-text-tertiary mb-3">{title}</h3>
      {children}
    </section>
  );
}

function SpecLine({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-text-tertiary">{label}</span>
      <span className="text-text-primary tabular-nums">{value}</span>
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

function ClockOutDialog({
  memberName,
  breakInput,
  onBreakChange,
  isSaving,
  onCancel,
  onConfirm,
}: {
  memberName:    string;
  breakInput:    string;
  onBreakChange: (v: string) => void;
  isSaving:      boolean;
  onCancel:      () => void;
  onConfirm:     () => void;
}) {
  return (
    <>
      <div className="fixed inset-0 z-40 bg-black/40 backdrop-blur-[2px]" onClick={onCancel} />
      <div role="dialog" className="fixed left-1/2 top-1/2 z-50 -translate-x-1/2 -translate-y-1/2 w-[calc(100%-2rem)] max-w-md rounded-2xl border border-border-subtle bg-elevated p-6 shadow-2xl">
        <div className="flex items-center gap-3 mb-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-card border border-border-subtle">
            <StopCircle size={14} className="text-text-secondary" />
          </div>
          <h3 className="font-display text-[16px] font-extrabold text-text-primary tracking-tight">
            Clock {memberName} out?
          </h3>
        </div>
        <p className="text-[12.5px] text-text-secondary leading-relaxed mb-4">
          We'll record the clock-out time as now. Add any break minutes taken
          during the shift so payable hours are correct.
        </p>
        <label className="block mb-1">
          <span className="block text-[11.5px] font-semibold text-text-tertiary uppercase tracking-wider mb-1.5">
            Break minutes
          </span>
          <div className="relative">
            <input
              type="number"
              value={breakInput}
              onChange={(e) => onBreakChange(e.target.value)}
              min={0}
              className="h-10 w-full rounded-xl border border-border-subtle bg-card pl-3.5 pr-14 text-[13px] text-text-primary tabular-nums outline-none transition-colors focus:border-text-primary/30 focus:ring-1 focus:ring-text-primary/15"
            />
            <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[11px] text-text-disabled pointer-events-none">
              min
            </span>
          </div>
        </label>
        <div className="flex items-center justify-end gap-2 mt-5">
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
            onClick={onConfirm}
            disabled={isSaving}
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-growth px-4 text-[12px] font-semibold text-growth-foreground hover:bg-growth/90 transition-colors disabled:opacity-50"
          >
            {isSaving ? <Loader2 size={12} className="animate-spin" /> : <StopCircle size={12} strokeWidth={2.25} />}
            Clock out
          </button>
        </div>
      </div>
    </>
  );
}

function DeleteConfirm({
  memberName, isDeleting, onCancel, onConfirm,
}: { memberName: string; isDeleting: boolean; onCancel: () => void; onConfirm: () => void }) {
  return (
    <>
      <div className="fixed inset-0 z-40 bg-black/40 backdrop-blur-[2px]" onClick={onCancel} />
      <div role="dialog" className="fixed left-1/2 top-1/2 z-50 -translate-x-1/2 -translate-y-1/2 w-[calc(100%-2rem)] max-w-md rounded-2xl border border-border-subtle bg-elevated p-6 shadow-2xl">
        <div className="flex items-center gap-3 mb-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-critical/10">
            <Trash2 size={14} className="text-critical" />
          </div>
          <h3 className="font-display text-[16px] font-extrabold text-text-primary tracking-tight">
            Delete this shift?
          </h3>
        </div>
        <p className="text-[12.5px] text-text-secondary leading-relaxed">
          <strong className="text-text-primary">{memberName}</strong>'s shift will
          be removed from the schedule. If they've already clocked in, you
          should clock them out instead.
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

function formatDateLong(iso?: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "—";
  return d.toLocaleString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}
