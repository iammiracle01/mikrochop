// app/dashboard/categories/[id]/page.tsx
"use client";

/**
 * Category detail — editorial 3-column layout.
 *
 * Left   : icon + description card (sticky)
 * Middle : products in this category, child categories
 * Right  : meta sidebar (status, sort order, audit)
 */

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  Pencil,
  AlertTriangle,
  ArrowLeft,
  Trash2,
  Eye,
  EyeOff,
  Loader2,
  Layers3,
  Package,
  ChevronRight,
  RefreshCw,
  Plus,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { formatCurrency } from "@/lib/utils/format";
import {
  useCategory,
  useDeleteCategory,
  useUpdateCategory,
  useBootstrapCategories,
  useProducts,
} from "@/lib/hooks/use-dashboard";

import type {
  Category,
  CategoryChild,
} from "../_components/category-primitives";
import { asArray } from "../../_components/resource-page";

export default function CategoryDetailPage() {
  const router     = useRouter();
  const params     = useParams();
  const categoryId = String(params?.id ?? "");

  const { data: category, isLoading, error, refetch } = useCategory(categoryId) as {
    data:      Category | undefined;
    isLoading: boolean;
    error:     unknown;
    refetch:   () => void;
  };

  const allCategories = useBootstrapCategories() ?? [];
  const productsQuery = useProducts({ limit: 200 });

  const deleteCategory = useDeleteCategory();
  const updateCategory = useUpdateCategory();

  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6 animate-pulse">
        <div className="h-3 w-32 rounded bg-sunken" />
        <div className="h-9 w-72 rounded bg-sunken" />
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,300px)_minmax(0,1fr)_minmax(0,280px)] gap-8">
          <div className="aspect-square rounded-2xl bg-sunken" />
          <div className="space-y-3">
            <div className="h-3 w-48 rounded bg-sunken" />
            <div className="h-32 rounded-xl bg-sunken" />
          </div>
          <div className="space-y-3">
            <div className="h-3 w-32 rounded bg-sunken" />
            <div className="h-32 rounded-xl bg-sunken" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !category || !category.id) {
    return (
      <div className="max-w-md mx-auto px-4 pt-28 text-center">
        <div className="flex h-12 w-12 mx-auto items-center justify-center rounded-full border border-border-subtle bg-card mb-5">
          <AlertTriangle size={18} className="text-text-tertiary" />
        </div>
        <p className="font-display text-[20px] font-extrabold text-text-primary tracking-tight">
          Category not found
        </p>
        <p className="text-[12.5px] text-text-tertiary mt-2 max-w-xs mx-auto">
          This category may have been removed.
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

  // ── Derived ─────────────────────────────────────────────────────────────
  const cid = category.id;
  const active = category.isActive !== false;

  const children: CategoryChild[] = ([...(category.children ?? [])] as CategoryChild[]).sort(
    (a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0),
  );

  // useProducts returns a wrapper shape — asArray peels off the data array
  // regardless of whether the backend returned { data, meta }, { items }, etc.
  const products = asArray<any>(productsQuery.data);
  const inCategoryProducts = products.filter(
    (p) =>
      (p.category?.id ?? p.categoryId) === cid ||
      children.some((c) => (p.category?.id ?? p.categoryId) === c.id),
  );

  const directProductCount = products.filter(
    (p) => (p.category?.id ?? p.categoryId) === cid,
  ).length;

  const childProductCount = children.reduce(
    (sum, c) => sum + Number(c._count?.products ?? 0),
    0,
  );

  // Parent (if any) — categoryId is one level up
  const parent = (allCategories as any[]).find(
    (c) => c.id === (category as any).parentId,
  );

  // ── Handlers ───────────────────────────────────────────────────────────
  const handleToggleActive = () =>
    updateCategory.mutate({
      categoryId: cid,
      data: { isActive: !active },
    } as any);

  const handleDelete = () =>
    deleteCategory.mutate(cid as any, {
      onSuccess: () => router.push("/dashboard/categories"),
    });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 pb-16">
      {/* Top: back + actions */}
      <div className="flex items-center justify-between mb-7 flex-wrap gap-3">
        <button
          type="button"
          onClick={() => router.push("/dashboard/categories")}
          className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-text-tertiary hover:text-text-primary transition-colors"
        >
          <ArrowLeft size={13} strokeWidth={2.25} />
          All categories
        </button>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleToggleActive}
            disabled={updateCategory.isPending}
            title={active ? "Hide category" : "Show category"}
            className={cn(
              "flex h-9 w-9 items-center justify-center rounded-full transition-colors disabled:opacity-50",
              active ? "text-text-primary hover:bg-hover" : "text-text-disabled hover:text-text-primary hover:bg-hover",
            )}
          >
            {updateCategory.isPending ? (
              <Loader2 size={13} className="animate-spin" />
            ) : active ? (
              <Eye size={13} strokeWidth={2} />
            ) : (
              <EyeOff size={13} strokeWidth={2} />
            )}
          </button>
          <button
            type="button"
            onClick={() => setDeleteConfirmOpen(true)}
            title="Delete"
            className="flex h-9 w-9 items-center justify-center rounded-full text-text-disabled hover:text-critical hover:bg-critical/10 transition-colors"
          >
            <Trash2 size={13} strokeWidth={2} />
          </button>
          <div className="h-5 w-px bg-border-subtle mx-1.5" />
          <button
            type="button"
            onClick={() => router.push(`/dashboard/categories/${cid}/edit`)}
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-growth px-4 text-[12px] font-semibold text-growth-foreground shadow-[0_1px_3px_-1px_rgba(0,0,0,0.25),inset_0_1px_0_rgba(255,255,255,0.08)] hover:bg-growth/90 transition-colors"
          >
            <Pencil size={12} strokeWidth={2.25} />
            Edit
          </button>
        </div>
      </div>

      <header className="mb-8 max-w-3xl">
        <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-text-tertiary mb-1.5">
          Structure
          {parent && (
            <>
              {" · "}
              <button
                type="button"
                onClick={() => router.push(`/dashboard/categories/${parent.id}`)}
                className="lowercase tracking-normal hover:text-text-primary transition-colors"
              >
                {parent.name}
              </button>
            </>
          )}
        </p>
        <div className="flex items-baseline gap-3 flex-wrap">
          {category.icon && (
            <span className="text-[32px] leading-none">{category.icon}</span>
          )}
          <h1
            className={cn(
              "font-display text-[28px] sm:text-[34px] font-extrabold leading-[1.05] tracking-tight",
              active ? "text-text-primary" : "text-text-disabled",
            )}
          >
            {category.name ?? "Untitled category"}
          </h1>
          {!active && (
            <span className="inline-flex items-center gap-1 rounded-full bg-card border border-border-subtle px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-text-tertiary">
              Hidden
            </span>
          )}
        </div>
        {category.description && (
          <p className="mt-3 text-[14px] text-text-secondary leading-relaxed">
            {category.description}
          </p>
        )}
      </header>

      {/* ── 3-COLUMN BODY ──────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,300px)_minmax(0,1fr)_minmax(0,260px)] gap-8 items-start">

        {/* LEFT: counts panel */}
        <aside className="lg:sticky lg:top-20 space-y-5">
          <div className="rounded-2xl border border-border-subtle bg-card overflow-hidden">
            <div className="aspect-square bg-sunken flex items-center justify-center">
              <span className="text-[88px] leading-none select-none">
                {category.icon ?? "🗂️"}
              </span>
            </div>
            <div className="px-4 py-4 border-t border-border-subtle">
              <p className="text-[10.5px] font-bold uppercase tracking-[0.18em] text-text-disabled">
                Slug
              </p>
              <p className="text-[12px] font-mono text-text-secondary mt-1 break-all">
                /{category.slug ?? cid}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() =>
              router.push(`/dashboard/products/new?category=${cid}`)
            }
            className="w-full inline-flex h-10 items-center justify-center gap-1.5 rounded-full border border-border-subtle bg-card px-4 text-[12px] font-semibold text-text-secondary hover:bg-hover hover:text-text-primary transition-colors"
          >
            <Plus size={12} strokeWidth={2.5} />
            Add product to this category
          </button>
        </aside>

        {/* MIDDLE: child categories + products */}
        <div className="min-w-0 space-y-10">

          {/* Child categories */}
          {children.length > 0 && (
            <Section number="01" title="Subcategories" count={children.length}>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {children.map((c) => {
                  const cActive = c.isActive !== false;
                  const cProducts = Number(c._count?.products ?? 0);
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => router.push(`/dashboard/categories/${c.id}`)}
                      className={cn(
                        "group flex items-center gap-3 rounded-xl border border-border-subtle bg-card px-3.5 py-3 text-left transition-colors hover:bg-hover hover:border-text-primary/15",
                        !cActive && "opacity-60",
                      )}
                    >
                      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-sunken text-lg leading-none shrink-0">
                        {c.icon ?? "📁"}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-[12.5px] font-semibold text-text-primary truncate">
                          {c.name}
                        </p>
                        <p className="text-[10.5px] text-text-disabled mt-0.5">
                          {cProducts} {cProducts === 1 ? "product" : "products"}
                          {!cActive && " · hidden"}
                        </p>
                      </div>
                      <ChevronRight
                        size={12}
                        className="text-text-disabled group-hover:text-text-primary transition-colors"
                      />
                    </button>
                  );
                })}
              </div>
            </Section>
          )}

          {/* Products */}
          <Section
            number={children.length > 0 ? "02" : "01"}
            title="Products in this category"
            count={inCategoryProducts.length}
            subtitle={
              childProductCount > 0
                ? `${directProductCount} direct · ${childProductCount} via subcategories`
                : undefined
            }
          >
            {productsQuery.isLoading ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 animate-pulse">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div
                    key={i}
                    className="aspect-square rounded-xl bg-sunken"
                  />
                ))}
              </div>
            ) : inCategoryProducts.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border-subtle bg-card/40 px-4 py-10 text-center">
                <p className="font-display text-[14px] font-bold text-text-primary tracking-tight">
                  No products yet
                </p>
                <p className="text-[11.5px] text-text-tertiary mt-1.5">
                  Add a product to this category to start selling.
                </p>
                <button
                  type="button"
                  onClick={() =>
                    router.push(`/dashboard/products/new?category=${cid}`)
                  }
                  className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-full bg-growth px-4 text-[12px] font-semibold text-growth-foreground hover:bg-growth/90 transition-colors"
                >
                  <Plus size={12} strokeWidth={2.5} />
                  Add product
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {inCategoryProducts.slice(0, 12).map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => router.push(`/dashboard/products/${p.id}`)}
                    className="group overflow-hidden rounded-xl border border-border-subtle bg-card text-left transition-colors hover:border-text-primary/15"
                  >
                    <div className="aspect-square bg-sunken overflow-hidden">
                      {p.images?.[0]?.url || p.imageUrl ? (
                        <img
                          src={p.images?.[0]?.url ?? p.imageUrl}
                          alt=""
                          className="h-full w-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                        />
                      ) : (
                        <div className="h-full w-full flex items-center justify-center text-text-disabled">
                          <Package size={18} strokeWidth={1.5} />
                        </div>
                      )}
                    </div>
                    <div className="px-3 py-2.5 space-y-0.5">
                      <p className="text-[12px] font-semibold text-text-primary truncate">
                        {p.name}
                      </p>
                      <p className="text-[11px] font-bold tabular-nums text-text-primary">
                        {formatCurrency(Number(p.price ?? 0))}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            )}
            {inCategoryProducts.length > 12 && (
              <button
                type="button"
                onClick={() => router.push(`/dashboard/products?category=${cid}`)}
                className="mt-4 inline-flex items-center gap-1.5 text-[12px] font-semibold text-text-tertiary hover:text-text-primary transition-colors"
              >
                Show all {inCategoryProducts.length} products
                <ChevronRight size={12} />
              </button>
            )}
          </Section>

          {/* Audit */}
          <Section number="—" title="Audit" subtitle="When this category was last touched.">
            <dl className="text-[12px] space-y-2.5 max-w-md">
              <AuditRow label="Created" value={formatDateLong((category as any).createdAt)} />
              <AuditRow label="Last edit" value={formatDateLong((category as any).updatedAt)} />
              <AuditRow label="Sort order" value={String(category.sortOrder ?? 0)} />
              {parent && <AuditRow label="Parent" value={parent.name} />}
            </dl>
          </Section>
        </div>

        {/* RIGHT: meta sidebar */}
        <aside className="lg:sticky lg:top-20 space-y-5">
          <MetaBlock title="Status">
            <div className="flex items-center gap-2 rounded-xl border border-border-subtle bg-card px-3 py-2.5">
              <span
                className={cn(
                  "h-1.5 w-1.5 rounded-full shrink-0",
                  active ? "bg-growth" : "bg-text-disabled",
                )}
              />
              <span className="text-[12.5px] font-semibold text-text-primary">
                {active ? "Active" : "Hidden"}
              </span>
            </div>
            <p className="text-[10.5px] text-text-tertiary mt-2">
              {active
                ? "Visible to customers on the menu."
                : "Saved but hidden from customers."}
            </p>
          </MetaBlock>

          <MetaBlock title="Tally">
            <dl className="space-y-2 text-[12px]">
              <SpecRow icon={Package} label="Direct products" value={String(directProductCount)} />
              <SpecRow icon={Package} label="Via subs" value={String(childProductCount)} />
              <SpecRow icon={Layers3} label="Subcategories" value={String(children.length)} />
              <SpecRow icon={Layers3} label="Sort order" value={String(category.sortOrder ?? 0)} />
            </dl>
          </MetaBlock>
        </aside>
      </div>

      {deleteConfirmOpen && (
        <DeleteConfirm
          name={category.name ?? "this category"}
          productCount={directProductCount + childProductCount}
          isDeleting={deleteCategory.isPending}
          onCancel={() => setDeleteConfirmOpen(false)}
          onConfirm={handleDelete}
        />
      )}
    </div>
  );
}

// ─── Primitives ─────────────────────────────────────────────────────────────

function Section({
  number, title, count, subtitle, children,
}: {
  number: string; title: string; count?: number; subtitle?: string; children: React.ReactNode;
}) {
  return (
    <section>
      <header className="flex items-baseline gap-4 mb-4">
        <span className="font-display text-[28px] font-black leading-none tracking-tight text-text-primary/12 tabular-nums">
          {number}
        </span>
        <div className="flex-1 min-w-0">
          <div className="flex items-baseline gap-2">
            <h2 className="font-display text-[16px] font-extrabold leading-tight tracking-tight text-text-primary">
              {title}
            </h2>
            {count !== undefined && (
              <span className="text-[11px] font-bold tabular-nums text-text-disabled">{count}</span>
            )}
          </div>
          {subtitle && <p className="text-[11.5px] text-text-tertiary mt-1">{subtitle}</p>}
        </div>
      </header>
      {children}
    </section>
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
      <span className="ml-auto text-text-primary tabular-nums">{value}</span>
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
  name, productCount, isDeleting, onCancel, onConfirm,
}: {
  name: string; productCount: number; isDeleting: boolean; onCancel: () => void; onConfirm: () => void;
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
          <strong className="text-text-primary">{name}</strong> will be removed.{" "}
          {productCount > 0 ? (
            <>
              The <strong className="text-text-primary tabular-nums">{productCount}</strong>{" "}
              {productCount === 1 ? "product" : "products"} in it will become
              uncategorised — they won't be deleted.
            </>
          ) : (
            "No products are in this category yet."
          )}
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

function formatDateLong(iso?: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric" });
}
