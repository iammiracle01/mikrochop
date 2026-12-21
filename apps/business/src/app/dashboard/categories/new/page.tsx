// app/dashboard/categories/new/page.tsx
"use client";

/**
 * New category page — editorial single-column form with right sidebar.
 *
 * Categories are simpler than products: name, description, icon (emoji),
 * parent (for nesting), sort order, active flag. No images, no pricing.
 */

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  Plus,
  Loader2,
  ArrowLeft,
  AlertTriangle,
  Check,
  Layers3,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  useBootstrapCategories,
  useCreateCategory,
} from "@/lib/hooks/use-dashboard";

const COMMON_ICONS = [
  "🍛", "🍲", "🥘", "🍜", "🍝", "🍣", "🍱", "🍙", "🥗", "🥪",
  "🍔", "🍟", "🌭", "🍕", "🥙", "🌮", "🌯", "🥟", "🍰", "🍮",
  "🥤", "🍹", "🍸", "🍷", "🍺", "🍵", "☕", "🥛", "🧁", "🥯",
];

interface FormState {
  name: string;
  description: string;
  icon: string;
  parentId: string;
  sortOrder: string;
  isActive: boolean;
}

const INITIAL: FormState = {
  name: "",
  description: "",
  icon: "",
  parentId: "",
  sortOrder: "0",
  isActive: true,
};

export default function NewCategoryPage() {
  const router         = useRouter();
  const categories     = useBootstrapCategories() ?? [];
  const createCategory = useCreateCategory();

  const [form, setForm] = useState<FormState>(INITIAL);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const set = useCallback(
    <K extends keyof FormState>(key: K, value: FormState[K]) =>
      setForm((prev) => ({ ...prev, [key]: value })),
    [],
  );

  // Top-level only — we only support one nesting level for now
  const parentOptions = (categories as any[]).filter((c) => !c.parentId);

  const canSubmit =
    form.name.trim().length > 0 && !createCategory.isPending;

  const handleSubmit = () => {
    if (!canSubmit) return;
    setSubmitError(null);

    createCategory.mutate(
      {
        name:      form.name.trim(),
        sortOrder: form.sortOrder ? parseInt(form.sortOrder, 10) : 0,
        isActive:  form.isActive,
        ...(form.description.trim() ? { description: form.description.trim() } : {}),
        ...(form.icon ? { icon: form.icon } : {}),
        ...(form.parentId ? { parentId: form.parentId } : {}),
      } as any,
      {
        onSuccess: (result: any) => {
          const id = result?.category?.id ?? result?.id;
          router.push(id ? `/dashboard/categories/${id}` : "/dashboard/categories");
        },
        onError: (e: any) => {
          setSubmitError(e?.message ?? "Could not create category");
        },
      },
    );
  };

  const requirements = [
    { label: "Name",              ok: form.name.trim().length > 0,         required: true  },
    { label: "Icon picked",       ok: form.icon !== "",                    required: false },
    { label: "Description added", ok: form.description.trim().length > 0,  required: false },
  ];

  const parentName = parentOptions.find((c: any) => c.id === form.parentId)?.name;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 pb-32">
      <div className="flex items-center justify-between mb-7">
        <button
          type="button"
          onClick={() => router.push("/dashboard/categories")}
          className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-text-tertiary hover:text-text-primary transition-colors"
        >
          <ArrowLeft size={13} strokeWidth={2.25} />
          All categories
        </button>
      </div>

      <header className="mb-8">
        <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-text-tertiary mb-1.5">
          Structure
        </p>
        <h1 className="font-display text-[28px] sm:text-[32px] font-extrabold leading-[1.05] tracking-tight text-text-primary">
          A new category
        </h1>
        <p className="mt-2 text-[13px] text-text-secondary max-w-md leading-relaxed">
          Categories group related products together on your menu. You can
          nest one level — categories under categories.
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
                placeholder="e.g. Mains, Soups, Drinks"
                maxLength={100}
                className={inputCls}
                autoFocus
              />
              <CharCount value={form.name.length} max={100} />
            </Field>

            <Field label="Description">
              <textarea
                value={form.description}
                onChange={(e) => set("description", e.target.value)}
                placeholder="What kind of dishes belong here? Customers will read this on the menu."
                rows={3}
                className={cn(inputCls, "resize-none leading-relaxed h-auto py-2.5")}
              />
            </Field>
          </FormSection>

          <FormSection number="02" title="Icon" subtitle="A single emoji shown next to the category name.">
            <div className="flex items-center gap-3 flex-wrap">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-border-subtle bg-card text-2xl leading-none shrink-0">
                {form.icon || <Layers3 size={16} className="text-text-disabled" />}
              </div>
              <input
                type="text"
                value={form.icon}
                onChange={(e) => set("icon", e.target.value)}
                placeholder="🍛"
                maxLength={4}
                className={cn(inputCls, "max-w-32 text-center text-2xl")}
              />
              {form.icon && (
                <button
                  type="button"
                  onClick={() => set("icon", "")}
                  className="text-[11.5px] font-semibold text-text-tertiary hover:text-text-primary transition-colors"
                >
                  Clear
                </button>
              )}
            </div>

            <div className="mt-4 grid grid-cols-10 gap-2">
              {COMMON_ICONS.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => set("icon", emoji)}
                  className={cn(
                    "flex h-10 w-10 items-center justify-center rounded-lg border transition-colors text-xl leading-none",
                    form.icon === emoji
                      ? "border-text-primary/40 bg-card"
                      : "border-border-subtle bg-card hover:bg-hover",
                  )}
                >
                  {emoji}
                </button>
              ))}
            </div>
          </FormSection>

          <FormSection number="03" title="Structure" subtitle="Where this sits in your menu hierarchy.">
            <Field label="Parent category">
              <Select
                value={form.parentId}
                onChange={(v) => set("parentId", v)}
                options={[
                  { value: "", label: "Top-level (no parent)" },
                  ...parentOptions.map((c: any) => ({
                    value: c.id,
                    label: `${c.icon ? `${c.icon}  ` : ""}${c.name}`,
                  })),
                ]}
              />
              <p className="text-[11px] text-text-disabled mt-1.5">
                {form.parentId
                  ? `Will appear as a subcategory under ${parentName}.`
                  : "Will appear as a top-level category on your menu."}
              </p>
            </Field>

            <Field label="Sort order">
              <input
                type="number"
                value={form.sortOrder}
                onChange={(e) => set("sortOrder", e.target.value)}
                min={0}
                className={cn(inputCls, "max-w-32 tabular-nums")}
              />
              <p className="text-[10.5px] text-text-disabled mt-1">
                Lower numbers appear first.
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
          <SidebarBlock title="Status">
            <ToggleRow
              active={form.isActive}
              title={form.isActive ? "Active" : "Hidden"}
              description={form.isActive ? "Visible on the menu." : "Saved but hidden from customers."}
              onChange={(v) => set("isActive", v)}
            />
          </SidebarBlock>

          <SidebarBlock title="Preview">
            <div className="rounded-xl border border-border-subtle bg-card p-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sunken border border-border-subtle text-xl leading-none shrink-0">
                  {form.icon || <Layers3 size={14} className="text-text-disabled" />}
                </div>
                <div className="min-w-0">
                  <p
                    className={cn(
                      "text-[13px] font-semibold truncate",
                      form.name.trim() ? "text-text-primary" : "text-text-disabled italic",
                    )}
                  >
                    {form.name.trim() || "Category name…"}
                  </p>
                  {form.description && (
                    <p className="text-[11px] text-text-tertiary truncate mt-0.5">
                      {form.description}
                    </p>
                  )}
                </div>
              </div>
              {parentName && (
                <p className="mt-2 pt-2 border-t border-border-subtle text-[10.5px] text-text-disabled">
                  Under <span className="text-text-secondary">{parentName}</span>
                </p>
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
          {canSubmit ? "Ready to save." : "Give your category a name to create."}
        </p>
        <div className="flex items-center gap-2 ml-auto">
          <button
            type="button"
            onClick={() => router.push("/dashboard/categories")}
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
            <Loader2 size={13} className={createCategory.isPending ? "animate-spin" : "hidden"} />
            <Plus size={13} strokeWidth={2.5} className={createCategory.isPending ? "hidden" : ""} />
            Create category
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
  number, title, subtitle, children,
}: {
  number: string; title: string; subtitle?: string; children: React.ReactNode;
}) {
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
          {subtitle && (
            <p className="text-[12px] text-text-tertiary mt-1 leading-relaxed">{subtitle}</p>
          )}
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

function Select({
  value, onChange, options,
}: { value: string; onChange: (v: string) => void; options: { value: string; label: string }[] }) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={cn(inputCls, "appearance-none cursor-pointer pr-9 bg-no-repeat")}
      style={{
        backgroundImage:
          "url(\"data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 20 20'%3e%3cpath stroke='%23999' stroke-linecap='round' stroke-linejoin='round' stroke-width='1.5' d='m6 8 4 4 4-4'/%3e%3c/svg%3e\")",
        backgroundPosition: "right 0.75rem center",
        backgroundSize: "1.25rem",
      }}
    >
      {options.map((opt) => (
        <option key={opt.value} value={opt.value}>{opt.label}</option>
      ))}
    </select>
  );
}

function ToggleRow({
  active, title, description, onChange,
}: { active: boolean; title: string; description: string; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      onClick={() => onChange(!active)}
      className={cn(
        "flex items-center justify-between gap-3 w-full rounded-xl border bg-card px-4 py-3 text-left transition-colors",
        active ? "border-text-primary/30" : "border-border-subtle hover:bg-hover",
      )}
    >
      <div className="min-w-0">
        <p className="text-[12.5px] font-semibold text-text-primary">{title}</p>
        <p className="text-[11px] text-text-tertiary mt-0.5">{description}</p>
      </div>
      <span className={cn("relative h-5 w-9 rounded-full transition-colors shrink-0", active ? "bg-primary" : "bg-border-default")}>
        <span className={cn("absolute top-0.5 h-4 w-4 rounded-full bg-background transition-all", active ? "left-[18px]" : "left-0.5")} />
      </span>
    </button>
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
