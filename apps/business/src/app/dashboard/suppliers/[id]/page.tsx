// app/dashboard/suppliers/[id]/page.tsx
"use client";

/**
 * Supplier detail — 3-column editorial layout.
 *
 * Left   : avatar/contact card (sticky)
 * Middle : ingredients sourced + recent restocks from this supplier
 * Right  : meta sidebar (payment terms, notes, audit)
 */

import { useState, useMemo } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  Pencil,
  AlertTriangle,
  RefreshCw,
  ArrowLeft,
  Trash2,
  Loader2,
  Mail,
  Phone,
  MapPin,
  User,
  ChevronRight,
  Boxes,
  Scale,
  TrendingUp,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { formatCurrency } from "@/lib/utils/format";
import {
  useSupplier,
  useDeleteSupplier,
  useIngredients,
  useStockMovements,
} from "@/lib/hooks/use-dashboard";
import { asArray } from "../../_components/resource-page";

const UNIT_LABEL: Record<string, string> = {
  KG: "kg", G: "g", L: "L", ML: "ml",
  UNIT: "units", DOZEN: "dozen", BUNCH: "bunches",
  SLICE: "slices", PORTION: "portions",
};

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
  updatedAt?: string | null;
}

interface Ingredient {
  id?: string;
  name?: string | null;
  unit?: string | null;
  currentStock?: number | string | null;
  minStock?: number | string | null;
  costPerUnit?: number | string | null;
  supplier?: { id?: string } | null;
  supplierId?: string | null;
}

interface StockMovement {
  id?: string;
  type?: string;
  quantity?: number;
  reason?: string | null;
  createdAt?: string | null;
  ingredient?: { id?: string; name?: string; unit?: string };
  ingredientId?: string;
}

export default function SupplierDetailPage() {
  const router     = useRouter();
  const params     = useParams();
  const supplierId = String(params?.id ?? "");

  const { data: supplier, isLoading, error, refetch } = useSupplier(supplierId) as {
    data:      Supplier | undefined;
    isLoading: boolean;
    error:     unknown;
    refetch:   () => void;
  };

  const ingredientsQ = useIngredients({ limit: 200 } as any);
  const movementsQ   = useStockMovements({ limit: 50 } as any);
  const deleteSup    = useDeleteSupplier();

  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);

  // Filter all ingredients to those sourced from this supplier
  const sourcedIngredients = useMemo(() => {
    const all = asArray<Ingredient>(ingredientsQ.data);
    return all.filter(
      (i) => (i.supplier?.id ?? i.supplierId) === supplierId,
    );
  }, [ingredientsQ.data, supplierId]);

  // Restock movements for ingredients sourced from this supplier
  const recentRestocks = useMemo(() => {
    const all = asArray<StockMovement>(movementsQ.data);
    const sourcedIds = new Set(
      sourcedIngredients.map((i) => i.id).filter(Boolean) as string[],
    );
    return all.filter(
      (m) =>
        m.type === "RESTOCK" &&
        (m.ingredient?.id ?? m.ingredientId) &&
        sourcedIds.has((m.ingredient?.id ?? m.ingredientId) as string),
    );
  }, [movementsQ.data, sourcedIngredients]);

  if (isLoading) return <SupplierSkeleton />;

  if (error || !supplier || !supplier.id) {
    return (
      <div className="max-w-md mx-auto px-4 pt-28 text-center">
        <div className="flex h-12 w-12 mx-auto items-center justify-center rounded-full border border-border-subtle bg-card mb-5">
          <AlertTriangle size={18} className="text-text-tertiary" />
        </div>
        <p className="font-display text-[20px] font-extrabold text-text-primary tracking-tight">
          Supplier not found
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

  // Derived
  const sid = supplier.id;
  const initials = supplier.name
    ? supplier.name
        .split(" ")
        .filter(Boolean)
        .slice(0, 2)
        .map((w) => w[0])
        .join("")
        .toUpperCase()
    : "??";

  const totalInventoryValue = sourcedIngredients.reduce(
    (sum, i) =>
      sum + Number(i.currentStock ?? 0) * Number(i.costPerUnit ?? 0),
    0,
  );

  const handleDelete = () =>
    deleteSup.mutate({ supplierId: sid } as any, {
      onSuccess: () => router.push("/dashboard/suppliers"),
    });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 pb-16">
      {/* Top */}
      <div className="flex items-center justify-between mb-7 flex-wrap gap-3">
        <button
          type="button"
          onClick={() => router.push("/dashboard/suppliers")}
          className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-text-tertiary hover:text-text-primary transition-colors"
        >
          <ArrowLeft size={13} strokeWidth={2.25} />
          All suppliers
        </button>

        <div className="flex items-center gap-1.5">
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
            onClick={() => router.push(`/dashboard/suppliers/${sid}/edit`)}
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-growth px-4 text-[12px] font-semibold text-growth-foreground shadow-[0_1px_3px_-1px_rgba(0,0,0,0.25),inset_0_1px_0_rgba(255,255,255,0.08)] hover:bg-growth/90 transition-colors"
          >
            <Pencil size={12} strokeWidth={2.25} />
            Edit
          </button>
        </div>
      </div>

      <header className="mb-8 max-w-3xl">
        <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-text-tertiary mb-1.5">
          Inventory · Supplier
        </p>
        <h1 className="font-display text-[28px] sm:text-[34px] font-extrabold leading-[1.05] tracking-tight text-text-primary">
          {supplier.name ?? "Unnamed supplier"}
        </h1>
        {supplier.contactPerson && (
          <p className="mt-2 text-[14px] text-text-secondary leading-relaxed">
            Contact: <strong className="text-text-primary">{supplier.contactPerson}</strong>
          </p>
        )}
      </header>

      {/* 3-column body */}
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,320px)_minmax(0,1fr)_minmax(0,260px)] gap-8 items-start">

        {/* LEFT: Identity / contact card */}
        <aside className="lg:sticky lg:top-20 space-y-4">
          <div className="rounded-2xl border border-border-subtle bg-card p-5">
            <div className="flex items-center gap-3 mb-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-sunken border border-border-subtle text-[14px] font-bold text-text-secondary">
                {initials}
              </div>
              <div className="min-w-0">
                <p className="text-[14px] font-semibold text-text-primary truncate">
                  {supplier.name}
                </p>
                {supplier.contactPerson && (
                  <p className="text-[11.5px] text-text-tertiary truncate mt-0.5 flex items-center gap-1">
                    <User size={10} className="text-text-disabled" />
                    {supplier.contactPerson}
                  </p>
                )}
              </div>
            </div>

            <div className="space-y-2 text-[12px]">
              {supplier.phone && (
                <ContactAction
                  icon={Phone}
                  label={supplier.phone}
                  href={`tel:${supplier.phone}`}
                />
              )}
              {supplier.email && (
                <ContactAction
                  icon={Mail}
                  label={supplier.email}
                  href={`mailto:${supplier.email}`}
                />
              )}
              {supplier.address && (
                <ContactAction
                  icon={MapPin}
                  label={supplier.address}
                  href={`https://maps.google.com/?q=${encodeURIComponent(supplier.address)}`}
                  external
                />
              )}
              {!supplier.phone && !supplier.email && !supplier.address && (
                <p className="text-[11.5px] text-text-disabled italic">
                  No contact info on file yet.
                </p>
              )}
            </div>
          </div>
        </aside>

        {/* MIDDLE: ingredients + restocks + audit */}
        <div className="min-w-0 space-y-10">
          {/* Ingredients sourced */}
          <Section
            number="01"
            title="Ingredients sourced"
            count={sourcedIngredients.length}
            subtitle="Items you typically buy from this supplier."
          >
            {ingredientsQ.isLoading ? (
              <div className="grid grid-cols-2 gap-2 animate-pulse">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="h-16 rounded-xl bg-sunken/50" />
                ))}
              </div>
            ) : sourcedIngredients.length === 0 ? (
              <EmptyInline
                message="No ingredients linked to this supplier yet."
                cta="Link some in Ingredients"
                onCta={() => router.push("/dashboard/ingredients")}
              />
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {sourcedIngredients.map((i) => {
                  const cur  = Number(i.currentStock ?? 0);
                  const min  = Number(i.minStock ?? 0);
                  const cost = Number(i.costPerUnit ?? 0);
                  const unit = i.unit ? UNIT_LABEL[i.unit] ?? i.unit : "";
                  const low  = cur <= 0 || (min > 0 && cur < min);
                  return (
                    <button
                      key={i.id}
                      type="button"
                      onClick={() => router.push(`/dashboard/ingredients/${i.id}`)}
                      className="group flex items-center gap-3 rounded-xl border border-border-subtle bg-card px-3.5 py-3 text-left transition-colors hover:bg-hover hover:border-text-primary/15"
                    >
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-sunken border border-border-subtle text-text-tertiary">
                        <Scale size={13} strokeWidth={2} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-[12.5px] font-semibold text-text-primary truncate">
                          {i.name}
                        </p>
                        <p className="text-[10.5px] text-text-tertiary mt-0.5">
                          <span className={cn("tabular-nums font-medium", low ? "text-critical" : "text-text-secondary")}>
                            {cur.toLocaleString()}
                          </span>{" "}
                          {unit}
                          {cost > 0 && (
                            <span className="text-text-disabled">
                              {" "}
                              · {formatCurrency(cost)}/{unit || "unit"}
                            </span>
                          )}
                        </p>
                      </div>
                      {low && (
                        <AlertTriangle size={11} className="text-critical shrink-0" />
                      )}
                      <ChevronRight
                        size={11}
                        className="text-text-disabled group-hover:text-text-primary transition-colors"
                      />
                    </button>
                  );
                })}
              </div>
            )}
          </Section>

          {/* Recent restocks */}
          <Section
            number="02"
            title="Recent restocks"
            count={recentRestocks.length}
            subtitle="Stock-in movements for ingredients sourced from this supplier."
          >
            {movementsQ.isLoading ? (
              <div className="space-y-2 animate-pulse">
                {Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="h-12 rounded-lg bg-sunken/50" />
                ))}
              </div>
            ) : recentRestocks.length === 0 ? (
              <EmptyInline message="No restock movements logged yet." />
            ) : (
              <div className="overflow-hidden rounded-xl border border-border-subtle">
                {recentRestocks.slice(0, 10).map((m, i) => {
                  const q = Number(m.quantity ?? 0);
                  const unit = m.ingredient?.unit ? UNIT_LABEL[m.ingredient.unit] ?? m.ingredient.unit : "";
                  return (
                    <button
                      key={m.id ?? i}
                      type="button"
                      onClick={() => {
                        const iid = m.ingredient?.id ?? m.ingredientId;
                        if (iid) router.push(`/dashboard/ingredients/${iid}`);
                      }}
                      className={cn(
                        "group flex items-center gap-3 w-full px-4 py-3 text-left hover:bg-hover transition-colors",
                        i < recentRestocks.length - 1 && "border-b border-border-subtle",
                      )}
                    >
                      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-growth/10 shrink-0">
                        <TrendingUp size={13} className="text-growth" strokeWidth={2.25} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-[12.5px] font-semibold text-text-primary truncate">
                          {m.ingredient?.name ?? "Ingredient"}
                        </p>
                        {m.reason && (
                          <p className="text-[11px] text-text-tertiary truncate mt-0.5">
                            {m.reason}
                          </p>
                        )}
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-[13px] font-bold tabular-nums text-growth">
                          +{q.toLocaleString()}{" "}
                          <span className="text-text-disabled font-medium">{unit}</span>
                        </p>
                        <p className="text-[10.5px] text-text-disabled mt-0.5">
                          {formatRelative(m.createdAt)}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </Section>

          {/* Notes */}
          {supplier.notes && (
            <Section number="03" title="Notes" subtitle="Anything worth remembering about this supplier.">
              <div className="rounded-xl border border-border-subtle bg-card px-4 py-3">
                <p className="text-[13px] text-text-secondary leading-relaxed whitespace-pre-line">
                  {supplier.notes}
                </p>
              </div>
            </Section>
          )}

          {/* Audit */}
          <Section number="—" title="Audit" subtitle="When this supplier was last touched.">
            <dl className="text-[12px] space-y-2.5 max-w-md">
              <AuditRow label="Created" value={formatDateLong(supplier.createdAt)} />
              <AuditRow label="Last edit" value={formatDateLong(supplier.updatedAt)} />
            </dl>
          </Section>
        </div>

        {/* RIGHT: meta */}
        <aside className="lg:sticky lg:top-20 space-y-5">
          <MetaBlock title="Payment terms">
            {supplier.paymentTerms ? (
              <span className="inline-flex items-center h-7 px-3 rounded-full bg-card border border-border-subtle text-[11.5px] font-semibold text-text-secondary">
                {supplier.paymentTerms}
              </span>
            ) : (
              <p className="text-[12px] text-text-disabled italic">Not set.</p>
            )}
          </MetaBlock>

          <MetaBlock title="Tally">
            <dl className="space-y-2 text-[12px]">
              <SpecRow icon={Boxes} label="Ingredients" value={String(sourcedIngredients.length)} />
              <SpecRow
                icon={TrendingUp}
                label="Restocks"
                value={String(recentRestocks.length)}
              />
              {totalInventoryValue > 0 && (
                <SpecRow
                  icon={Scale}
                  label="Stock value"
                  value={formatCurrency(totalInventoryValue)}
                />
              )}
            </dl>
          </MetaBlock>
        </aside>
      </div>

      {deleteConfirmOpen && (
        <DeleteConfirm
          name={supplier.name ?? "this supplier"}
          ingredientCount={sourcedIngredients.length}
          isDeleting={deleteSup.isPending}
          onCancel={() => setDeleteConfirmOpen(false)}
          onConfirm={handleDelete}
        />
      )}
    </div>
  );
}

// ─── Primitives ──────────────────────────────────────────────────────────

function ContactAction({
  icon: Icon,
  label,
  href,
  external,
}: {
  icon:      React.ComponentType<{ size?: number; strokeWidth?: number; className?: string }>;
  label:     string;
  href:      string;
  external?: boolean;
}) {
  return (
    <a
      href={href}
      target={external ? "_blank" : undefined}
      rel={external ? "noopener noreferrer" : undefined}
      className="flex items-center gap-2 rounded-lg px-2 py-1.5 -mx-2 hover:bg-hover transition-colors group"
    >
      <Icon
        size={12}
        strokeWidth={2}
        className="text-text-disabled group-hover:text-text-primary shrink-0 transition-colors"
      />
      <span className="text-text-secondary group-hover:text-text-primary truncate transition-colors">
        {label}
      </span>
    </a>
  );
}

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
            <h2 className="font-display text-[16px] font-extrabold leading-tight tracking-tight text-text-primary">{title}</h2>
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

function SupplierSkeleton() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 animate-pulse space-y-6">
      <div className="h-3 w-32 rounded bg-sunken" />
      <div className="h-9 w-72 rounded bg-sunken" />
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,320px)_minmax(0,1fr)_minmax(0,260px)] gap-8">
        <div className="h-56 rounded-2xl bg-sunken" />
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

function DeleteConfirm({
  name, ingredientCount, isDeleting, onCancel, onConfirm,
}: {
  name: string; ingredientCount: number; isDeleting: boolean; onCancel: () => void; onConfirm: () => void;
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
            Delete this supplier?
          </h3>
        </div>
        <p className="text-[12.5px] text-text-secondary leading-relaxed">
          <strong className="text-text-primary">{name}</strong> will be removed.{" "}
          {ingredientCount > 0 ? (
            <>
              The{" "}
              <strong className="text-text-primary tabular-nums">{ingredientCount}</strong>{" "}
              {ingredientCount === 1 ? "ingredient" : "ingredients"} sourced from
              them will become unlinked — they won't be deleted.
            </>
          ) : (
            "No ingredients are linked to them."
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
  const mins = Math.floor(diff / 60_000);
  const hrs  = Math.floor(diff / 3_600_000);
  const days = Math.floor(diff / 86_400_000);
  if (mins < 1)   return "just now";
  if (mins < 60)  return `${mins}m ago`;
  if (hrs  < 24)  return `${hrs}h ago`;
  if (days < 30)  return `${days}d ago`;
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}
