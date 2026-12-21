// app/dashboard/expenses/[id]/page.tsx
"use client";

/**
 * Expense detail — single-column inline-editable.
 *
 * Expenses are flat records, so a focused single column with a sticky save
 * bar suits them. Amount is the focal field.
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
  Calendar,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { formatCurrency } from "@/lib/utils/format";
import {
  useExpense,
  useUpdateExpense,
  useDeleteExpense,
} from "@/lib/hooks/use-dashboard";

type Category =
  | "INGREDIENTS" | "UTILITIES" | "RENT" | "SALARIES" | "EQUIPMENT"
  | "MARKETING" | "MAINTENANCE" | "TRANSPORT" | "LICENSES" | "OTHER";

const CATEGORY_LABEL: Record<Category, string> = {
  INGREDIENTS: "Ingredients",
  UTILITIES:   "Utilities",
  RENT:        "Rent",
  SALARIES:    "Salaries",
  EQUIPMENT:   "Equipment",
  MARKETING:   "Marketing",
  MAINTENANCE: "Maintenance",
  TRANSPORT:   "Transport",
  LICENSES:    "Licenses",
  OTHER:       "Other",
};

const CATEGORIES = Object.keys(CATEGORY_LABEL) as Category[];

interface Expense {
  id?: string;
  category?: Category | string;
  amount?: number | string;
  currency?: string;
  description?: string | null;
  vendor?: string | null;
  reference?: string | null;
  date?: string | null;
  createdAt?: string | null;
  updatedAt?: string | null;
}

interface FormState {
  category: Category;
  amount: string;
  description: string;
  vendor: string;
  reference: string;
  date: string;
}

function isoToYMD(iso?: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "";
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function buildInitial(e: Expense): FormState {
  return {
    category:    (e.category ?? "OTHER") as Category,
    amount:      e.amount != null ? String(e.amount) : "",
    description: e.description ?? "",
    vendor:      e.vendor ?? "",
    reference:   e.reference ?? "",
    date:        isoToYMD(e.date),
  };
}

function todayYMD(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export default function ExpenseDetailPage() {
  const router    = useRouter();
  const params    = useParams();
  const expenseId = String(params?.id ?? "");

  const { data: expense, isLoading, error, refetch } = useExpense(expenseId) as {
    data:      Expense | undefined;
    isLoading: boolean;
    error:     unknown;
    refetch:   () => void;
  };

  const updateExpense = useUpdateExpense();
  const deleteExpense = useDeleteExpense();

  const [form, setForm] = useState<FormState | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    if (expense && !form) setForm(buildInitial(expense));
  }, [expense, form]);

  const initial = useMemo(() => (expense ? buildInitial(expense) : null), [expense]);

  const set = useCallback(
    <K extends keyof FormState>(key: K, value: FormState[K]) =>
      setForm((prev) => (prev ? { ...prev, [key]: value } : prev)),
    [],
  );

  const isDirty = !!(form && initial) && (
    form.category    !== initial.category    ||
    form.amount      !== initial.amount      ||
    form.description !== initial.description ||
    form.vendor      !== initial.vendor      ||
    form.reference   !== initial.reference   ||
    form.date        !== initial.date
  );

  const canSave =
    !!form && parseFloat(form.amount || "0") > 0 && !!form.date && isDirty && !updateExpense.isPending;

  const handleSave = () => {
    if (!form || !canSave) return;
    setSubmitError(null);
    updateExpense.mutate(
      {
        expenseId,
        data: {
          category:    form.category,
          amount:      parseFloat(form.amount),
          date:        form.date,
          description: form.description.trim() || undefined,
          vendor:      form.vendor.trim() || undefined,
          reference:   form.reference.trim() || undefined,
        } as any,
      } as any,
      {
        onError: (e: any) => setSubmitError(e?.message ?? "Could not save changes"),
      },
    );
  };

  const handleDelete = () =>
    deleteExpense.mutate({ expenseId } as any, {
      onSuccess: () => router.push("/dashboard/expenses"),
    });

  if (isLoading || !form) {
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-8 animate-pulse space-y-6">
        <div className="h-3 w-32 rounded bg-sunken" />
        <div className="h-9 w-48 rounded bg-sunken" />
        <div className="h-44 rounded-xl bg-sunken" />
        <div className="h-44 rounded-xl bg-sunken" />
      </div>
    );
  }

  if (error || !expense) {
    return (
      <div className="max-w-md mx-auto px-4 pt-28 text-center">
        <div className="flex h-12 w-12 mx-auto items-center justify-center rounded-full border border-border-subtle bg-card mb-5">
          <AlertTriangle size={18} className="text-text-tertiary" />
        </div>
        <p className="font-display text-[20px] font-extrabold text-text-primary tracking-tight">
          Expense not found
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
            onClick={() => router.push("/dashboard/expenses")}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border-subtle bg-card px-4 text-[12px] font-semibold text-text-secondary hover:bg-hover hover:text-text-primary transition-colors"
          >
            <ArrowLeft size={12} /> Go back
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-8 pb-32">
      <div className="flex items-center justify-between mb-7 flex-wrap gap-3">
        <button
          type="button"
          onClick={() => router.push("/dashboard/expenses")}
          className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-text-tertiary hover:text-text-primary transition-colors"
        >
          <ArrowLeft size={13} strokeWidth={2.25} />
          All expenses
        </button>

        <button
          type="button"
          onClick={() => setDeleteOpen(true)}
          className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-text-disabled hover:text-critical transition-colors"
        >
          <Trash2 size={12} strokeWidth={2.25} />
          Delete
        </button>
      </div>

      <header className="mb-8">
        <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-text-tertiary mb-1.5">
          Finance · Expense
        </p>
        <h1 className="font-display text-[32px] sm:text-[40px] font-extrabold leading-none tracking-tight text-text-primary tabular-nums">
          {formatCurrency(Number(expense.amount ?? 0))}
        </h1>
        <p className="mt-2 text-[13px] text-text-secondary">
          {CATEGORY_LABEL[(expense.category ?? "OTHER") as Category]}
          {expense.vendor && <span className="text-text-tertiary"> · {expense.vendor}</span>}
          {expense.date && (
            <span className="text-text-disabled">
              {" · "}
              {new Date(expense.date).toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
                year: "numeric",
              })}
            </span>
          )}
        </p>
      </header>

      <FormSection number="01" title="Amount & category">
        <Field label="Amount" required>
          <div className="relative">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-[15px] font-bold text-text-tertiary pointer-events-none">₦</span>
            <input
              type="number"
              value={form.amount}
              onChange={(e) => set("amount", e.target.value)}
              min={0}
              step="0.01"
              className="h-12 w-full rounded-xl border border-border-subtle bg-card pl-9 pr-3.5 text-[16px] font-bold text-text-primary tabular-nums outline-none transition-colors focus:border-text-primary/30 focus:ring-1 focus:ring-text-primary/15 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
            />
          </div>
        </Field>

        <Field label="Category" required>
          <div className="flex flex-wrap gap-1.5">
            {CATEGORIES.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => set("category", c)}
                className={cn(
                  "inline-flex h-8 items-center px-3 rounded-full text-[11.5px] font-semibold transition-colors",
                  form.category === c
                    ? "bg-primary text-primary-foreground"
                    : "bg-card border border-border-subtle text-text-secondary hover:bg-hover hover:text-text-primary",
                )}
              >
                {CATEGORY_LABEL[c]}
              </button>
            ))}
          </div>
        </Field>
      </FormSection>

      <FormSection number="02" title="Details">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Date" required>
            <div className="relative">
              <Calendar size={12} strokeWidth={2} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-disabled pointer-events-none" />
              <input
                type="date"
                value={form.date}
                onChange={(e) => set("date", e.target.value)}
                max={todayYMD()}
                className={cn(inputCls, "pl-9 tabular-nums")}
              />
            </div>
          </Field>
          <Field label="Vendor">
            <input
              type="text"
              value={form.vendor}
              onChange={(e) => set("vendor", e.target.value)}
              placeholder="Who you paid"
              className={inputCls}
            />
          </Field>
        </div>

        <Field label="Description">
          <input
            type="text"
            value={form.description}
            onChange={(e) => set("description", e.target.value)}
            placeholder="What was this for?"
            className={inputCls}
          />
        </Field>

        <Field label="Reference">
          <input
            type="text"
            value={form.reference}
            onChange={(e) => set("reference", e.target.value)}
            placeholder="Receipt no., reference ID"
            className={inputCls}
          />
        </Field>
      </FormSection>

      <FormSection number="—" title="Audit">
        <dl className="text-[12px] space-y-2.5 max-w-md">
          <AuditRow label="Recorded" value={formatDateLong(expense.createdAt)} />
          <AuditRow label="Last edit" value={formatDateLong(expense.updatedAt)} />
        </dl>
      </FormSection>

      {submitError && (
        <div className="mt-6 flex items-start gap-2 rounded-xl border border-critical/20 bg-critical/5 px-4 py-3">
          <AlertTriangle size={13} className="text-critical mt-0.5 shrink-0" />
          <p className="text-[12px] text-critical leading-relaxed">{submitError}</p>
        </div>
      )}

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
              {updateExpense.isPending ? <Loader2 size={13} className="animate-spin" /> : <Save size={13} strokeWidth={2.5} />}
              Save changes
            </button>
          </div>
        </div>
      )}

      {deleteOpen && (
        <DeleteConfirm
          amount={formatCurrency(Number(expense.amount ?? 0))}
          isDeleting={deleteExpense.isPending}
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
  number, title, children,
}: { number: string; title: string; children: React.ReactNode }) {
  return (
    <section className="border-t border-border-subtle py-8 first-of-type:border-t-0 first-of-type:pt-0">
      <header className="flex items-baseline gap-4 mb-5">
        <span className="font-display text-[28px] font-black leading-none tracking-tight text-text-primary/12 tabular-nums">
          {number}
        </span>
        <h2 className="font-display text-[18px] font-extrabold leading-tight tracking-tight text-text-primary">
          {title}
        </h2>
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

function AuditRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className="text-text-tertiary">{label}</dt>
      <dd className="text-text-primary tabular-nums">{value}</dd>
    </div>
  );
}

function DeleteConfirm({
  amount, isDeleting, onCancel, onConfirm,
}: { amount: string; isDeleting: boolean; onCancel: () => void; onConfirm: () => void }) {
  return (
    <>
      <div className="fixed inset-0 z-40 bg-black/40 backdrop-blur-[2px]" onClick={onCancel} />
      <div role="dialog" className="fixed left-1/2 top-1/2 z-50 -translate-x-1/2 -translate-y-1/2 w-[calc(100%-2rem)] max-w-md rounded-2xl border border-border-subtle bg-elevated p-6 shadow-2xl">
        <div className="flex items-center gap-3 mb-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-critical/10">
            <Trash2 size={14} className="text-critical" />
          </div>
          <h3 className="font-display text-[16px] font-extrabold text-text-primary tracking-tight">
            Delete this expense?
          </h3>
        </div>
        <p className="text-[12.5px] text-text-secondary leading-relaxed">
          The <strong className="text-text-primary tabular-nums">{amount}</strong> entry
          will be removed from your books. This affects your profit reporting for
          that period.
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
