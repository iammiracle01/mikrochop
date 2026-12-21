// app/dashboard/ingredients/new/page.tsx
"use client";

/**
 * New ingredient — editorial 2-column form (form left, sidebar right).
 */

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  Plus,
  Loader2,
  ArrowLeft,
  AlertTriangle,
  Check,
  ChevronDown,
  Scale,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { formatCurrency } from "@/lib/utils/format";
import {
  useCreateIngredient,
  useSuppliers,
} from "@/lib/hooks/use-dashboard";
import { asArray } from "../../_components/resource-page";

const UNITS: { value: string; label: string; example: string }[] = [
  { value: "KG",      label: "Kilograms",  example: "kg"       },
  { value: "G",       label: "Grams",      example: "g"        },
  { value: "L",       label: "Litres",     example: "L"        },
  { value: "ML",      label: "Millilitres",example: "ml"       },
  { value: "UNIT",    label: "Units",      example: "units"    },
  { value: "DOZEN",   label: "Dozen",      example: "dozen"    },
  { value: "BUNCH",   label: "Bunches",    example: "bunches"  },
  { value: "SLICE",   label: "Slices",     example: "slices"   },
  { value: "PORTION", label: "Portions",   example: "portions" },
];

interface FormState {
  name: string;
  unit: string;
  currentStock: string;
  minStock: string;
  costPerUnit: string;
  supplierId: string;
}

const INITIAL: FormState = {
  name: "",
  unit: "KG",
  currentStock: "0",
  minStock: "0",
  costPerUnit: "0",
  supplierId: "",
};

export default function NewIngredientPage() {
  const router          = useRouter();
  const createIngredient = useCreateIngredient();
  const suppliersQ      = useSuppliers();
  const suppliers       = asArray<any>(suppliersQ.data);

  const [form, setForm] = useState<FormState>(INITIAL);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const set = useCallback(
    <K extends keyof FormState>(key: K, value: FormState[K]) =>
      setForm((prev) => ({ ...prev, [key]: value })),
    [],
  );

  const canSubmit = form.name.trim().length > 0 && !createIngredient.isPending;

  const handleSubmit = () => {
    if (!canSubmit) return;
    setSubmitError(null);
    createIngredient.mutate(
      {
        name:         form.name.trim(),
        unit:         form.unit,
        currentStock: form.currentStock ? parseFloat(form.currentStock) : 0,
        minStock:     form.minStock ? parseFloat(form.minStock) : 0,
        costPerUnit:  form.costPerUnit ? parseFloat(form.costPerUnit) : 0,
        ...(form.supplierId ? { supplierId: form.supplierId } : {}),
      } as any,
      {
        onSuccess: (result: any) => {
          const id = result?.ingredient?.id ?? result?.id;
          router.push(
            id
              ? `/dashboard/ingredients/${id}`
              : "/dashboard/ingredients",
          );
        },
        onError: (e: any) => {
          setSubmitError(e?.message ?? "Could not create ingredient");
        },
      },
    );
  };

  const requirements = [
    { label: "Name",                 ok: form.name.trim().length > 0,             required: true  },
    { label: "Unit selected",        ok: form.unit !== "",                        required: true  },
    { label: "Min stock set",        ok: parseFloat(form.minStock) > 0,           required: false },
    { label: "Cost per unit set",    ok: parseFloat(form.costPerUnit) > 0,        required: false },
    { label: "Supplier linked",      ok: form.supplierId !== "",                  required: false },
  ];

  const unitLabel = UNITS.find((u) => u.value === form.unit)?.example ?? "";
  const supplier = suppliers.find((s) => s.id === form.supplierId);
  const cost = parseFloat(form.costPerUnit || "0");
  const stock = parseFloat(form.currentStock || "0");
  const inventoryValue = cost * stock;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 pb-32">
      <div className="flex items-center justify-between mb-7">
        <button
          type="button"
          onClick={() => router.push("/dashboard/ingredients")}
          className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-text-tertiary hover:text-text-primary transition-colors"
        >
          <ArrowLeft size={13} strokeWidth={2.25} />
          All ingredients
        </button>
      </div>

      <header className="mb-8">
        <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-text-tertiary mb-1.5">
          Inventory
        </p>
        <h1 className="font-display text-[28px] sm:text-[32px] font-extrabold leading-[1.05] tracking-tight text-text-primary">
          A new ingredient
        </h1>
        <p className="mt-2 text-[13px] text-text-secondary max-w-md leading-relaxed">
          Track stock and cost for a raw ingredient used in your recipes. You
          can update stock levels later by recording restocks or movements.
        </p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-8 lg:gap-10 items-start">
        <div className="min-w-0">

          <FormSection number="01" title="Basics">
            <Field label="Name" required>
              <input
                type="text"
                value={form.name}
                onChange={(e) => set("name", e.target.value)}
                placeholder="e.g. Long-grain rice, Beef shoulder"
                maxLength={100}
                className={inputCls}
                autoFocus
              />
              <CharCount value={form.name.length} max={100} />
            </Field>

            <Field label="Unit of measure" required>
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                {UNITS.map((u) => {
                  const active = form.unit === u.value;
                  return (
                    <button
                      key={u.value}
                      type="button"
                      onClick={() => set("unit", u.value)}
                      className={cn(
                        "rounded-xl border px-3 py-2.5 text-left transition-colors",
                        active
                          ? "border-text-primary/30 bg-card"
                          : "border-border-subtle bg-card hover:bg-hover",
                      )}
                    >
                      <p className="text-[12.5px] font-semibold text-text-primary">
                        {u.example}
                      </p>
                      <p className="text-[10px] text-text-tertiary mt-0.5 truncate">
                        {u.label}
                      </p>
                    </button>
                  );
                })}
              </div>
              <p className="text-[11px] text-text-disabled mt-2">
                How you measure this ingredient. Recipes will reference the same unit.
              </p>
            </Field>
          </FormSection>

          <FormSection number="02" title="Stock" subtitle="Current quantity on hand and the level at which to restock.">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Current stock">
                <UnitInput
                  value={form.currentStock}
                  onChange={(v) => set("currentStock", v)}
                  unit={unitLabel}
                />
              </Field>
              <Field label="Minimum (reorder at)">
                <UnitInput
                  value={form.minStock}
                  onChange={(v) => set("minStock", v)}
                  unit={unitLabel}
                />
                <p className="text-[10.5px] text-text-disabled mt-1">
                  Triggers the low-stock alert.
                </p>
              </Field>
            </div>
          </FormSection>

          <FormSection number="03" title="Cost & supplier" optional>
            <Field label="Cost per unit">
              <PriceInput
                value={form.costPerUnit}
                onChange={(v) => set("costPerUnit", v)}
                trailing={unitLabel ? `/ ${unitLabel}` : undefined}
              />
              <p className="text-[10.5px] text-text-disabled mt-1">
                Used to calculate per-product cost and margins.
              </p>
            </Field>

            <Field label="Supplier">
              <Select
                value={form.supplierId}
                onChange={(v) => set("supplierId", v)}
                options={[
                  { value: "", label: "No supplier" },
                  ...suppliers.map((s: any) => ({ value: s.id, label: s.name ?? "Unnamed" })),
                ]}
              />
              <p className="text-[11px] text-text-disabled mt-1.5">
                Optional. Manage suppliers in{" "}
                <button
                  type="button"
                  onClick={() => router.push("/dashboard/suppliers")}
                  className="underline underline-offset-2 hover:text-text-primary"
                >
                  Suppliers
                </button>
                .
              </p>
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
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sunken border border-border-subtle shrink-0">
                  <Scale size={15} className="text-text-tertiary" />
                </div>
                <div className="min-w-0">
                  <p
                    className={cn(
                      "text-[13px] font-semibold truncate",
                      form.name.trim() ? "text-text-primary" : "text-text-disabled italic",
                    )}
                  >
                    {form.name.trim() || "Ingredient name…"}
                  </p>
                  <p className="text-[10.5px] text-text-tertiary mt-0.5">
                    Tracked in {unitLabel || "units"}
                  </p>
                </div>
              </div>
              <div className="mt-3 pt-3 border-t border-border-subtle space-y-1.5 text-[11px]">
                <PreviewRow label="Stock" value={`${form.currentStock || "0"} ${unitLabel || ""}`.trim()} />
                <PreviewRow label="Min" value={`${form.minStock || "0"} ${unitLabel || ""}`.trim()} />
                <PreviewRow
                  label="Cost"
                  value={cost > 0 ? `${formatCurrency(cost)} / ${unitLabel || "unit"}` : "—"}
                />
                {supplier && <PreviewRow label="From" value={supplier.name} />}
              </div>
            </div>
            {inventoryValue > 0 && (
              <p className="text-[10.5px] text-text-disabled mt-2">
                Inventory value:{" "}
                <span className="font-semibold text-text-secondary tabular-nums">
                  {formatCurrency(inventoryValue)}
                </span>
              </p>
            )}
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
          {canSubmit ? "Ready to save." : "Give your ingredient a name to create."}
        </p>
        <div className="flex items-center gap-2 ml-auto">
          <button
            type="button"
            onClick={() => router.push("/dashboard/ingredients")}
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
            {createIngredient.isPending ? (
              <Loader2 size={13} className="animate-spin" />
            ) : (
              <Plus size={13} strokeWidth={2.5} />
            )}
            Create ingredient
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Primitives ─────────────────────────────────────────────────────────────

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

function PriceInput({ value, onChange, trailing }: { value: string; onChange: (v: string) => void; trailing?: string }) {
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

function UnitInput({ value, onChange, unit }: { value: string; onChange: (v: string) => void; unit: string }) {
  return (
    <div className="relative">
      <input
        type="number"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        min={0}
        className={cn(inputCls, "pr-14 tabular-nums [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none")}
      />
      <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[11px] font-medium text-text-disabled pointer-events-none">
        {unit}
      </span>
    </div>
  );
}

function Select({ value, onChange, options }: { value: string; onChange: (v: string) => void; options: { value: string; label: string }[] }) {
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
      <span className="text-text-primary tabular-nums truncate text-right">{value}</span>
    </div>
  );
}
