// app/dashboard/reservations/new/page.tsx
"use client";

/**
 * New reservation — editorial 2-column form.
 *
 * Left: guest details + date/time + party + table + notes.
 * Right: sticky preview + table availability quick-glance + requirements.
 *
 * The "table picker" shows tables with capacity ≥ party size and flags any
 * that have a conflicting reservation in the chosen window.
 */

import { Suspense, useCallback, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Plus,
  Loader2,
  ArrowLeft,
  AlertTriangle,
  Check,
  User,
  Phone,
  Mail,
  Users,
  Calendar,
  Clock,
  ChevronDown,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  useCreateReservation,
  useReservations,
  useTables,
} from "@/lib/hooks/use-dashboard";
import { asArray } from "../../_components/resource-page";

interface FormState {
  guestName: string;
  guestPhone: string;
  guestEmail: string;
  guestCount: string;
  date: string;       // YYYY-MM-DD
  startTime: string;  // HH:MM
  durationMin: string;
  tableId: string;
  notes: string;
}

interface Table {
  id?: string;
  name?: string | null;
  section?: string | null;
  capacity?: number | null;
  status?: string | null;
}

interface Reservation {
  id?: string;
  tableId?: string | null;
  table?: { id?: string };
  guestName?: string | null;
  startsAt?: string | null;
  endsAt?: string | null;
  status?: string | null;
}

const DURATION_PRESETS = [
  { value: "60",  label: "1h"     },
  { value: "90",  label: "1h 30m" },
  { value: "120", label: "2h"     },
  { value: "150", label: "2h 30m" },
  { value: "180", label: "3h"     },
];

const PARTY_PRESETS = [2, 3, 4, 6, 8];

function todayYMD(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function nextHalfHour(): string {
  const d = new Date();
  const mins = d.getMinutes();
  const round = mins < 30 ? 30 : 60;
  if (round === 60) d.setHours(d.getHours() + 1);
  d.setMinutes(round % 60, 0, 0);
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

const INITIAL_FACTORY = (tableId: string): FormState => ({
  guestName:   "",
  guestPhone:  "",
  guestEmail:  "",
  guestCount:  "2",
  date:        todayYMD(),
  startTime:   nextHalfHour(),
  durationMin: "90",
  tableId:     tableId,
  notes:       "",
});

function NewReservationPageInner() {
  const router       = useRouter();
  const searchParams = useSearchParams();

  const createReservation = useCreateReservation();
  const tablesQ           = useTables();
  const reservationsQ     = useReservations({ limit: 200 } as any);

  const tables       = asArray<Table>(tablesQ.data);
  const reservations = asArray<Reservation>(reservationsQ.data);

  const presetTableId = searchParams.get("tableId") ?? "";

  const [form, setForm] = useState<FormState>(() => INITIAL_FACTORY(presetTableId));
  const [submitError, setSubmitError] = useState<string | null>(null);

  const set = useCallback(
    <K extends keyof FormState>(key: K, value: FormState[K]) =>
      setForm((prev) => ({ ...prev, [key]: value })),
    [],
  );

  // Combined start/end ISO
  const startsAtISO = useMemo(() => {
    if (!form.date || !form.startTime) return null;
    const d = new Date(`${form.date}T${form.startTime}:00`);
    return isNaN(d.getTime()) ? null : d.toISOString();
  }, [form.date, form.startTime]);

  const endsAtISO = useMemo(() => {
    if (!startsAtISO) return null;
    const d = new Date(startsAtISO);
    d.setMinutes(d.getMinutes() + parseInt(form.durationMin || "0", 10));
    return d.toISOString();
  }, [startsAtISO, form.durationMin]);

  const partyNum = parseInt(form.guestCount || "0", 10);

  // Table availability for the chosen window
  const tableAvailability = useMemo(() => {
    if (!startsAtISO || !endsAtISO) return new Map<string, "ok" | "conflict" | "small">();
    const startMs = Date.parse(startsAtISO);
    const endMs = Date.parse(endsAtISO);
    const map = new Map<string, "ok" | "conflict" | "small">();
    for (const t of tables) {
      if (!t.id) continue;
      const cap = Number(t.capacity ?? 0);
      const tooSmall = partyNum > 0 && cap < partyNum;
      const conflict = reservations.some((r) => {
        if (r.status === "CANCELLED") return false;
        const tid = r.table?.id ?? r.tableId;
        if (tid !== t.id) return false;
        const rs = r.startsAt ? Date.parse(r.startsAt) : 0;
        const re = r.endsAt ? Date.parse(r.endsAt) : rs;
        return rs < endMs && re > startMs;
      });
      map.set(
        t.id,
        conflict ? "conflict" : tooSmall ? "small" : "ok",
      );
    }
    return map;
  }, [tables, reservations, startsAtISO, endsAtISO, partyNum]);

  const canSubmit =
    form.guestName.trim().length > 0 &&
    partyNum > 0 &&
    !!startsAtISO &&
    !!endsAtISO &&
    !createReservation.isPending;

  const handleSubmit = () => {
    if (!canSubmit || !startsAtISO || !endsAtISO) return;
    setSubmitError(null);
    createReservation.mutate(
      {
        guestName:  form.guestName.trim(),
        guestCount: partyNum,
        startsAt:   startsAtISO,
        endsAt:     endsAtISO,
        ...(form.guestPhone.trim() ? { guestPhone: form.guestPhone.trim() } : {}),
        ...(form.guestEmail.trim() ? { guestEmail: form.guestEmail.trim() } : {}),
        ...(form.tableId ? { tableId: form.tableId } : {}),
        ...(form.notes.trim() ? { notes: form.notes.trim() } : {}),
      } as any,
      {
        onSuccess: (result: any) => {
          const id = result?.reservation?.id ?? result?.id;
          router.push(id ? `/dashboard/reservations/${id}` : "/dashboard/reservations");
        },
        onError: (e: any) => {
          setSubmitError(e?.message ?? "Could not create reservation");
        },
      },
    );
  };

  const selectedTable = tables.find((t) => t.id === form.tableId);
  const selectedAvailability = selectedTable && form.tableId
    ? tableAvailability.get(form.tableId)
    : undefined;

  const requirements = [
    { label: "Guest name",  ok: form.guestName.trim().length > 0,            required: true  },
    { label: "Party size",  ok: partyNum > 0,                                 required: true  },
    { label: "Date & time", ok: !!startsAtISO && !!endsAtISO,                 required: true  },
    { label: "Phone",       ok: form.guestPhone.trim().length > 0,            required: false },
    { label: "Table",       ok: form.tableId !== "" && selectedAvailability === "ok", required: false },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 pb-32">
      <div className="flex items-center justify-between mb-7">
        <button
          type="button"
          onClick={() => router.push("/dashboard/reservations")}
          className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-text-tertiary hover:text-text-primary transition-colors"
        >
          <ArrowLeft size={13} strokeWidth={2.25} />
          All reservations
        </button>
      </div>

      <header className="mb-8">
        <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-text-tertiary mb-1.5">
          Service · Reservations
        </p>
        <h1 className="font-display text-[28px] sm:text-[32px] font-extrabold leading-[1.05] tracking-tight text-text-primary">
          A new reservation
        </h1>
        <p className="mt-2 text-[13px] text-text-secondary max-w-md leading-relaxed">
          Walk-in or phone booking. Name and time are all you need to start —
          assign a table when you know which one.
        </p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-8 lg:gap-10 items-start">
        <div className="min-w-0">

          <FormSection number="01" title="Guest">
            <Field label="Name" required>
              <InputWithIcon icon={User}>
                <input
                  type="text"
                  value={form.guestName}
                  onChange={(e) => set("guestName", e.target.value)}
                  placeholder="Guest or party name"
                  maxLength={100}
                  autoFocus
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
                    placeholder="+234 8XX XXX XXXX"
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
                    placeholder="guest@email.com"
                    className={cn(inputCls, "pl-9")}
                  />
                </InputWithIcon>
              </Field>
            </div>

            <Field label="Party size" required>
              <div className="flex items-center gap-3 flex-wrap">
                <div className="relative w-28">
                  <input
                    type="number"
                    value={form.guestCount}
                    onChange={(e) => set("guestCount", e.target.value)}
                    min={1}
                    max={50}
                    className={cn(inputCls, "pr-14 tabular-nums text-center font-semibold")}
                  />
                  <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[11px] text-text-disabled pointer-events-none">
                    {partyNum === 1 ? "guest" : "guests"}
                  </span>
                </div>
                <div className="flex gap-1.5">
                  {PARTY_PRESETS.map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => set("guestCount", String(n))}
                      className={cn(
                        "inline-flex h-9 min-w-9 items-center justify-center px-2.5 rounded-full text-[12px] font-semibold transition-colors tabular-nums",
                        partyNum === n
                          ? "bg-primary text-primary-foreground"
                          : "bg-card border border-border-subtle text-text-secondary hover:bg-hover hover:text-text-primary",
                      )}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>
            </Field>
          </FormSection>

          <FormSection number="02" title="When">
            <div className="grid grid-cols-1 sm:grid-cols-[1fr_140px_1fr] gap-4">
              <Field label="Date" required>
                <InputWithIcon icon={Calendar}>
                  <input
                    type="date"
                    value={form.date}
                    onChange={(e) => set("date", e.target.value)}
                    min={todayYMD()}
                    className={cn(inputCls, "pl-9 tabular-nums")}
                  />
                </InputWithIcon>
              </Field>
              <Field label="Start" required>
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
            {endsAtISO && (
              <p className="text-[11px] text-text-disabled mt-2">
                Ends at{" "}
                <span className="font-semibold tabular-nums text-text-secondary">
                  {new Date(endsAtISO).toLocaleTimeString("en-US", {
                    hour: "numeric",
                    minute: "2-digit",
                  })}
                </span>
                .
              </p>
            )}
          </FormSection>

          <FormSection
            number="03"
            title="Table"
            optional
            subtitle={
              partyNum > 0
                ? `Tables that fit a party of ${partyNum} and are free for the chosen window.`
                : "Set a party size to see suitable tables."
            }
          >
            {tablesQ.isLoading ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 animate-pulse">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="h-14 rounded-xl bg-sunken/50" />
                ))}
              </div>
            ) : tables.length === 0 ? (
              <EmptyInline
                message="No tables defined yet."
                cta="Set up tables"
                onCta={() => router.push("/dashboard/tables")}
              />
            ) : (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
                  {tables.map((t) => {
                    const isSelected = form.tableId === t.id;
                    const av = t.id ? tableAvailability.get(t.id) : undefined;
                    const cap = Number(t.capacity ?? 0);
                    const disabled = av === "conflict" || av === "small";
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => set("tableId", t.id ?? "")}
                        className={cn(
                          "group rounded-xl border bg-card px-3 py-2.5 text-left transition-colors",
                          isSelected
                            ? "border-text-primary/40 ring-1 ring-text-primary/20"
                            : disabled
                              ? "border-border-subtle opacity-50 hover:opacity-70"
                              : "border-border-subtle hover:border-text-primary/15 hover:bg-hover",
                        )}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-[13px] font-semibold text-text-primary truncate">
                            {t.name}
                          </p>
                          {av === "conflict" && (
                            <span
                              className="h-1.5 w-1.5 rounded-full bg-critical shrink-0"
                              title="Conflicting reservation"
                            />
                          )}
                          {av === "small" && (
                            <span
                              className="h-1.5 w-1.5 rounded-full bg-text-disabled shrink-0"
                              title="Too small for party"
                            />
                          )}
                          {av === "ok" && (
                            <span
                              className="h-1.5 w-1.5 rounded-full bg-growth shrink-0"
                              title="Available"
                            />
                          )}
                        </div>
                        <div className="flex items-center gap-2 mt-0.5 text-[10.5px] text-text-tertiary">
                          <Users size={9} className="text-text-disabled" />
                          <span className="tabular-nums">{cap}</span>
                          {t.section && (
                            <span className="text-text-disabled truncate">
                              · {t.section}
                            </span>
                          )}
                        </div>
                        {av === "conflict" && (
                          <p className="text-[10px] text-critical mt-1.5">
                            Booked in this window
                          </p>
                        )}
                        {av === "small" && (
                          <p className="text-[10px] text-text-disabled mt-1.5">
                            Too small for party
                          </p>
                        )}
                      </button>
                    );
                  })}
                </div>
                {form.tableId && (
                  <button
                    type="button"
                    onClick={() => set("tableId", "")}
                    className="mt-3 inline-flex items-center gap-1 text-[11.5px] font-semibold text-text-tertiary hover:text-text-primary transition-colors"
                  >
                    Clear table assignment
                  </button>
                )}
              </>
            )}
          </FormSection>

          <FormSection number="04" title="Notes" optional>
            <textarea
              value={form.notes}
              onChange={(e) => set("notes", e.target.value)}
              placeholder="Anniversary? Allergy? Anything the host should know."
              rows={3}
              className={cn(inputCls, "resize-none leading-relaxed h-auto py-2.5")}
            />
          </FormSection>

          {submitError && (
            <div className="mt-6 flex items-start gap-2 rounded-xl border border-critical/20 bg-critical/5 px-4 py-3">
              <AlertTriangle size={13} className="text-critical mt-0.5 shrink-0" />
              <p className="text-[12px] text-critical leading-relaxed">{submitError}</p>
            </div>
          )}
        </div>

        <aside className="lg:sticky lg:top-20 space-y-5">
          <SidebarBlock title="Preview">
            <div className="rounded-xl border border-border-subtle bg-card p-4">
              <div className="flex items-center gap-3 mb-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-sunken border border-border-subtle">
                  <User size={14} className="text-text-tertiary" />
                </div>
                <div className="min-w-0">
                  <p
                    className={cn(
                      "text-[13px] font-semibold truncate",
                      form.guestName.trim() ? "text-text-primary" : "text-text-disabled italic",
                    )}
                  >
                    {form.guestName.trim() || "Guest name…"}
                  </p>
                  <p className="text-[10.5px] text-text-tertiary mt-0.5 inline-flex items-center gap-1">
                    <Users size={9} />
                    <span className="tabular-nums">{partyNum || 0}</span>
                    {partyNum === 1 ? "guest" : "guests"}
                  </p>
                </div>
              </div>

              <div className="space-y-1.5 text-[11px] text-text-secondary">
                {startsAtISO && (
                  <PreviewRow
                    label="When"
                    value={`${new Date(startsAtISO).toLocaleDateString("en-US", {
                      weekday: "short",
                      month: "short",
                      day: "numeric",
                    })} · ${new Date(startsAtISO).toLocaleTimeString("en-US", {
                      hour: "numeric",
                      minute: "2-digit",
                    })}`}
                  />
                )}
                {selectedTable && (
                  <PreviewRow
                    label="Table"
                    value={`${selectedTable.name}${selectedTable.section ? ` · ${selectedTable.section}` : ""}`}
                  />
                )}
                {form.guestPhone && <PreviewRow label="Phone" value={form.guestPhone} />}
              </div>

              {selectedAvailability === "conflict" && (
                <div className="mt-3 flex items-start gap-2 rounded-lg border border-critical/15 bg-critical/5 px-3 py-2">
                  <AlertTriangle size={11} className="text-critical mt-0.5 shrink-0" />
                  <p className="text-[10.5px] text-critical leading-snug">
                    This table is already booked in your chosen window. Pick a
                    different table or shift the time.
                  </p>
                </div>
              )}
            </div>
          </SidebarBlock>

          <SidebarBlock title="Requirements">
            <ul className="space-y-1.5">
              {requirements.map((r) => (
                <li key={r.label} className="flex items-center gap-2 text-[11.5px]">
                  <span
                    className={cn(
                      "flex h-3.5 w-3.5 items-center justify-center rounded-full border shrink-0",
                      r.ok
                        ? "bg-growth border-growth"
                        : r.required
                          ? "bg-card border-critical/40"
                          : "bg-card border-border-default",
                    )}
                  >
                    {r.ok && <Check size={8} strokeWidth={3} className="text-growth-foreground" />}
                  </span>
                  <span className={cn(r.ok ? "text-text-secondary line-through" : "text-text-primary")}>
                    {r.label}
                  </span>
                  {!r.required && (
                    <span className="text-[9.5px] font-bold uppercase tracking-wider text-text-disabled ml-auto">
                      Optional
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </SidebarBlock>
        </aside>
      </div>

      <div className="mt-10 pt-5 border-t border-border-subtle flex items-center justify-between gap-3 sticky bottom-0 bg-background/95 backdrop-blur-md -mx-4 sm:-mx-6 px-4 sm:px-6 pb-5 z-20">
        <p className="text-[11px] text-text-disabled hidden sm:block">
          {canSubmit ? "Ready to save." : "Add a name, party size and time to book."}
        </p>
        <div className="flex items-center gap-2 ml-auto">
          <button
            type="button"
            onClick={() => router.push("/dashboard/reservations")}
            className="inline-flex h-10 items-center gap-1.5 rounded-full px-5 text-[12.5px] font-semibold text-text-tertiary hover:text-text-primary transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={!canSubmit}
            className={cn(
              "inline-flex h-10 items-center gap-2 rounded-full bg-growth px-5 text-[12.5px] font-semibold text-growth-foreground shadow-[0_1px_3px_-1px_rgba(0,0,0,0.25),inset_0_1px_0_rgba(255,255,255,0.08)] transition-colors",
              canSubmit ? "hover:bg-growth/90" : "opacity-50 cursor-not-allowed",
            )}
          >
            {createReservation.isPending ? (
              <Loader2 size={13} className="animate-spin" />
            ) : (
              <Plus size={13} strokeWidth={2.5} />
            )}
            Create reservation
          </button>
        </div>
      </div>
    </div>
  );
}

export default function NewReservationPage() {
  return (
    <Suspense>
      <NewReservationPageInner />
    </Suspense>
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

function SidebarBlock({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="border-t border-border-subtle pt-5 first-of-type:border-t-0 first-of-type:pt-0">
      <h3 className="text-[10.5px] font-bold uppercase tracking-[0.22em] text-text-tertiary mb-3">{title}</h3>
      {children}
    </section>
  );
}

function PreviewRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <span className="text-text-tertiary">{label}</span>
      <span className="text-text-primary truncate text-right">{value}</span>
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
