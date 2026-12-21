// app/dashboard/categories/[id]/edit/page.tsx
"use client";

/**
 * Edit category — same shape as /categories/new with pre-populated state.
 */

import { useEffect, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  Save,
  Loader2,
  ArrowLeft,
  AlertTriangle,
  Check,
  Layers3,
  Trash2,
  RefreshCw,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  useBootstrapCategories,
  useCategory,
  useUpdateCategory,
  useDeleteCategory,
} from "@/lib/hooks/use-dashboard";
import type { Category } from "../../_components/category-primitives";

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

function buildInitial(c: Category): FormState {
  return {
    name:        c.name ?? "",
    description: c.description ?? "",
    icon:        c.icon ?? "",
    parentId:    (c as any).parentId ?? "",
    sortOrder:   c.sortOrder != null ? String(c.sortOrder) : "0",
    isActive:    c.isActive !== false,
  };
}

export default function EditCategoryPage() {
  const router     = useRouter();
  const params     = useParams();
  const categoryId = String(params?.id ?? "");

  const { data: category, isLoading, error, refetch } = useCategory(categoryId) as {
    data:      Category | undefined;
    isLoading: boolean;
    error:     unknown;
    refetch:   () => void;
  };

  const categories     = useBootstrapCategories() ?? [];
  const updateCategory = useUpdateCategory();
  const deleteCategory = useDeleteCategory();

  const [form, setForm] = useState<FormState | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);

  useEffect(() => {
    if (category && !form) setForm(buildInitial(category));
  }, [category, form]);

  const set = useCallback(
    <K extends keyof FormState>(key: K, value: FormState[K]) =>
      setForm((prev) => (prev ? { ...prev, [key]: value } : prev)),
    [],
  );

  // Top-level + not this category (a category can't be its own parent)
  const parentOptions = (categories as any[]).filter(
    (c) => !c.parentId && c.id !== categoryId,
  );

  const canSubmit =
    !!form &&
    form.name.trim().length > 0 &&
    !updateCategory.isPending;

  const handleSubmit = () => {
    if (!form || !canSubmit) return;
    setSubmitError(null);

    updateCategory.mutate(
      {
        categoryId,
        data: {
          name:        form.name.trim(),
          sortOrder:   form.sortOrder ? parseInt(form.sortOrder, 10) : 0,
          isActive:    form.isActive,
          description: form.description.trim(),
          icon:        form.icon || null,
          parentId:    form.parentId || null,
        },
      } as any,
      {
        onSuccess: () => {
          router.push(`/dashboard/categories/${categoryId}`);
        },
        onError: (e: any) => {
          setSubmitError(e?.message ?? "Could not save changes");
        },
      },
    );
  };

  const handleDelete = () =>
    deleteCategory.mutate(categoryId as any, {
      onSuccess: () => router.push("/dashboard/categories"),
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

  if (error || !category) {
    return (
      <div className="max-w-md mx-auto px-4 pt-28 text-center">
        <div className="flex h-12 w-12 mx-auto items-center justify-center rounded-full border border-border-subtle bg-card mb-5">
          <AlertTriangle size={18} className="text-text-tertiary" />
        </div>
        <p className="font-display text-[20px] font-extrabold text-text-primary tracking-tight">
          Couldn't load category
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
            onClick={() => router.push("/dashboard/categories")}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border-subtle bg-card px-4 text-[12px] font-semibold text-text-secondary hover:bg-hover hover:text-text-primary transition-colors"
          >
            <ArrowLeft size={12} /> Go back
          </button>
        </div>
      </div>
    );
  }

  const requirements = [
    { label: "Name",              ok: form.name.trim().length > 0,         required: true  },
    { label: "Icon picked",       ok: form.icon !== "",                    required: false },
    { label: "Description added", ok: form.description.trim().length > 0,  required: false },
  ];
  const parentName = parentOptions.find((c: any) => c.id === form.parentId)?.name;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 pb-32">
      <div className="flex items-center justify-between mb-7 flex-wrap gap-3">
        <button
          type="button"
          onClick={() => router.push(`/dashboard/categories/${categoryId}`)}
          className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-text-tertiary hover:text-text-primary transition-colors"
        >
          <ArrowLeft size={13} strokeWidth={2.25} />
          Back to category
        </button>

        <button
          type="button"
          onClick={() => setDeleteConfirmOpen(true)}
          className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-text-disabled hover:text-critical transition-colors"
        >
          <Trash2 size={12} strokeWidth={2.25} />
          Delete category
        </button>
      </div>

      <header className="mb-8">
        <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-text-tertiary mb-1.5">
          Editing
        </p>
        <div className="flex items-baseline gap-3">
          {form.icon && <span className="text-[28px] leading-none">{form.icon}</span>}
          <h1 className="font-display text-[28px] sm:text-[32px] font-extrabold leading-[1.05] tracking-tight text-text-primary">
            {form.name || category.name || "Untitled category"}
          </h1>
        </div>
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
              />
              <CharCount value={form.name.length} max={100} />
            </Field>

            <Field label="Description">
              <textarea
                value={form.description}
                onChange={(e) => set("description", e.target.value)}
                rows={3}
                placeholder="What kind of dishes belong here?"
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
                  ? `Subcategory under ${parentName}.`
                  : "Top-level category on the menu."}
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
                    <p className="text-[11px] text-text-tertiary truncate mt-0.5">{form.description}</p>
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
          {canSubmit ? "Ready to save changes." : "Give your category a name to save."}
        </p>
        <div className="flex items-center gap-2 ml-auto">
          <button
            type="button"
            onClick={() => router.push(`/dashboard/categories/${categoryId}`)}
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
            {updateCategory.isPending ? <Loader2 size={13} className="animate-spin" /> : <Save size={13} strokeWidth={2.5} />}
            Save changes
          </button>
        </div>
      </div>

      {deleteConfirmOpen && (
        <DeleteConfirm
          name={form.name || category.name || "this category"}
          isDeleting={deleteCategory.isPending}
          onCancel={() => setDeleteConfirmOpen(false)}
          onConfirm={handleDelete}
        />
      )}
    </div>
  );
}

// ─── Primitives (same as /new) ──────────────────────────────────────────────

const inputCls =
  "h-10 w-full rounded-xl border border-border-subtle bg-card px-3.5 text-[13px] text-text-primary placeholder:text-text-disabled outline-none transition-colors focus:border-text-primary/30 focus:ring-1 focus:ring-text-primary/15";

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

function DeleteConfirm({
  name, isDeleting, onCancel, onConfirm,
}: {
  name: string; isDeleting: boolean; onCancel: () => void; onConfirm: () => void;
}) {
  return (
    <>
      <div className="fixed inset-0 z-40 bg-black/40 backdrop-blur-[2px]" onClick={onCancel} />
      <div role="dialog" className="fixed left-1/2 top-1/2 z-50 -translate-x-1/2 -translate-y-1/2 w-[calc(100%-2rem)] max-w-md rounded-2xl border border-border-subtle bg-elevated p-6 shadow-2xl">
        <div className="flex items-center gap-3 mb-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-critical/10">
            <Trash2 size={14} className="text-critical" />
          </div>
          <h3 className="font-display text-[16px] font-extrabold text-text-primary tracking-tight">Delete this category?</h3>
        </div>
        <p className="text-[12.5px] text-text-secondary leading-relaxed">
          <strong className="text-text-primary">{name}</strong> will be removed. Any
          products in it will become uncategorised — they won't be deleted.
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
            Delete category
          </button>
        </div>
      </div>
    </>
  );
}
