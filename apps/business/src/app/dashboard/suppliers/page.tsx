// app/dashboard/suppliers/page.tsx
"use client";

/**
 * Suppliers listing — editorial card grid.
 *
 * Small dataset (most vendors have 5-30 suppliers), so a grid of contact
 * cards reads better than a dense table. Each card surfaces: name, contact
 * person, key contact method (phone or email), and how many ingredients
 * are sourced from them.
 */

import { useMemo, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  Plus,
  Search,
  X,
  Truck,
  Mail,
  Phone,
  MapPin,
  ChevronRight,
  Boxes,
  AlertTriangle,
  Trash2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  useSuppliers,
  useIngredients,
  useDeleteSupplier,
} from "@/lib/hooks/use-dashboard";
import { asArray } from "../_components/resource-page";

interface Supplier {
  id?: string;
  name?: string | null;
  contactPerson?: string | null;
  email?: string | null;
  phone?: string | null;
  address?: string | null;
  paymentTerms?: string | null;
  notes?: string | null;
  createdAt?: string | null;
}

interface Ingredient {
  id?: string;
  supplier?: { id?: string };
  supplierId?: string | null;
}

export default function SuppliersPage() {
  const router        = useRouter();
  const suppliersQ    = useSuppliers();
  const ingredientsQ  = useIngredients({ limit: 200 } as any);
  const deleteSup     = useDeleteSupplier();

  const suppliers   = asArray<Supplier>(suppliersQ.data);
  const ingredients = asArray<Ingredient>(ingredientsQ.data);

  const [search, setSearch] = useState("");

  // Count ingredients per supplier
  const ingredientCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const i of ingredients) {
      const sid = i.supplier?.id ?? i.supplierId;
      if (sid) map.set(sid, (map.get(sid) ?? 0) + 1);
    }
    return map;
  }, [ingredients]);

  const orphanedIngredientCount = useMemo(
    () => ingredients.filter((i) => !(i.supplier?.id ?? i.supplierId)).length,
    [ingredients],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return suppliers;
    return suppliers.filter((s) =>
      [s.name ?? "", s.contactPerson ?? "", s.email ?? "", s.phone ?? ""]
        .join(" ")
        .toLowerCase()
        .includes(q),
    );
  }, [suppliers, search]);

  const navigate = useCallback(
    (id?: string) => id && router.push(`/dashboard/suppliers/${id}`),
    [router],
  );

  const handleDelete = (s: Supplier) => {
    if (!s.id) return;
    const n = ingredientCounts.get(s.id) ?? 0;
    const note = n > 0
      ? ` ${n} ingredient${n === 1 ? "" : "s"} sourced from this supplier will become unlinked.`
      : "";
    if (!confirm(`Delete supplier "${s.name}"?${note}`)) return;
    deleteSup.mutate({ supplierId: s.id });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-7 pb-12">
      <header className="flex flex-wrap items-start justify-between gap-4 mb-5">
        <p className="text-[13px] text-text-secondary max-w-md leading-relaxed">
          Vendors you buy ingredients from. Link a supplier to an ingredient so
          you know where to order from when stock runs low.
        </p>
        <button
          type="button"
          onClick={() => router.push("/dashboard/suppliers/new")}
          className="inline-flex h-10 items-center gap-2 rounded-full bg-growth px-5 text-[12.5px] font-semibold text-growth-foreground shadow-[0_1px_3px_-1px_rgba(0,0,0,0.25),inset_0_1px_0_rgba(255,255,255,0.08)] hover:bg-growth/90 transition-colors"
        >
          <Plus size={14} strokeWidth={2.5} />
          New supplier
        </button>
      </header>

      {/* Unlinked ingredients banner */}
      {orphanedIngredientCount > 0 && (
        <button
          type="button"
          onClick={() => router.push("/dashboard/ingredients")}
          className="group flex w-full items-center gap-3 rounded-xl border border-border-subtle bg-card px-4 py-3 mb-5 text-left hover:border-text-primary/20 hover:bg-hover transition-colors"
        >
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-critical/10">
            <AlertTriangle size={13} className="text-critical" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[12.5px] font-semibold text-text-primary">
              <span className="tabular-nums">{orphanedIngredientCount}</span>{" "}
              {orphanedIngredientCount === 1 ? "ingredient has" : "ingredients have"} no supplier
            </p>
            <p className="text-[11px] text-text-tertiary">
              You won't know who to order from when these run low.
            </p>
          </div>
          <span className="text-[11.5px] font-semibold text-text-tertiary group-hover:text-text-primary transition-colors flex items-center gap-1">
            Fix in Ingredients
            <ChevronRight size={12} className="transition-transform group-hover:translate-x-0.5" />
          </span>
        </button>
      )}

      {/* Toolbar */}
      <div className="flex items-center gap-2 mb-4">
        <div className="relative flex-1 min-w-50">
          <Search
            size={13}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-text-disabled pointer-events-none"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search suppliers, contact people…"
            className="h-9 w-full rounded-full border border-border-subtle bg-card pl-9 pr-9 text-[13px] text-text-primary placeholder:text-text-disabled outline-none transition-colors focus:border-text-primary/30 focus:ring-1 focus:ring-text-primary/15"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-text-disabled hover:text-text-primary"
            >
              <X size={13} />
            </button>
          )}
        </div>
        <span className="text-[11px] text-text-disabled tabular-nums hidden sm:block">
          {filtered.length === suppliers.length
            ? `${suppliers.length} ${suppliers.length === 1 ? "supplier" : "suppliers"}`
            : `${filtered.length} of ${suppliers.length}`}
        </span>
      </div>

      {suppliersQ.isLoading ? (
        <SupplierGridSkeleton />
      ) : filtered.length === 0 ? (
        <EmptyState
          hasSearch={search.trim() !== ""}
          totalSuppliers={suppliers.length}
          onClear={() => setSearch("")}
          onAddNew={() => router.push("/dashboard/suppliers/new")}
        />
      ) : (
        <div className="grid gap-3 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((s) => (
            <SupplierCard
              key={s.id}
              supplier={s}
              ingredientCount={ingredientCounts.get(s.id ?? "") ?? 0}
              onClick={() => navigate(s.id)}
              onDelete={() => handleDelete(s)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Card ─────────────────────────────────────────────────────────────────

function SupplierCard({
  supplier,
  ingredientCount,
  onClick,
  onDelete,
}: {
  supplier:        Supplier;
  ingredientCount: number;
  onClick:         () => void;
  onDelete:        () => void;
}) {
  const initials = supplier.name
    ? supplier.name
        .split(" ")
        .filter(Boolean)
        .slice(0, 2)
        .map((w) => w[0])
        .join("")
        .toUpperCase()
    : "??";

  return (
    <article
      onClick={onClick}
      className="group relative rounded-xl border border-border-subtle bg-card p-4 cursor-pointer transition-colors hover:bg-hover hover:border-text-primary/15"
    >
      {/* Delete on hover */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onDelete();
        }}
        title="Delete"
        className="absolute right-3 top-3 flex h-7 w-7 items-center justify-center rounded-full text-text-disabled hover:text-critical hover:bg-critical/10 opacity-0 group-hover:opacity-100 transition-opacity"
      >
        <Trash2 size={12} strokeWidth={2} />
      </button>

      {/* Header: avatar + name + contact person */}
      <div className="flex items-center gap-3 mb-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-sunken border border-border-subtle text-[12px] font-bold text-text-secondary">
          {initials}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[14px] font-semibold text-text-primary truncate">
            {supplier.name ?? "Unnamed supplier"}
          </p>
          {supplier.contactPerson && (
            <p className="text-[11px] text-text-tertiary truncate mt-0.5">
              {supplier.contactPerson}
            </p>
          )}
        </div>
      </div>

      {/* Contact methods */}
      <div className="space-y-1.5 mb-3 min-h-12">
        {supplier.phone && (
          <ContactLine icon={Phone} value={supplier.phone} />
        )}
        {supplier.email && (
          <ContactLine icon={Mail} value={supplier.email} />
        )}
        {!supplier.phone && !supplier.email && (
          <p className="text-[11px] text-text-disabled italic">
            No contact info yet
          </p>
        )}
        {supplier.address && (
          <ContactLine icon={MapPin} value={supplier.address} truncate />
        )}
      </div>

      {/* Footer: ingredient count + chevron */}
      <div className="flex items-center justify-between pt-3 border-t border-border-subtle">
        <span className="inline-flex items-center gap-1.5 text-[11px] text-text-tertiary">
          <Boxes size={11} className="text-text-disabled" />
          <span className="font-semibold tabular-nums text-text-secondary">
            {ingredientCount}
          </span>{" "}
          {ingredientCount === 1 ? "ingredient" : "ingredients"}
        </span>
        <ChevronRight
          size={12}
          className="text-text-disabled group-hover:text-text-primary group-hover:translate-x-0.5 transition-all"
        />
      </div>
    </article>
  );
}

function ContactLine({
  icon: Icon,
  value,
  truncate = true,
}: {
  icon:      React.ComponentType<{ size?: number; strokeWidth?: number; className?: string }>;
  value:     string;
  truncate?: boolean;
}) {
  return (
    <div className="flex items-center gap-2 text-[11.5px] text-text-secondary">
      <Icon size={11} strokeWidth={2} className="text-text-disabled shrink-0" />
      <span className={cn(truncate && "truncate")}>{value}</span>
    </div>
  );
}

// ─── Empty + skeleton ────────────────────────────────────────────────────

function EmptyState({
  hasSearch,
  totalSuppliers,
  onClear,
  onAddNew,
}: {
  hasSearch:      boolean;
  totalSuppliers: number;
  onClear:        () => void;
  onAddNew:       () => void;
}) {
  const truly = totalSuppliers === 0;
  return (
    <div className="rounded-2xl border border-dashed border-border-subtle bg-card/40 px-6 py-14 text-center">
      <div className="flex h-12 w-12 mx-auto items-center justify-center rounded-full border border-border-subtle bg-card mb-4">
        <Truck size={18} className="text-text-tertiary" />
      </div>
      <p className="font-display text-[18px] font-extrabold text-text-primary tracking-tight">
        {truly ? "No suppliers yet" : "No matches"}
      </p>
      <p className="mt-1.5 text-[12.5px] text-text-tertiary max-w-sm mx-auto">
        {truly
          ? "Add the vendors you buy ingredients from. Linking suppliers makes restocking faster."
          : "Try clearing your search."}
      </p>
      <div className="mt-5 flex items-center justify-center gap-2">
        {!truly && hasSearch && (
          <button
            type="button"
            onClick={onClear}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border-subtle bg-card px-4 text-[12px] font-semibold text-text-secondary hover:bg-hover hover:text-text-primary transition-colors"
          >
            Clear search
          </button>
        )}
        <button
          type="button"
          onClick={onAddNew}
          className="inline-flex h-9 items-center gap-1.5 rounded-full bg-growth px-4 text-[12px] font-semibold text-growth-foreground hover:bg-growth/90 transition-colors"
        >
          <Plus size={13} strokeWidth={2.5} />
          New supplier
        </button>
      </div>
    </div>
  );
}

function SupplierGridSkeleton() {
  return (
    <div className="grid gap-3 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 animate-pulse">
      {Array.from({ length: 6 }).map((_, i) => (
        <div
          key={i}
          className="rounded-xl border border-border-subtle bg-card p-4 space-y-3"
        >
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-full bg-sunken" />
            <div className="flex-1 space-y-1.5">
              <div className="h-3.5 w-2/3 rounded bg-sunken" />
              <div className="h-2.5 w-1/2 rounded bg-sunken" />
            </div>
          </div>
          <div className="space-y-1.5">
            <div className="h-2.5 w-3/4 rounded bg-sunken" />
            <div className="h-2.5 w-1/2 rounded bg-sunken" />
          </div>
          <div className="h-px bg-border-subtle" />
          <div className="h-2.5 w-1/3 rounded bg-sunken" />
        </div>
      ))}
    </div>
  );
}
