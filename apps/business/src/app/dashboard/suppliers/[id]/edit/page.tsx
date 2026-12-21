// app/dashboard/suppliers/[id]/edit/page.tsx
"use client";

/**
 * Edit supplier — same shape as /new, pre-populated.
 */

import { useEffect, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  Save,
  Loader2,
  ArrowLeft,
  AlertTriangle,
  Check,
  Mail,
  Phone,
  MapPin,
  User,
  Trash2,
  RefreshCw,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  useSupplier,
  useUpdateSupplier,
  useDeleteSupplier,
} from "@/lib/hooks/use-dashboard";

interface Supplier {
  id?: string;
  name?: string | null;
  contactPerson?: string | null;
  email?: string | null;
  phone?: string | null;
  address?: string | null;
  paymentTerms?: string | null;
  notes?: string | null;
}

interface FormState {
  name: string;
  contactPerson: string;
  email: string;
  phone: string;
  address: string;
  paymentTerms: string;
  notes: string;
}

function buildInitial(s: Supplier): FormState {
  return {
    name:          s.name ?? "",
    contactPerson: s.contactPerson ?? "",
    email:         s.email ?? "",
    phone:         s.phone ?? "",
    address:       s.address ?? "",
    paymentTerms:  s.paymentTerms ?? "",
    notes:         s.notes ?? "",
  };
}

const PAYMENT_PRESETS = [
  "Cash on delivery", "Net 7", "Net 15", "Net 30", "Prepaid",
];

export default function EditSupplierPage() {
  const router     = useRouter();
  const params     = useParams();
  const supplierId = String(params?.id ?? "");

  const { data: supplier, isLoading, error, refetch } = useSupplier(supplierId) as {
    data:      Supplier | undefined;
    isLoading: boolean;
    error:     unknown;
    refetch:   () => void;
  };

  const updateSup = useUpdateSupplier();
  const deleteSup = useDeleteSupplier();

  const [form, setForm] = useState<FormState | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);

  useEffect(() => {
    if (supplier && !form) setForm(buildInitial(supplier));
  }, [supplier, form]);

  const set = useCallback(
    <K extends keyof FormState>(key: K, value: FormState[K]) =>
      setForm((prev) => (prev ? { ...prev, [key]: value } : prev)),
    [],
  );

  const canSubmit =
    !!form && form.name.trim().length > 0 && !updateSup.isPending;

  const handleSubmit = () => {
    if (!form || !canSubmit) return;
    setSubmitError(null);
    updateSup.mutate(
      {
        supplierId,
        data: {
          name:          form.name.trim(),
          contactPerson: form.contactPerson.trim() || null,
          email:         form.email.trim() || null,
          phone:         form.phone.trim() || null,
          address:       form.address.trim() || null,
          paymentTerms:  form.paymentTerms.trim() || null,
          notes:         form.notes.trim() || null,
        },
      } as any,
      {
        onSuccess: () => router.push(`/dashboard/suppliers/${supplierId}`),
        onError:   (e: any) =>
          setSubmitError(e?.message ?? "Could not save changes"),
      },
    );
  };

  const handleDelete = () =>
    deleteSup.mutate({ supplierId } as any, {
      onSuccess: () => router.push("/dashboard/suppliers"),
    });

  if (isLoading || !form) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 animate-pulse space-y-6">
        <div className="h-3 w-32 rounded bg-sunken" />
        <div className="h-9 w-72 rounded bg-sunken" />
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-8">
          <div className="space-y-8">
            <div className="h-44 rounded-xl bg-sunken" />
            <div className="h-44 rounded-xl bg-sunken" />
          </div>
          <div className="h-44 rounded-xl bg-sunken" />
        </div>
      </div>
    );
  }

  if (error || !supplier) {
    return (
      <div className="max-w-md mx-auto px-4 pt-28 text-center">
        <div className="flex h-12 w-12 mx-auto items-center justify-center rounded-full border border-border-subtle bg-card mb-5">
          <AlertTriangle size={18} className="text-text-tertiary" />
        </div>
        <p className="font-display text-[20px] font-extrabold text-text-primary tracking-tight">
          Couldn't load supplier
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
            onClick={() => router.push("/dashboard/suppliers")}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border-subtle bg-card px-4 text-[12px] font-semibold text-text-secondary hover:bg-hover hover:text-text-primary transition-colors"
          >
            <ArrowLeft size={12} /> Go back
          </button>
        </div>
      </div>
    );
  }

  const initials = form.name
    ? form.name
        .split(" ")
        .filter(Boolean)
        .slice(0, 2)
        .map((w) => w[0])
        .join("")
        .toUpperCase()
    : "??";

  const requirements = [
    { label: "Name",          ok: form.name.trim().length > 0, required: true },
    { label: "Contact person",ok: form.contactPerson.trim().length > 0, required: false },
    { label: "Phone or email",ok: form.phone.trim() !== "" || form.email.trim() !== "", required: false },
    { label: "Address",       ok: form.address.trim().length > 0, required: false },
    { label: "Payment terms", ok: form.paymentTerms.trim().length > 0, required: false },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 pb-32">
      <div className="flex items-center justify-between mb-7 flex-wrap gap-3">
        <button
          type="button"
          onClick={() => router.push(`/dashboard/suppliers/${supplierId}`)}
          className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-text-tertiary hover:text-text-primary transition-colors"
        >
          <ArrowLeft size={13} strokeWidth={2.25} />
          Back to supplier
        </button>

        <button
          type="button"
          onClick={() => setDeleteConfirmOpen(true)}
          className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-text-disabled hover:text-critical transition-colors"
        >
          <Trash2 size={12} strokeWidth={2.25} />
          Delete supplier
        </button>
      </div>

      <header className="mb-8">
        <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-text-tertiary mb-1.5">
          Editing
        </p>
        <h1 className="font-display text-[28px] sm:text-[32px] font-extrabold leading-[1.05] tracking-tight text-text-primary">
          {form.name || supplier.name || "Untitled supplier"}
        </h1>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-8 lg:gap-10 items-start">
        <div className="min-w-0">

          <FormSection number="01" title="Identity">
            <Field label="Business name" required>
              <input
                type="text"
                value={form.name}
                onChange={(e) => set("name", e.target.value)}
                placeholder="e.g. Olu's Fresh Produce"
                maxLength={100}
                className={inputCls}
              />
              <CharCount value={form.name.length} max={100} />
            </Field>

            <Field label="Contact person">
              <InputWithIcon icon={User}>
                <input
                  type="text"
                  value={form.contactPerson}
                  onChange={(e) => set("contactPerson", e.target.value)}
                  placeholder="Who do you call?"
                  className={cn(inputCls, "pl-9")}
                />
              </InputWithIcon>
            </Field>
          </FormSection>

          <FormSection number="02" title="Contact">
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
                    placeholder="orders@supplier.com"
                    className={cn(inputCls, "pl-9")}
                  />
                </InputWithIcon>
              </Field>
            </div>

            <Field label="Address">
              <InputWithIcon icon={MapPin}>
                <textarea
                  value={form.address}
                  onChange={(e) => set("address", e.target.value)}
                  placeholder="Street, area, city"
                  rows={2}
                  className={cn(inputCls, "pl-9 resize-none leading-relaxed h-auto py-2.5")}
                />
              </InputWithIcon>
            </Field>
          </FormSection>

          <FormSection number="03" title="Terms & notes" optional>
            <Field label="Payment terms">
              <input
                type="text"
                value={form.paymentTerms}
                onChange={(e) => set("paymentTerms", e.target.value)}
                placeholder="e.g. Net 30, COD"
                maxLength={50}
                className={inputCls}
              />
              <div className="mt-2 flex flex-wrap gap-1.5">
                {PAYMENT_PRESETS.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => set("paymentTerms", p)}
                    className={cn(
                      "inline-flex h-7 items-center px-2.5 rounded-full text-[11px] font-semibold transition-colors",
                      form.paymentTerms === p
                        ? "bg-primary text-primary-foreground"
                        : "bg-card border border-border-subtle text-text-secondary hover:bg-hover hover:text-text-primary",
                    )}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </Field>

            <Field label="Notes">
              <textarea
                value={form.notes}
                onChange={(e) => set("notes", e.target.value)}
                placeholder="Delivery days, minimum orders, alternates…"
                rows={4}
                className={cn(inputCls, "resize-none leading-relaxed h-auto py-2.5")}
              />
            </Field>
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
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-sunken border border-border-subtle text-[12px] font-bold text-text-secondary">
                  {initials}
                </div>
                <div className="min-w-0">
                  <p
                    className={cn(
                      "text-[13px] font-semibold truncate",
                      form.name.trim() ? "text-text-primary" : "text-text-disabled italic",
                    )}
                  >
                    {form.name.trim() || "Supplier name…"}
                  </p>
                  {form.contactPerson && (
                    <p className="text-[11px] text-text-tertiary truncate mt-0.5">
                      {form.contactPerson}
                    </p>
                  )}
                </div>
              </div>
              <div className="space-y-1.5 text-[11px] text-text-secondary min-h-8">
                {form.phone && (
                  <p className="flex items-center gap-1.5">
                    <Phone size={10} className="text-text-disabled" />
                    <span className="truncate">{form.phone}</span>
                  </p>
                )}
                {form.email && (
                  <p className="flex items-center gap-1.5">
                    <Mail size={10} className="text-text-disabled" />
                    <span className="truncate">{form.email}</span>
                  </p>
                )}
                {!form.phone && !form.email && (
                  <p className="text-[10.5px] text-text-disabled italic">No contact info</p>
                )}
              </div>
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
          {canSubmit ? "Ready to save changes." : "Give your supplier a name to save."}
        </p>
        <div className="flex items-center gap-2 ml-auto">
          <button
            type="button"
            onClick={() => router.push(`/dashboard/suppliers/${supplierId}`)}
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
            {updateSup.isPending ? <Loader2 size={13} className="animate-spin" /> : <Save size={13} strokeWidth={2.5} />}
            Save changes
          </button>
        </div>
      </div>

      {deleteConfirmOpen && (
        <DeleteConfirm
          name={form.name || supplier.name || "this supplier"}
          isDeleting={deleteSup.isPending}
          onCancel={() => setDeleteConfirmOpen(false)}
          onConfirm={handleDelete}
        />
      )}
    </div>
  );
}

// ─── Primitives ─────────────────────────────────────────────────────────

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

function CharCount({ value, max }: { value: number; max: number }) {
  return (
    <p className={cn("text-[10.5px] tabular-nums mt-1 text-right", value > max * 0.9 ? "text-critical" : "text-text-disabled")}>
      {value}/{max}
    </p>
  );
}

function InputWithIcon({ icon: Icon, children }: { icon: any; children: React.ReactNode }) {
  return (
    <div className="relative">
      <Icon
        size={12}
        strokeWidth={2}
        className="absolute left-3 top-3 text-text-disabled pointer-events-none"
      />
      {children}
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
            Delete this supplier?
          </h3>
        </div>
        <p className="text-[12.5px] text-text-secondary leading-relaxed">
          <strong className="text-text-primary">{name}</strong> will be removed.
          Any ingredients sourced from them will become unlinked.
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
