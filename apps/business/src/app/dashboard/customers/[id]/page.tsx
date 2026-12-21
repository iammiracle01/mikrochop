// app/dashboard/customers/[id]/page.tsx
"use client";

/**
 * Customer detail — 2-column inline-editable view.
 *
 * Left: identity + contact + tags + notes (all inline editable).
 * Right: lifetime metrics + recent orders + recent reservations.
 *
 * No separate /edit route. Dirty fields trigger the sticky save bar.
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
  User,
  Phone,
  Mail,
  ShoppingBag,
  Calendar,
  TrendingUp,
  Plus,
  X,
  ChevronRight,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { formatCurrency } from "@/lib/utils/format";
import {
  useCustomer,
  useUpdateCustomer,
  useDeleteCustomer,
} from "@/lib/hooks/use-dashboard";

interface Customer {
  id?: string;
  fullName?: string | null;
  email?: string | null;
  phone?: string | null;
  isGuest?: boolean;
  notes?: string | null;
  dietaryNotes?: string | null;
  tags?: string[] | null;
  totalOrders?: number;
  totalSpent?: number | string;
  lastOrderAt?: string | null;
  createdAt?: string | null;
  updatedAt?: string | null;
  orders?: any[];
  reservations?: any[];
}

interface FormState {
  fullName: string;
  email: string;
  phone: string;
  notes: string;
  dietaryNotes: string;
  tags: string[];
}

function buildInitial(c: Customer): FormState {
  return {
    fullName:     c.fullName ?? "",
    email:        c.email ?? "",
    phone:        c.phone ?? "",
    notes:        c.notes ?? "",
    dietaryNotes: c.dietaryNotes ?? "",
    tags:         c.tags ?? [],
  };
}

export default function CustomerDetailPage() {
  const router     = useRouter();
  const params     = useParams();
  const customerId = String(params?.id ?? "");

  const { data: customer, isLoading, error, refetch } = useCustomer(customerId) as {
    data:      Customer | undefined;
    isLoading: boolean;
    error:     unknown;
    refetch:   () => void;
  };

  const updateCustomer = useUpdateCustomer();
  const deleteCustomer = useDeleteCustomer();

  const [form, setForm] = useState<FormState | null>(null);
  const [tagInput, setTagInput] = useState("");
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    if (customer && !form) setForm(buildInitial(customer));
  }, [customer, form]);

  const initial = useMemo(
    () => (customer ? buildInitial(customer) : null),
    [customer],
  );

  const set = useCallback(
    <K extends keyof FormState>(key: K, value: FormState[K]) =>
      setForm((prev) => (prev ? { ...prev, [key]: value } : prev)),
    [],
  );

  const isDirty = !!(form && initial) && (
    form.fullName     !== initial.fullName     ||
    form.email        !== initial.email        ||
    form.phone        !== initial.phone        ||
    form.notes        !== initial.notes        ||
    form.dietaryNotes !== initial.dietaryNotes ||
    JSON.stringify(form.tags) !== JSON.stringify(initial.tags)
  );

  const canSave =
    !!form &&
    form.fullName.trim().length > 0 &&
    isDirty &&
    !updateCustomer.isPending;

  const handleSave = () => {
    if (!form || !canSave) return;
    setSubmitError(null);
    updateCustomer.mutate(
      {
        customerId,
        data: {
          fullName:     form.fullName.trim(),
          email:        form.email.trim() || null,
          phone:        form.phone.trim() || null,
          notes:        form.notes.trim() || null,
          dietaryNotes: form.dietaryNotes.trim() || null,
          tags:         form.tags,
        } as any,
      } as any,
      {
        onError: (e: any) => setSubmitError(e?.message ?? "Could not save changes"),
      },
    );
  };

  const handleDelete = () =>
    deleteCustomer.mutate({ customerId } as any, {
      onSuccess: () => router.push("/dashboard/customers"),
    });

  const addTag = (raw: string) => {
    if (!form) return;
    const t = raw.trim();
    if (!t || form.tags.includes(t)) return;
    set("tags", [...form.tags, t]);
  };
  const removeTag = (t: string) => {
    if (!form) return;
    set("tags", form.tags.filter((x) => x !== t));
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

  if (error || !customer) {
    return (
      <div className="max-w-md mx-auto px-4 pt-28 text-center">
        <div className="flex h-12 w-12 mx-auto items-center justify-center rounded-full border border-border-subtle bg-card mb-5">
          <AlertTriangle size={18} className="text-text-tertiary" />
        </div>
        <p className="font-display text-[20px] font-extrabold text-text-primary tracking-tight">
          Customer not found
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
            onClick={() => router.push("/dashboard/customers")}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border-subtle bg-card px-4 text-[12px] font-semibold text-text-secondary hover:bg-hover hover:text-text-primary transition-colors"
          >
            <ArrowLeft size={12} /> Go back
          </button>
        </div>
      </div>
    );
  }

  const initials = form.fullName
    ? form.fullName.split(" ").filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase()
    : "?";

  const totalSpent = Number(customer.totalSpent ?? 0);
  const totalOrders = Number(customer.totalOrders ?? 0);
  const avgOrderValue = totalOrders > 0 ? totalSpent / totalOrders : 0;
  const orders = customer.orders ?? [];
  const reservations = customer.reservations ?? [];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 pb-32">
      <div className="flex items-center justify-between mb-7 flex-wrap gap-3">
        <button
          type="button"
          onClick={() => router.push("/dashboard/customers")}
          className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-text-tertiary hover:text-text-primary transition-colors"
        >
          <ArrowLeft size={13} strokeWidth={2.25} />
          All customers
        </button>

        <button
          type="button"
          onClick={() => setDeleteOpen(true)}
          className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-text-disabled hover:text-critical transition-colors"
        >
          <Trash2 size={12} strokeWidth={2.25} />
          Delete customer
        </button>
      </div>

      <header className="mb-8 max-w-3xl">
        <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-text-tertiary mb-1.5">
          People · Customer
          {customer.isGuest && (
            <>
              {" · "}
              <span className="lowercase tracking-normal">guest</span>
            </>
          )}
        </p>
        <div className="flex items-center gap-4 flex-wrap">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-sunken border border-border-subtle text-[14px] font-bold text-text-secondary">
            {initials}
          </div>
          <h1 className="font-display text-[28px] sm:text-[34px] font-extrabold leading-[1.05] tracking-tight text-text-primary">
            {customer.fullName ?? "Unnamed customer"}
          </h1>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-8 lg:gap-10 items-start">
        <div className="min-w-0">

          <FormSection number="01" title="Contact">
            <Field label="Full name" required>
              <InputWithIcon icon={User}>
                <input
                  type="text"
                  value={form.fullName}
                  onChange={(e) => set("fullName", e.target.value)}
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
                    value={form.phone}
                    onChange={(e) => set("phone", e.target.value)}
                    placeholder="+234 8XX XXX XXXX"
                    className={cn(inputCls, "pl-9")}
                  />
                </InputWithIcon>
              </Field>
              <Field label="Email">
                <InputWithIcon icon={Mail}>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => set("email", e.target.value)}
                    placeholder="name@email.com"
                    className={cn(inputCls, "pl-9")}
                  />
                </InputWithIcon>
              </Field>
            </div>
          </FormSection>

          <FormSection
            number="02"
            title="Tags"
            optional
            subtitle="Quick labels — VIP, vegetarian, regular, etc."
          >
            <div>
              <div className="flex flex-wrap gap-1.5 mb-2">
                {form.tags.length === 0 && (
                  <p className="text-[11.5px] text-text-disabled italic">
                    No tags yet.
                  </p>
                )}
                {form.tags.map((t) => (
                  <span
                    key={t}
                    className="inline-flex items-center gap-1 rounded-full bg-card border border-border-subtle px-2.5 py-1 text-[11px] font-semibold text-text-secondary"
                  >
                    {t}
                    <button
                      type="button"
                      onClick={() => removeTag(t)}
                      className="text-text-disabled hover:text-critical transition-colors"
                    >
                      <X size={10} strokeWidth={2.5} />
                    </button>
                  </span>
                ))}
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addTag(tagInput);
                      setTagInput("");
                    }
                  }}
                  placeholder="Type a tag and press enter"
                  className={cn(inputCls, "max-w-72")}
                />
                <button
                  type="button"
                  onClick={() => {
                    addTag(tagInput);
                    setTagInput("");
                  }}
                  className="inline-flex h-10 items-center gap-1.5 rounded-full border border-border-subtle bg-card px-4 text-[12px] font-semibold text-text-secondary hover:bg-hover hover:text-text-primary transition-colors"
                >
                  <Plus size={12} strokeWidth={2.5} />
                  Add
                </button>
              </div>
            </div>
          </FormSection>

          <FormSection
            number="03"
            title="Notes & dietary"
            optional
            subtitle="Anything worth remembering for next time."
          >
            <Field label="General notes">
              <textarea
                value={form.notes}
                onChange={(e) => set("notes", e.target.value)}
                placeholder="e.g. Birthday is in June, always orders takeaway"
                rows={3}
                className={cn(inputCls, "resize-none leading-relaxed h-auto py-2.5")}
              />
            </Field>

            <Field label="Dietary preferences">
              <textarea
                value={form.dietaryNotes}
                onChange={(e) => set("dietaryNotes", e.target.value)}
                placeholder="Allergies, dislikes, religious restrictions"
                rows={2}
                className={cn(inputCls, "resize-none leading-relaxed h-auto py-2.5")}
              />
            </Field>
          </FormSection>

          {orders.length > 0 && (
            <FormSection
              number="04"
              title="Recent orders"
              subtitle="The last few orders this customer placed."
            >
              <div className="overflow-hidden rounded-xl border border-border-subtle">
                {orders.slice(0, 6).map((o: any, i: number) => (
                  <button
                    key={o.id ?? i}
                    type="button"
                    onClick={() => o.id && router.push(`/dashboard/orders/${o.id}`)}
                    className={cn(
                      "group flex items-center gap-3 w-full px-4 py-3 text-left hover:bg-hover transition-colors",
                      i < Math.min(orders.length, 6) - 1 && "border-b border-border-subtle",
                    )}
                  >
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-sunken border border-border-subtle text-text-tertiary shrink-0">
                      <ShoppingBag size={12} strokeWidth={2} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-[12.5px] font-semibold text-text-primary truncate">
                        {o.orderNumber ?? `Order ${o.id?.slice(-6) ?? ""}`}
                      </p>
                      <p className="text-[10.5px] text-text-tertiary mt-0.5">
                        {formatDateLong(o.createdAt)}
                      </p>
                    </div>
                    <p className="text-[13px] font-bold tabular-nums text-text-primary shrink-0">
                      {formatCurrency(Number(o.total ?? 0))}
                    </p>
                    <ChevronRight size={12} className="text-text-disabled opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
                  </button>
                ))}
              </div>
            </FormSection>
          )}

          {reservations.length > 0 && (
            <FormSection
              number={orders.length > 0 ? "05" : "04"}
              title="Recent visits"
              subtitle="Reservations linked to this customer."
            >
              <div className="overflow-hidden rounded-xl border border-border-subtle">
                {reservations.slice(0, 5).map((r: any, i: number) => (
                  <button
                    key={r.id ?? i}
                    type="button"
                    onClick={() => r.id && router.push(`/dashboard/reservations/${r.id}`)}
                    className={cn(
                      "group flex items-center gap-3 w-full px-4 py-3 text-left hover:bg-hover transition-colors",
                      i < Math.min(reservations.length, 5) - 1 && "border-b border-border-subtle",
                    )}
                  >
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-sunken border border-border-subtle text-text-tertiary shrink-0">
                      <Calendar size={12} strokeWidth={2} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-[12.5px] font-semibold text-text-primary truncate">
                        Party of {r.guestCount ?? 0}
                        {r.table?.name && (
                          <span className="text-text-tertiary font-normal"> · {r.table.name}</span>
                        )}
                      </p>
                      <p className="text-[10.5px] text-text-tertiary mt-0.5">
                        {formatDateLong(r.startsAt)}
                      </p>
                    </div>
                    <ChevronRight size={12} className="text-text-disabled opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
                  </button>
                ))}
              </div>
            </FormSection>
          )}

          <FormSection number="—" title="Audit">
            <dl className="text-[12px] space-y-2.5 max-w-md">
              <AuditRow label="First seen" value={formatDateLong(customer.createdAt)} />
              <AuditRow label="Last edit" value={formatDateLong(customer.updatedAt)} />
              {customer.lastOrderAt && (
                <AuditRow label="Last order" value={formatDateLong(customer.lastOrderAt)} />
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
          <MetaBlock title="Lifetime">
            <div className="space-y-4">
              <div>
                <p className="text-[10.5px] font-bold uppercase tracking-[0.18em] text-text-disabled mb-1">
                  Spend
                </p>
                <p className="font-display text-[26px] font-extrabold tabular-nums tracking-tight text-text-primary leading-none">
                  {totalSpent > 0 ? formatCurrency(totalSpent) : "—"}
                </p>
              </div>
              <div className="grid grid-cols-2 gap-3 pt-3 border-t border-border-subtle">
                <SmallStat
                  icon={ShoppingBag}
                  label="Orders"
                  value={totalOrders.toLocaleString()}
                />
                <SmallStat
                  icon={TrendingUp}
                  label="Avg order"
                  value={avgOrderValue > 0 ? formatCurrency(avgOrderValue) : "—"}
                />
              </div>
            </div>
          </MetaBlock>

          {customer.lastOrderAt && (
            <MetaBlock title="Recency">
              <p className="text-[12.5px] text-text-primary font-semibold">
                {formatRelative(customer.lastOrderAt)}
              </p>
              <p className="text-[10.5px] text-text-tertiary mt-0.5">
                Last ordered {formatDateLong(customer.lastOrderAt)}
              </p>
            </MetaBlock>
          )}

          {customer.phone && (
            <MetaBlock title="Quick contact">
              <div className="space-y-2">
                <a
                  href={`tel:${customer.phone}`}
                  className="flex w-full items-center gap-2.5 rounded-xl border border-border-subtle bg-card px-3 py-2.5 hover:bg-hover transition-colors group"
                >
                  <Phone size={13} className="text-text-tertiary shrink-0 group-hover:text-text-primary transition-colors" />
                  <span className="text-[12.5px] text-text-secondary group-hover:text-text-primary truncate transition-colors">
                    {customer.phone}
                  </span>
                </a>
                {customer.email && (
                  <a
                    href={`mailto:${customer.email}`}
                    className="flex w-full items-center gap-2.5 rounded-xl border border-border-subtle bg-card px-3 py-2.5 hover:bg-hover transition-colors group"
                  >
                    <Mail size={13} className="text-text-tertiary shrink-0 group-hover:text-text-primary transition-colors" />
                    <span className="text-[12.5px] text-text-secondary group-hover:text-text-primary truncate transition-colors">
                      {customer.email}
                    </span>
                  </a>
                )}
              </div>
            </MetaBlock>
          )}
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
              {updateCustomer.isPending ? <Loader2 size={13} className="animate-spin" /> : <Save size={13} strokeWidth={2.5} />}
              Save changes
            </button>
          </div>
        </div>
      )}

      {deleteOpen && (
        <DeleteConfirm
          name={customer.fullName ?? "this customer"}
          isDeleting={deleteCustomer.isPending}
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
      <Icon size={12} strokeWidth={2} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-disabled pointer-events-none" />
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

function SmallStat({
  icon: Icon, label, value,
}: {
  icon: React.ComponentType<{ size?: number; strokeWidth?: number; className?: string }>;
  label: string; value: string;
}) {
  return (
    <div>
      <div className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-[0.18em] text-text-disabled mb-0.5">
        <Icon size={10} strokeWidth={2} />
        {label}
      </div>
      <p className="text-[14px] font-bold tabular-nums text-text-primary">{value}</p>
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

function DeleteConfirm({
  name, isDeleting, onCancel, onConfirm,
}: { name: string; isDeleting: boolean; onCancel: () => void; onConfirm: () => void }) {
  return (
    <>
      <div className="fixed inset-0 z-40 bg-black/40 backdrop-blur-[2px]" onClick={onCancel} />
      <div role="dialog" className="fixed left-1/2 top-1/2 z-50 -translate-x-1/2 -translate-y-1/2 w-[calc(100%-2rem)] max-w-md rounded-2xl border border-border-subtle bg-elevated p-6 shadow-2xl">
        <div className="flex items-center gap-3 mb-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-critical/10">
            <Trash2 size={14} className="text-critical" />
          </div>
          <h3 className="font-display text-[16px] font-extrabold text-text-primary tracking-tight">
            Delete this customer?
          </h3>
        </div>
        <p className="text-[12.5px] text-text-secondary leading-relaxed">
          <strong className="text-text-primary">{name}</strong> will be removed
          from your CRM. Their order history stays intact — only the customer
          record (notes, tags, dietary prefs) is deleted.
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
  return d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric" });
}

function formatRelative(iso?: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "—";
  const diff = Date.now() - d.getTime();
  const days = Math.floor(diff / 86_400_000);
  if (days < 1)   return "Today";
  if (days === 1) return "Yesterday";
  if (days < 30)  return `${days} days ago`;
  if (days < 365) return `${Math.floor(days / 30)} months ago`;
  return `${Math.floor(days / 365)} years ago`;
}
