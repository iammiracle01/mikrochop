// app/dashboard/ingredients/[id]/page.tsx
"use client";

/**
 * Ingredient detail — 3-column editorial layout.
 *
 * Left   : stock health card (big number + bar) + Record movement CTA
 * Middle : Recent movements, Used in (products)
 * Right  : Meta sidebar (supplier, cost, audit)
 *
 * The "Record movement" overlay creates StockMovement rows: RESTOCK,
 * MANUAL_ADJUSTMENT, WASTE, RETURN. ORDER_CONSUMPTION is reserved for
 * the order-fulfilment flow and not exposed here.
 */

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  Pencil,
  AlertTriangle,
  RefreshCw,
  ArrowLeft,
  Trash2,
  Loader2,
  Scale,
  Truck,
  Package,
  Plus,
  Minus,
  ChevronRight,
  TrendingUp,
  TrendingDown,
  PackagePlus,
  PackageMinus,
  RotateCcw,
  Boxes,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { formatCurrency } from "@/lib/utils/format";
import {
  useIngredient,
  useIngredientRecipe,
  useDeleteIngredient,
  useStockMovements,
  useCreateStockMovement,
} from "@/lib/hooks/use-dashboard";
import { asArray } from "../../_components/resource-page";

const UNIT_LABEL: Record<string, string> = {
  KG: "kg", G: "g", L: "L", ML: "ml",
  UNIT: "units", DOZEN: "dozen", BUNCH: "bunches",
  SLICE: "slices", PORTION: "portions",
};

const MOVEMENT_LABEL: Record<string, string> = {
  RESTOCK:            "Restock",
  ORDER_CONSUMPTION:  "Order use",
  MANUAL_ADJUSTMENT:  "Adjustment",
  WASTE:              "Waste",
  RETURN:             "Return",
};

const MOVEMENT_DIRECTION: Record<string, "in" | "out"> = {
  RESTOCK:           "in",
  ORDER_CONSUMPTION: "out",
  MANUAL_ADJUSTMENT: "in",
  WASTE:             "out",
  RETURN:            "in",
};

interface Ingredient {
  id?: string;
  name?: string | null;
  unit?: string | null;
  currentStock?: number | string | null;
  minStock?: number | string | null;
  costPerUnit?: number | string | null;
  supplier?: { id?: string; name?: string | null } | null;
  supplierId?: string | null;
  createdAt?: string | null;
  updatedAt?: string | null;
}

interface StockMovement {
  id?: string;
  type?: string;
  quantity?: number;
  reason?: string | null;
  reference?: string | null;
  createdAt?: string | null;
  user?: { firstName?: string; lastName?: string } | null;
}

interface RecipeUsage {
  id?: string;
  productId?: string;
  product?: { id?: string; name?: string; imageUrl?: string };
  quantity?: number;
}

export default function IngredientDetailPage() {
  const router       = useRouter();
  const params       = useParams();
  const ingredientId = String(params?.id ?? "");

  const { data: ingredient, isLoading, error, refetch } = useIngredient(ingredientId) as {
    data:      Ingredient | undefined;
    isLoading: boolean;
    error:     unknown;
    refetch:   () => void;
  };

  const recipeQ    = useIngredientRecipe(ingredientId);
  const movementsQ = useStockMovements({ ingredientId, limit: 20 } as any);
  const deleteIng  = useDeleteIngredient();
  const createMv   = useCreateStockMovement();

  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [recordOpen, setRecordOpen] = useState(false);

  if (isLoading) return <IngredientSkeleton />;

  if (error || !ingredient || !ingredient.id) {
    return (
      <div className="max-w-md mx-auto px-4 pt-28 text-center">
        <div className="flex h-12 w-12 mx-auto items-center justify-center rounded-full border border-border-subtle bg-card mb-5">
          <AlertTriangle size={18} className="text-text-tertiary" />
        </div>
        <p className="font-display text-[20px] font-extrabold text-text-primary tracking-tight">
          Ingredient not found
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
            onClick={() => router.push("/dashboard/ingredients")}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border-subtle bg-card px-4 text-[12px] font-semibold text-text-secondary hover:bg-hover hover:text-text-primary transition-colors"
          >
            <ArrowLeft size={12} /> Go back
          </button>
        </div>
      </div>
    );
  }

  // ── Derived ───────────────────────────────────────────────────────────
  const iid       = ingredient.id;
  const cur       = Number(ingredient.currentStock ?? 0);
  const min       = Number(ingredient.minStock ?? 0);
  const cost      = Number(ingredient.costPerUnit ?? 0);
  const unit      = ingredient.unit ? (UNIT_LABEL[ingredient.unit] ?? ingredient.unit) : "";
  const inventoryValue = cost * cur;

  const status: "out" | "low" | "ok" =
    cur <= 0 ? "out" : min > 0 && cur < min ? "low" : "ok";

  const movements = asArray<StockMovement>(movementsQ.data);
  const recipeUsage = asArray<RecipeUsage>(recipeQ.data);

  // ── Handlers ──────────────────────────────────────────────────────────
  const handleDelete = () =>
    deleteIng.mutate({ ingredientId: iid } as any, {
      onSuccess: () => router.push("/dashboard/ingredients"),
    });

  const handleRecordMovement = (type: string, quantity: number, reason?: string) => {
    if (!quantity) return;
    const signed = MOVEMENT_DIRECTION[type] === "out" ? -Math.abs(quantity) : Math.abs(quantity);
    createMv.mutate(
      {
        ingredientId: iid,
        type,
        quantity: signed,
        ...(reason ? { reason } : {}),
      } as any,
      {
        onSuccess: () => {
          setRecordOpen(false);
          refetch();
        },
      },
    );
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 pb-16">
      {/* Top */}
      <div className="flex items-center justify-between mb-7 flex-wrap gap-3">
        <button
          type="button"
          onClick={() => router.push("/dashboard/ingredients")}
          className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-text-tertiary hover:text-text-primary transition-colors"
        >
          <ArrowLeft size={13} strokeWidth={2.25} />
          All ingredients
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
            onClick={() => router.push(`/dashboard/ingredients/${iid}/edit`)}
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-growth px-4 text-[12px] font-semibold text-growth-foreground shadow-[0_1px_3px_-1px_rgba(0,0,0,0.25),inset_0_1px_0_rgba(255,255,255,0.08)] hover:bg-growth/90 transition-colors"
          >
            <Pencil size={12} strokeWidth={2.25} />
            Edit
          </button>
        </div>
      </div>

      <header className="mb-8 max-w-3xl">
        <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-text-tertiary mb-1.5">
          Inventory
          {ingredient.supplier?.name && (
            <>
              {" · "}
              <span className="lowercase tracking-normal">
                {ingredient.supplier.name}
              </span>
            </>
          )}
        </p>
        <div className="flex items-baseline gap-3 flex-wrap">
          <h1 className="font-display text-[28px] sm:text-[34px] font-extrabold leading-[1.05] tracking-tight text-text-primary">
            {ingredient.name ?? "Unnamed ingredient"}
          </h1>
          <span className="inline-flex items-center gap-1 rounded-full bg-card border border-border-subtle px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-text-secondary">
            <Scale size={9} />
            {unit || "units"}
          </span>
          {status === "low" && (
            <span className="inline-flex items-center gap-1 rounded-full bg-critical/10 border border-critical/15 px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-critical">
              <AlertTriangle size={9} />
              Low stock
            </span>
          )}
          {status === "out" && (
            <span className="inline-flex items-center gap-1 rounded-full bg-critical/10 border border-critical/15 px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-critical">
              <AlertTriangle size={9} />
              Out of stock
            </span>
          )}
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,320px)_minmax(0,1fr)_minmax(0,260px)] gap-8 items-start">

        {/* LEFT: Stock health */}
        <aside className="lg:sticky lg:top-20 space-y-4">
          <div className="rounded-2xl border border-border-subtle bg-card p-5">
            <p className="text-[10.5px] font-bold uppercase tracking-[0.22em] text-text-tertiary mb-3">
              Current stock
            </p>
            <div className="flex items-baseline gap-2 mb-3">
              <p
                className={cn(
                  "font-display text-[44px] font-black leading-none tracking-tight tabular-nums",
                  status === "out" || status === "low" ? "text-critical" : "text-text-primary",
                )}
              >
                {cur.toLocaleString()}
              </p>
              <p className="text-[14px] font-semibold text-text-tertiary">
                {unit || "units"}
              </p>
            </div>

            <StockBar current={cur} min={min} status={status} />

            <div className="mt-4 pt-4 border-t border-border-subtle space-y-2 text-[12px]">
              <SpecLine label="Minimum" value={min > 0 ? `${min.toLocaleString()} ${unit}` : "—"} />
              <SpecLine
                label="Inventory value"
                value={cost > 0 ? formatCurrency(inventoryValue) : "—"}
              />
            </div>

            <button
              type="button"
              onClick={() => setRecordOpen(true)}
              className="mt-5 w-full inline-flex h-10 items-center justify-center gap-1.5 rounded-full bg-primary px-4 text-[12.5px] font-semibold text-primary-foreground hover:bg-primary/90 transition-colors"
            >
              <Plus size={13} strokeWidth={2.5} />
              Record movement
            </button>
          </div>
        </aside>

        {/* MIDDLE: movements + usage */}
        <div className="min-w-0 space-y-10">
          {/* Recent movements */}
          <Section
            number="01"
            title="Recent movements"
            count={movements.length}
            subtitle="Restocks, adjustments, waste and returns affecting this ingredient."
          >
            {movementsQ.isLoading ? (
              <div className="space-y-2 animate-pulse">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="h-12 rounded-lg bg-sunken/50" />
                ))}
              </div>
            ) : movements.length === 0 ? (
              <EmptyInline
                message="No movements recorded yet."
                cta="Record one"
                onCta={() => setRecordOpen(true)}
              />
            ) : (
              <div className="overflow-hidden rounded-xl border border-border-subtle">
                {movements.map((m, i) => {
                  const dir = MOVEMENT_DIRECTION[m.type ?? ""] ?? "in";
                  const q = Number(m.quantity ?? 0);
                  return (
                    <div
                      key={m.id ?? i}
                      className={cn(
                        "flex items-center gap-3 px-4 py-3",
                        i < movements.length - 1 && "border-b border-border-subtle",
                      )}
                    >
                      <div
                        className={cn(
                          "flex h-8 w-8 items-center justify-center rounded-full shrink-0",
                          dir === "in" ? "bg-growth/10" : "bg-critical/10",
                        )}
                      >
                        {dir === "in" ? (
                          <TrendingUp size={13} className="text-growth" strokeWidth={2.25} />
                        ) : (
                          <TrendingDown size={13} className="text-critical" strokeWidth={2.25} />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-[12.5px] font-semibold text-text-primary">
                          {MOVEMENT_LABEL[m.type ?? ""] ?? m.type ?? "Movement"}
                        </p>
                        {m.reason && (
                          <p className="text-[11px] text-text-tertiary truncate mt-0.5">
                            {m.reason}
                          </p>
                        )}
                      </div>
                      <div className="text-right shrink-0">
                        <p
                          className={cn(
                            "text-[13px] font-bold tabular-nums",
                            dir === "in" ? "text-growth" : "text-critical",
                          )}
                        >
                          {dir === "in" ? "+" : ""}{q.toLocaleString()}{" "}
                          <span className="text-text-disabled font-medium">{unit}</span>
                        </p>
                        <p className="text-[10.5px] text-text-disabled mt-0.5">
                          {formatRelative(m.createdAt)}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Section>

          {/* Used in (recipes) */}
          <Section
            number="02"
            title="Used in"
            count={recipeUsage.length}
            subtitle="Products that include this ingredient in their recipe."
          >
            {recipeQ.isLoading ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 animate-pulse">
                {Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="h-20 rounded-xl bg-sunken/50" />
                ))}
              </div>
            ) : recipeUsage.length === 0 ? (
              <EmptyInline
                message="Not used in any recipe yet."
                cta="Add to a product"
                onCta={() => router.push("/dashboard/products")}
              />
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {recipeUsage.map((u, i) => {
                  const p = u.product ?? ({} as any);
                  return (
                    <button
                      key={u.id ?? i}
                      type="button"
                      onClick={() => p.id && router.push(`/dashboard/products/${p.id}`)}
                      className="group flex items-center gap-3 rounded-xl border border-border-subtle bg-card px-3.5 py-3 text-left transition-colors hover:bg-hover hover:border-primary/15"
                    >
                      <div className="h-10 w-10 shrink-0 rounded-lg bg-sunken overflow-hidden">
                        {p.imageUrl ? (
                          <img src={p.imageUrl} alt="" className="h-full w-full object-cover" />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-text-disabled">
                            <Package size={14} />
                          </div>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-[12.5px] font-semibold text-text-primary truncate">
                          {p.name ?? "Untitled"}
                        </p>
                        <p className="text-[10.5px] text-text-tertiary">
                          {Number(u.quantity ?? 0)} {unit} per portion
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
            )}
          </Section>

          {/* Audit */}
          <Section number="—" title="Audit" subtitle="When this ingredient was last touched.">
            <dl className="text-[12px] space-y-2.5 max-w-md">
              <AuditRow label="Created" value={formatDateLong(ingredient.createdAt)} />
              <AuditRow label="Last edit" value={formatDateLong(ingredient.updatedAt)} />
            </dl>
          </Section>
        </div>

        {/* RIGHT: meta */}
        <aside className="lg:sticky lg:top-20 space-y-5">
          <MetaBlock title="Cost">
            <p className="font-display text-[22px] font-extrabold tabular-nums tracking-tight text-text-primary">
              {cost > 0 ? formatCurrency(cost) : "—"}
            </p>
            <p className="text-[11px] text-text-tertiary mt-1">per {unit || "unit"}</p>
          </MetaBlock>

          <MetaBlock title="Supplier">
            {ingredient.supplier?.name ? (
              <button
                type="button"
                onClick={() =>
                  ingredient.supplier?.id &&
                  router.push(`/dashboard/suppliers/${ingredient.supplier.id}`)
                }
                className="flex w-full items-center gap-2.5 rounded-xl border border-border-subtle bg-card px-3 py-2.5 hover:bg-hover transition-colors text-left"
              >
                <Truck size={13} className="text-text-tertiary shrink-0" />
                <span className="text-[12.5px] font-semibold text-text-primary truncate">
                  {ingredient.supplier.name}
                </span>
                <ChevronRight size={11} className="text-text-disabled ml-auto" />
              </button>
            ) : (
              <p className="text-[12px] text-text-disabled italic">No supplier set.</p>
            )}
          </MetaBlock>

          <MetaBlock title="Quick stats">
            <dl className="space-y-2 text-[12px]">
              <SpecLine label="Movements" value={String(movements.length)} />
              <SpecLine label="Recipes" value={String(recipeUsage.length)} />
              <SpecLine label="Stock value" value={cost > 0 ? formatCurrency(inventoryValue) : "—"} />
            </dl>
          </MetaBlock>
        </aside>
      </div>

      {deleteConfirmOpen && (
        <DeleteConfirm
          name={ingredient.name ?? "this ingredient"}
          recipeCount={recipeUsage.length}
          isDeleting={deleteIng.isPending}
          onCancel={() => setDeleteConfirmOpen(false)}
          onConfirm={handleDelete}
        />
      )}

      {recordOpen && (
        <RecordMovement
          ingredientName={ingredient.name ?? "this ingredient"}
          unit={unit}
          isSaving={createMv.isPending}
          onCancel={() => setRecordOpen(false)}
          onConfirm={handleRecordMovement}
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

function SpecLine({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-text-tertiary">{label}</span>
      <span className="text-text-primary tabular-nums">{value}</span>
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

function StockBar({
  current, min, status,
}: { current: number; min: number; status: "out" | "low" | "ok" }) {
  const target = min > 0 ? min * 2 : Math.max(current, 1);
  const pct = Math.min(100, Math.max(0, (current / target) * 100));
  const barCls = status === "out" ? "bg-critical" : status === "low" ? "bg-critical/60" : "bg-growth";
  return (
    <div className="space-y-1.5">
      <div className="h-1.5 w-full rounded-full bg-sunken overflow-hidden">
        <div
          className={cn("h-full rounded-full transition-all", barCls)}
          style={{ width: `${pct}%` }}
        />
      </div>
      <p className="text-[10.5px] text-text-disabled">
        {status === "ok" && "Healthy"}
        {status === "low" && "Below reorder threshold"}
        {status === "out" && "Out of stock"}
      </p>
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

function IngredientSkeleton() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 animate-pulse space-y-6">
      <div className="h-3 w-32 rounded bg-sunken" />
      <div className="h-9 w-72 rounded bg-sunken" />
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,320px)_minmax(0,1fr)_minmax(0,260px)] gap-8">
        <div className="h-72 rounded-2xl bg-sunken" />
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

// ─── Record movement overlay ───────────────────────────────────────────────

const MOVEMENT_TYPES: { value: string; label: string; description: string; direction: "in" | "out"; icon: any }[] = [
  { value: "RESTOCK",           label: "Restock",           description: "Received new stock from supplier.", direction: "in",  icon: PackagePlus    },
  { value: "MANUAL_ADJUSTMENT", label: "Manual adjustment", description: "Correct a stock-taking discrepancy.", direction: "in",  icon: RotateCcw     },
  { value: "WASTE",             label: "Waste",             description: "Spoiled, dropped, or unusable.",    direction: "out", icon: PackageMinus   },
  { value: "RETURN",            label: "Return",            description: "Returned from a customer or order.",direction: "in",  icon: Boxes          },
];

function RecordMovement({
  ingredientName, unit, isSaving, onCancel, onConfirm,
}: {
  ingredientName: string;
  unit:           string;
  isSaving:       boolean;
  onCancel:       () => void;
  onConfirm:      (type: string, quantity: number, reason?: string) => void;
}) {
  const [type, setType] = useState("RESTOCK");
  const [quantity, setQuantity] = useState("");
  const [reason, setReason] = useState("");

  const canSave = quantity !== "" && parseFloat(quantity) > 0;
  const selectedType = MOVEMENT_TYPES.find((t) => t.value === type)!;

  return (
    <>
      <div className="fixed inset-0 z-40 bg-black/40 backdrop-blur-[2px]" onClick={onCancel} />
      <div
        role="dialog"
        className="fixed left-1/2 top-1/2 z-50 -translate-x-1/2 -translate-y-1/2 w-[calc(100%-2rem)] max-w-lg rounded-2xl border border-border-subtle bg-elevated p-6 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4 mb-4">
          <div>
            <h3 className="font-display text-[18px] font-extrabold text-text-primary tracking-tight">
              Record movement
            </h3>
            <p className="text-[12px] text-text-tertiary mt-1">
              For <strong className="text-text-secondary">{ingredientName}</strong>
            </p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="flex h-7 w-7 items-center justify-center rounded-md text-text-tertiary hover:bg-hover transition-colors"
          >
            <X size={14} />
          </button>
        </div>

        {/* Type */}
        <p className="text-[11.5px] font-semibold text-text-tertiary uppercase tracking-wider mb-2.5">
          Type
        </p>
        <div className="grid grid-cols-2 gap-2 mb-5">
          {MOVEMENT_TYPES.map((t) => {
            const active = type === t.value;
            const Icon = t.icon;
            return (
              <button
                key={t.value}
                type="button"
                onClick={() => setType(t.value)}
                className={cn(
                  "flex items-start gap-2.5 rounded-xl border px-3 py-2.5 text-left transition-colors",
                  active
                    ? "border-primary/30 bg-card"
                    : "border-border-subtle bg-card hover:bg-hover",
                )}
              >
                <Icon
                  size={14}
                  strokeWidth={2}
                  className={cn(
                    "mt-0.5 shrink-0",
                    t.direction === "in" ? "text-growth" : "text-critical",
                  )}
                />
                <div className="min-w-0">
                  <p className="text-[12px] font-semibold text-text-primary">{t.label}</p>
                  <p className="text-[10.5px] text-text-tertiary mt-0.5 leading-snug">
                    {t.description}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Quantity */}
        <label className="block mb-5">
          <span className="block text-[11.5px] font-semibold text-text-tertiary uppercase tracking-wider mb-1.5">
            Quantity
          </span>
          <div className="relative">
            <span
              className={cn(
                "absolute left-3.5 top-1/2 -translate-y-1/2 text-[14px] font-bold pointer-events-none",
                selectedType.direction === "in" ? "text-growth" : "text-critical",
              )}
            >
              {selectedType.direction === "in" ? <Plus size={14} strokeWidth={2.5} /> : <Minus size={14} strokeWidth={2.5} />}
            </span>
            <input
              type="number"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              min={0}
              placeholder="0"
              className="h-11 w-full rounded-xl border border-border-subtle bg-card pl-10 pr-16 text-[15px] font-semibold text-text-primary tabular-nums placeholder:text-text-disabled outline-none transition-colors focus:border-primary/30 focus:ring-1 focus:ring-text-primary/15 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
              autoFocus
            />
            <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[12px] font-medium text-text-disabled pointer-events-none">
              {unit}
            </span>
          </div>
        </label>

        {/* Reason */}
        <label className="block mb-6">
          <span className="block text-[11.5px] font-semibold text-text-tertiary uppercase tracking-wider mb-1.5">
            Reason / note <span className="text-text-disabled normal-case font-normal">(optional)</span>
          </span>
          <input
            type="text"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="e.g. Friday delivery from Olu's farm"
            className="h-10 w-full rounded-xl border border-border-subtle bg-card px-3.5 text-[13px] text-text-primary placeholder:text-text-disabled outline-none transition-colors focus:border-primary/30 focus:ring-1 focus:ring-text-primary/15"
          />
        </label>

        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            disabled={isSaving}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border-subtle bg-card px-4 text-[12px] font-semibold text-text-secondary hover:bg-hover hover:text-text-primary transition-colors disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => onConfirm(type, parseFloat(quantity), reason.trim() || undefined)}
            disabled={!canSave || isSaving}
            className={cn(
              "inline-flex h-9 items-center gap-1.5 rounded-full bg-growth px-4 text-[12px] font-semibold text-growth-foreground transition-colors",
              canSave && !isSaving ? "hover:bg-growth/90" : "opacity-50 cursor-not-allowed",
            )}
          >
            {isSaving ? <Loader2 size={12} className="animate-spin" /> : <Plus size={12} strokeWidth={2.5} />}
            Record
          </button>
        </div>
      </div>
    </>
  );
}

// ─── Delete confirm ────────────────────────────────────────────────────────

function DeleteConfirm({
  name, recipeCount, isDeleting, onCancel, onConfirm,
}: {
  name: string; recipeCount: number; isDeleting: boolean; onCancel: () => void; onConfirm: () => void;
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
            Delete this ingredient?
          </h3>
        </div>
        <p className="text-[12.5px] text-text-secondary leading-relaxed">
          <strong className="text-text-primary">{name}</strong> will be removed.{" "}
          {recipeCount > 0 ? (
            <>
              It's used in{" "}
              <strong className="text-text-primary tabular-nums">{recipeCount}</strong>{" "}
              {recipeCount === 1 ? "product recipe" : "product recipes"} — those will
              lose this ingredient from their bill of materials.
            </>
          ) : (
            "It's not used in any recipes."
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
