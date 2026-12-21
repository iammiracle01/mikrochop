// app/dashboard/team/[id]/page.tsx
"use client";

/**
 * Team member detail — 2-column inline-editable.
 *
 * Left: identity + role/position/status/rate/notes (inline editable).
 * Right: avatar/contact card + recent shifts + audit.
 *
 * Role + status changes save inline. Other fields use the sticky save bar.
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
  Mail,
  Phone,
  ChevronDown,
  ChevronRight,
  Clock,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { formatCurrency } from "@/lib/utils/format";
import {
  useMember,
  useUpdateMember,
  useRemoveMember,
  useShifts,
} from "@/lib/hooks/use-dashboard";
import { asArray } from "../../_components/resource-page";
import { usePermission } from "@/lib/stores/auth-store";

type Role = "OWNER" | "ADMIN" | "MANAGER" | "CASHIER" | "KITCHEN" | "STAFF";
type Status = "ACTIVE" | "INACTIVE" | "ON_LEAVE" | "TERMINATED";

const ROLE_LABEL: Record<Role, string> = {
  OWNER:   "Owner",
  ADMIN:   "Admin",
  MANAGER: "Manager",
  CASHIER: "Cashier",
  KITCHEN: "Kitchen",
  STAFF:   "Staff",
};

const ROLE_DESCRIPTION: Record<Role, string> = {
  OWNER:   "Top-level account holder. Cannot be downgraded by another role.",
  ADMIN:   "All manager rights + billing and account settings.",
  MANAGER: "Edits menu, staff, inventory, settings.",
  CASHIER: "Takes orders and handles payments.",
  KITCHEN: "Sees the kitchen view, marks orders ready.",
  STAFF:   "General read access.",
};

const STATUS_META: Record<Status, { label: string; description: string; dotCls: string }> = {
  ACTIVE:     { label: "Active",     description: "Working as usual",        dotCls: "bg-growth"         },
  INACTIVE:   { label: "Inactive",   description: "Account disabled",        dotCls: "bg-text-disabled"  },
  ON_LEAVE:   { label: "On leave",   description: "Temporarily off",         dotCls: "bg-text-secondary" },
  TERMINATED: { label: "Terminated", description: "No longer at this store", dotCls: "bg-critical"       },
};

interface Member {
  id?: string;
  user?: {
    id?: string;
    firstName?: string;
    lastName?: string;
    email?: string;
    phone?: string;
    avatar?: string;
  } | null;
  role?: Role;
  position?: string | null;
  status?: Status;
  hourlyRate?: number | null;
  notes?: string | null;
  createdAt?: string | null;
  updatedAt?: string | null;
}

interface FormState {
  role: Role;
  position: string;
  status: Status;
  hourlyRate: string;
  notes: string;
}

function buildInitial(m: Member): FormState {
  return {
    role:       (m.role ?? "STAFF") as Role,
    position:   m.position ?? "",
    status:     (m.status ?? "ACTIVE") as Status,
    hourlyRate: m.hourlyRate != null ? String(m.hourlyRate) : "",
    notes:      m.notes ?? "",
  };
}

export default function MemberDetailPage() {
  const router   = useRouter();
  const params   = useParams();
  const memberId = String(params?.id ?? "");

  const { data: member, isLoading, error, refetch } = useMember(memberId) as {
    data:      Member | undefined;
    isLoading: boolean;
    error:     unknown;
    refetch:   () => void;
  };

  const shiftsQ      = useShifts({ memberId, limit: 20 } as any);
  const updateMember = useUpdateMember();
  const removeMember = useRemoveMember();
  const canRemove    = usePermission('team.remove');
  const canEditRole  = usePermission('team.edit_role');

  const [form, setForm] = useState<FormState | null>(null);
  const [statusOpen, setStatusOpen] = useState(false);
  const [roleOpen, setRoleOpen]     = useState(false);
  const [removeOpen, setRemoveOpen] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    if (member && !form) setForm(buildInitial(member));
  }, [member, form]);

  const initial = useMemo(
    () => (member ? buildInitial(member) : null),
    [member],
  );

  const set = useCallback(
    <K extends keyof FormState>(key: K, value: FormState[K]) =>
      setForm((prev) => (prev ? { ...prev, [key]: value } : prev)),
    [],
  );

  const isDirty = !!(form && initial) && (
    form.role       !== initial.role       ||
    form.position   !== initial.position   ||
    form.status     !== initial.status     ||
    form.hourlyRate !== initial.hourlyRate ||
    form.notes      !== initial.notes
  );

  const canSave = !!form && isDirty && !updateMember.isPending;

  const handleSave = () => {
    if (!form || !canSave) return;
    setSubmitError(null);
    updateMember.mutate(
      {
        memberId,
        data: {
          role:       form.role,
          status:     form.status,
          position:   form.position.trim() || undefined,
          notes:      form.notes.trim() || undefined,
          ...(form.hourlyRate && parseFloat(form.hourlyRate) > 0
            ? { hourlyRate: parseFloat(form.hourlyRate) }
            : {}),
        } as any,
      } as any,
      {
        onError: (e: any) => setSubmitError(e?.message ?? "Could not save changes"),
      },
    );
  };

  // Immediate persistence for status changes
  const handleStatusChange = (status: Status) => {
    set("status", status);
    setStatusOpen(false);
    updateMember.mutate({ memberId, data: { status } as any } as any);
  };

  const handleRoleChange = (role: Role) => {
    set("role", role);
    setRoleOpen(false);
    updateMember.mutate({ memberId, data: { role } as any } as any);
  };

  const handleRemove = () =>
    removeMember.mutate({ memberId } as any, {
      onSuccess: () => router.push("/dashboard/team"),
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

  if (error || !member) {
    return (
      <div className="max-w-md mx-auto px-4 pt-28 text-center">
        <div className="flex h-12 w-12 mx-auto items-center justify-center rounded-full border border-border-subtle bg-card mb-5">
          <AlertTriangle size={18} className="text-text-tertiary" />
        </div>
        <p className="font-display text-[20px] font-extrabold text-text-primary tracking-tight">
          Member not found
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
            onClick={() => router.push("/dashboard/team")}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border-subtle bg-card px-4 text-[12px] font-semibold text-text-secondary hover:bg-hover hover:text-text-primary transition-colors"
          >
            <ArrowLeft size={12} /> Go back
          </button>
        </div>
      </div>
    );
  }

  const u = member.user ?? {};
  const fullName = `${u.firstName ?? ""} ${u.lastName ?? ""}`.trim() || "Pending user";
  const initials =
    fullName
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0])
      .join("")
      .toUpperCase() || "?";

  const sMeta = STATUS_META[form.status];
  const isOwner = form.role === "OWNER";
  const shifts = asArray<any>(shiftsQ.data);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 pb-32">
      <div className="flex items-center justify-between mb-7 flex-wrap gap-3">
        <button
          type="button"
          onClick={() => router.push("/dashboard/team")}
          className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-text-tertiary hover:text-text-primary transition-colors"
        >
          <ArrowLeft size={13} strokeWidth={2.25} />
          All team
        </button>

        {!isOwner && canRemove && (
          <button
            type="button"
            onClick={() => setRemoveOpen(true)}
            className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-text-disabled hover:text-critical transition-colors"
          >
            <Trash2 size={12} strokeWidth={2.25} />
            Remove from team
          </button>
        )}
      </div>

      <header className="mb-8 max-w-3xl">
        <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-text-tertiary mb-1.5">
          People · Team
        </p>
        <div className="flex items-center gap-4 flex-wrap">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full overflow-hidden bg-sunken border border-border-subtle">
            {u.avatar ? (
              <img src={u.avatar} alt="" className="h-full w-full object-cover" />
            ) : (
              <span className="text-[15px] font-bold text-text-secondary">{initials}</span>
            )}
          </div>
          <div>
            <h1 className="font-display text-[28px] sm:text-[34px] font-extrabold leading-[1.05] tracking-tight text-text-primary">
              {fullName}
            </h1>
            <p className="text-[13px] text-text-tertiary mt-1">
              {ROLE_LABEL[form.role]}
              {form.position && (
                <span className="text-text-disabled"> · {form.position}</span>
              )}
            </p>
          </div>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-8 lg:gap-10 items-start">
        <div className="min-w-0">

          <FormSection number="01" title="Role & position">
            <p className="text-[12px] text-text-tertiary leading-relaxed -mt-2">
              Role determines what {u.firstName ?? "they"} can access. Changes
              take effect immediately.
            </p>

            <Field label="Role">
              <div className="relative" data-popover>
                <button
                  type="button"
                  onClick={() => setRoleOpen((o) => !o)}
                  disabled={isOwner || !canEditRole || updateMember.isPending}
                  className={cn(
                    "flex w-full items-center gap-2.5 rounded-xl border border-border-subtle bg-card px-3 py-2.5 text-left hover:bg-hover transition-colors disabled:opacity-60",
                    (isOwner || !canEditRole) && "cursor-not-allowed",
                  )}
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-[12.5px] font-semibold text-text-primary">
                      {ROLE_LABEL[form.role]}
                    </p>
                    <p className="text-[10.5px] text-text-tertiary mt-0.5 line-clamp-1">
                      {ROLE_DESCRIPTION[form.role]}
                    </p>
                  </div>
                  <ChevronDown size={12} strokeWidth={2.25} className="text-text-tertiary" />
                </button>
                {roleOpen && (
                  <>
                    <div className="fixed inset-0 z-10" onClick={() => setRoleOpen(false)} />
                    <div className="absolute left-0 right-0 top-full z-20 mt-1.5 rounded-xl border border-border-subtle bg-elevated p-1.5 shadow-[0_12px_32px_-8px_rgba(0,0,0,0.25)]">
                      {(["ADMIN", "MANAGER", "CASHIER", "KITCHEN", "STAFF"] as Role[]).map((r) => {
                        const isActive = form.role === r;
                        return (
                          <button
                            key={r}
                            type="button"
                            onClick={() => handleRoleChange(r)}
                            className={cn(
                              "w-full text-left rounded-lg px-2.5 py-2 transition-colors",
                              isActive ? "bg-sunken" : "hover:bg-hover",
                            )}
                          >
                            <p className="text-[12.5px] font-semibold text-text-primary">
                              {ROLE_LABEL[r]}
                            </p>
                            <p className="text-[10.5px] text-text-tertiary mt-0.5">
                              {ROLE_DESCRIPTION[r]}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </>
                )}
              </div>
              {isOwner && (
                <p className="text-[10.5px] text-text-disabled mt-1.5">
                  The owner role can't be changed from here.
                </p>
              )}
            </Field>

            <Field label="Position">
              <input
                type="text"
                value={form.position}
                onChange={(e) => set("position", e.target.value)}
                placeholder="e.g. Head chef, Floor lead"
                maxLength={100}
                className={inputCls}
              />
              <p className="text-[10.5px] text-text-disabled mt-1">
                Free-text title shown alongside the role.
              </p>
            </Field>
          </FormSection>

          <FormSection number="02" title="Pay" optional>
            <Field label="Hourly rate">
              <PriceInput
                value={form.hourlyRate}
                onChange={(v) => set("hourlyRate", v)}
                trailing="/ hr"
              />
              <p className="text-[10.5px] text-text-disabled mt-1">
                Used to estimate labour cost from shift hours.
              </p>
            </Field>
          </FormSection>

          <FormSection number="03" title="Notes" optional>
            <textarea
              value={form.notes}
              onChange={(e) => set("notes", e.target.value)}
              placeholder="Anything internal worth tracking — emergency contact, schedule preferences, allergies."
              rows={4}
              className={cn(inputCls, "resize-none leading-relaxed h-auto py-2.5")}
            />
          </FormSection>

          <FormSection
            number="04"
            title="Recent shifts"
            subtitle="The last few shifts worked or scheduled."
          >
            {shiftsQ.isLoading ? (
              <div className="space-y-2 animate-pulse">
                {Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="h-14 rounded-lg bg-sunken/50" />
                ))}
              </div>
            ) : shifts.length === 0 ? (
              <EmptyInline
                message="No shifts logged yet."
                cta="Schedule one"
                onCta={() => router.push(`/dashboard/schedule?memberId=${memberId}`)}
              />
            ) : (
              <div className="overflow-hidden rounded-xl border border-border-subtle">
                {shifts.slice(0, 8).map((s: any, i: number) => (
                  <button
                    key={s.id ?? i}
                    type="button"
                    onClick={() => s.id && router.push(`/dashboard/schedule/${s.id}`)}
                    className={cn(
                      "group flex items-center gap-3 w-full px-4 py-3 text-left hover:bg-hover transition-colors",
                      i < Math.min(shifts.length, 8) - 1 && "border-b border-border-subtle",
                    )}
                  >
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-sunken border border-border-subtle text-text-tertiary shrink-0">
                      <Clock size={13} strokeWidth={2} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-[12.5px] font-semibold text-text-primary">
                        {formatShiftLabel(s.scheduledStart, s.scheduledEnd)}
                      </p>
                      <p className="text-[10.5px] text-text-tertiary mt-0.5">
                        {shiftSubtitle(s)}
                      </p>
                    </div>
                    <ChevronRight size={12} className="text-text-disabled opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
                  </button>
                ))}
              </div>
            )}
          </FormSection>

          <FormSection number="—" title="Audit">
            <dl className="text-[12px] space-y-2.5 max-w-md">
              <AuditRow label="Joined" value={formatDateLong(member.createdAt)} />
              <AuditRow label="Last edit" value={formatDateLong(member.updatedAt)} />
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
                disabled={updateMember.isPending}
                className="flex w-full items-center gap-2.5 rounded-xl border border-border-subtle bg-card px-3 py-2.5 text-left hover:bg-hover transition-colors disabled:opacity-60"
              >
                <span className={cn("h-1.5 w-1.5 rounded-full shrink-0", sMeta.dotCls)} />
                <div className="min-w-0 flex-1">
                  <p className="text-[12.5px] font-semibold text-text-primary">
                    {sMeta.label}
                  </p>
                  <p className="text-[10.5px] text-text-tertiary mt-0.5">
                    {sMeta.description}
                  </p>
                </div>
                <ChevronDown size={12} strokeWidth={2.25} className="text-text-tertiary" />
              </button>
              {statusOpen && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setStatusOpen(false)} />
                  <div className="absolute left-0 right-0 top-full z-20 mt-1.5 rounded-xl border border-border-subtle bg-elevated p-1.5 shadow-[0_12px_32px_-8px_rgba(0,0,0,0.25)]">
                    {(["ACTIVE", "ON_LEAVE", "INACTIVE", "TERMINATED"] as Status[]).map((s) => {
                      const m = STATUS_META[s];
                      const isActive = form.status === s;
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

          {(u.email || u.phone) && (
            <MetaBlock title="Contact">
              <div className="space-y-2">
                {u.email && (
                  <a
                    href={`mailto:${u.email}`}
                    className="flex w-full items-center gap-2.5 rounded-xl border border-border-subtle bg-card px-3 py-2.5 hover:bg-hover transition-colors group"
                  >
                    <Mail size={13} className="text-text-tertiary shrink-0 group-hover:text-text-primary transition-colors" />
                    <span className="text-[12.5px] text-text-secondary group-hover:text-text-primary truncate transition-colors">
                      {u.email}
                    </span>
                  </a>
                )}
                {u.phone && (
                  <a
                    href={`tel:${u.phone}`}
                    className="flex w-full items-center gap-2.5 rounded-xl border border-border-subtle bg-card px-3 py-2.5 hover:bg-hover transition-colors group"
                  >
                    <Phone size={13} className="text-text-tertiary shrink-0 group-hover:text-text-primary transition-colors" />
                    <span className="text-[12.5px] text-text-secondary group-hover:text-text-primary truncate transition-colors">
                      {u.phone}
                    </span>
                  </a>
                )}
              </div>
            </MetaBlock>
          )}

          {form.hourlyRate && parseFloat(form.hourlyRate) > 0 && (
            <MetaBlock title="Pay">
              <p className="font-display text-[22px] font-extrabold tabular-nums tracking-tight text-text-primary">
                {formatCurrency(parseFloat(form.hourlyRate))}
              </p>
              <p className="text-[11px] text-text-tertiary mt-1">per hour</p>
            </MetaBlock>
          )}
        </aside>
      </div>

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
              {updateMember.isPending ? <Loader2 size={13} className="animate-spin" /> : <Save size={13} strokeWidth={2.5} />}
              Save changes
            </button>
          </div>
        </div>
      )}

      {removeOpen && (
        <RemoveConfirm
          name={fullName}
          isRemoving={removeMember.isPending}
          onCancel={() => setRemoveOpen(false)}
          onConfirm={handleRemove}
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

function PriceInput({
  value, onChange, trailing,
}: { value: string; onChange: (v: string) => void; trailing?: string }) {
  return (
    <div className="relative">
      <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[12.5px] font-semibold text-text-tertiary pointer-events-none">₦</span>
      <input
        type="number"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        min={0}
        step="0.01"
        className={cn(inputCls, "pl-7 pr-16 tabular-nums [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none")}
      />
      {trailing && (
        <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[11px] font-medium text-text-disabled pointer-events-none">
          {trailing}
        </span>
      )}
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

function RemoveConfirm({
  name, isRemoving, onCancel, onConfirm,
}: {
  name: string; isRemoving: boolean; onCancel: () => void; onConfirm: () => void;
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
            Remove from team?
          </h3>
        </div>
        <p className="text-[12.5px] text-text-secondary leading-relaxed">
          <strong className="text-text-primary">{name}</strong> will lose access
          to this store. Their shift history and audit trail stay intact.
        </p>
        <div className="flex items-center justify-end gap-2 mt-5">
          <button
            type="button"
            onClick={onCancel}
            disabled={isRemoving}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border-subtle bg-card px-4 text-[12px] font-semibold text-text-secondary hover:bg-hover hover:text-text-primary transition-colors disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isRemoving}
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-critical px-4 text-[12px] font-semibold text-background hover:bg-critical/90 transition-colors disabled:opacity-50"
          >
            {isRemoving ? <Loader2 size={12} className="animate-spin" /> : <Trash2 size={12} strokeWidth={2.25} />}
            Remove
          </button>
        </div>
      </div>
    </>
  );
}

// ─── Date helpers ────────────────────────────────────────────────────────

function formatDateLong(iso?: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric" });
}

function formatShiftLabel(start?: string | null, end?: string | null): string {
  if (!start) return "—";
  const s = new Date(start);
  if (isNaN(s.getTime())) return "—";
  const dayLabel = s.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
  const startTime = s.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  if (end) {
    const e = new Date(end);
    if (!isNaN(e.getTime())) {
      const endTime = e.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
      return `${dayLabel} · ${startTime} – ${endTime}`;
    }
  }
  return `${dayLabel} · ${startTime}`;
}

function shiftSubtitle(s: any): string {
  // Show clock-in/out info if present, otherwise just the schedule
  if (s.clockOutAt) {
    return `Clocked out · ${new Date(s.clockOutAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}`;
  }
  if (s.clockInAt) {
    return `Clocked in · ${new Date(s.clockInAt).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}`;
  }
  return "Scheduled";
}
