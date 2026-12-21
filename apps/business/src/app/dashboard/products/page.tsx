// app/dashboard/products/page.tsx
"use client";

/**
 * Vendor Products — "Catalog Wall" design.
 *
 * Photo-first layout. Products are grouped by category by default with a
 * thin section header above each cluster. Each card is image-led with name,
 * price and status under a clean band. Hover reveals management actions
 * (toggle availability, feature, more) overlaid on the photo so the page
 * never feels like a spreadsheet.
 *
 * Management features still here:
 *  - click-to-select cards + bulk action bar
 *  - banner alert for "no photo" items
 *  - inline availability + featured toggles
 *  - search + category + status + sort + grid/list toggle
 *  - "list" mode still available as a power-user fallback (table)
 *
 * Tokens: editorial direction. No rainbow accents. Single growth pill for
 * primary CTA. Status uses semantic dots (growth / critical / neutral) only.
 */

import { useMemo, useState, useCallback, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  Plus,
  Search,
  X,
  Eye,
  EyeOff,
  Star,
  StarOff,
  MoreHorizontal,
  ChevronRight,
  ChevronDown,
  ImageIcon,
  AlertTriangle,
  Trash2,
  ArrowUpDown,
  Check,
  LayoutGrid,
  List as ListIcon,
  Layers3,
  Sparkles,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { formatCurrency } from "@/lib/utils/format";
import {
  useBootstrapCategories,
  useProducts,
  useToggleAvailability,
  useToggleFeatured,
  useDeleteProduct,
} from "@/lib/hooks/use-dashboard";
import { asArray } from "../_components/resource-page";
import { usePermission } from "@/lib/stores/auth-store";

import type {
  Product,
  ProductStatus,
  SortOption,
  ViewMode,
} from "./_components/product-primitives";
import {
  getProductStatus,
  getProductCategory,
  getProductPrice,
  getDiscount,
  isProductActive,
  sortProducts,
} from "./_components/product-primitives";

// ─── Filter primitives ──────────────────────────────────────────────────────

type StatusFilterId = "all" | "active" | "featured" | "oos" | "seasonal" | "archived";

const STATUS_OPTIONS: { id: StatusFilterId; label: string; predicate: (p: Product) => boolean }[] = [
  { id: "all",      label: "Any status",   predicate: ()  => true                                          },
  { id: "active",   label: "Active",       predicate: p   => getProductStatus(p) === "ACTIVE"               },
  { id: "featured", label: "Featured",     predicate: p   => p.isFeatured === true                         },
  { id: "oos",      label: "Out of stock", predicate: p   => getProductStatus(p) === "OUT_OF_STOCK"         },
  { id: "seasonal", label: "Seasonal",     predicate: p   => getProductStatus(p) === "SEASONAL"             },
  { id: "archived", label: "Archived",     predicate: p   => getProductStatus(p) === "INACTIVE"             },
];

const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: "newest",     label: "Newest first" },
  { value: "oldest",     label: "Oldest first" },
  { value: "name-asc",   label: "Name (A → Z)" },
  { value: "name-desc",  label: "Name (Z → A)" },
  { value: "price-desc", label: "Price (high → low)" },
  { value: "price-asc",  label: "Price (low → high)" },
];

const isNoPhoto = (p: Product) =>
  ((p.images?.length ?? 0) === 0) && !p.imageUrl;

const getProductPhoto = (p: Product): string | null => {
  if (p.images && p.images.length > 0) {
    const main = p.images.find((i) => i.purpose === "MAIN") ?? p.images[0];
    return main.url;
  }
  return p.imageUrl ?? null;
};

const UNCATEGORIZED_ID = "__uncategorized__";

// ═══════════════════════════════════════════════════════════════════════════
// PAGE
// ═══════════════════════════════════════════════════════════════════════════

export default function ProductsPage() {
  const router        = useRouter();
  const productsQuery = useProducts({ limit: 200 });
  const categories    = useBootstrapCategories() ?? [];
  const products      = asArray<Product>(productsQuery.data);

  const toggleAvailability = useToggleAvailability();
  const toggleFeatured     = useToggleFeatured();
  const deleteProduct      = useDeleteProduct();
  const canCreate          = usePermission('products.create');

  const [search,      setSearch]     = useState("");
  const [categoryId,  setCategoryId] = useState<string>("all");
  const [statusId,    setStatusId]   = useState<StatusFilterId>("all");
  const [sort,        setSort]       = useState<SortOption>("newest");
  const [viewMode,    setViewMode]   = useState<ViewMode>("grid");
  const [groupByCat,  setGroupByCat] = useState(true);
  const [selected,    setSelected]   = useState<Set<string>>(new Set());
  const [noPhotoMode, setNoPhotoMode] = useState(false);

  // ── Filter pipeline ──────────────────────────────────────────────────────
  const filtered = useMemo(() => {
    let r = products;

    if (noPhotoMode) {
      r = r.filter(isNoPhoto);
    }

    const status = STATUS_OPTIONS.find((s) => s.id === statusId);
    if (status) r = r.filter(status.predicate);

    if (categoryId !== "all") {
      r = r.filter((p) => (p.category?.id ?? p.categoryId) === categoryId);
    }

    const q = search.trim().toLowerCase();
    if (q) {
      r = r.filter((p) =>
        [p.name ?? "", p.description ?? "", getProductCategory(p)]
          .join(" ")
          .toLowerCase()
          .includes(q),
      );
    }

    return sortProducts(r, sort);
  }, [products, noPhotoMode, statusId, categoryId, search, sort]);

  const noPhotoCount = useMemo(
    () => products.filter(isNoPhoto).length,
    [products],
  );

  // Drop selections that fall outside the visible set when filters change.
  useEffect(() => {
    setSelected((prev) => {
      const visible = new Set(filtered.map((p) => p.id).filter(Boolean) as string[]);
      const next = new Set<string>();
      for (const id of prev) if (visible.has(id)) next.add(id);
      return next.size === prev.size ? prev : next;
    });
  }, [filtered]);

  // ── Grouping by category (for the wall layout) ───────────────────────────
  const grouped = useMemo(() => {
    if (!groupByCat || viewMode === "list") {
      return null;
    }
    const buckets = new Map<string, Product[]>();
    for (const p of filtered) {
      const id = p.category?.id ?? p.categoryId ?? UNCATEGORIZED_ID;
      const arr = buckets.get(id) ?? [];
      arr.push(p);
      buckets.set(id, arr);
    }

    // Order buckets by the category's bootstrap order; uncategorized last.
    const ordered: { id: string; name: string; items: Product[] }[] = [];
    for (const c of categories as any[]) {
      const items = buckets.get(c.id);
      if (items?.length) ordered.push({ id: c.id, name: c.name ?? "Untitled", items });
    }
    const uncat = buckets.get(UNCATEGORIZED_ID);
    if (uncat?.length) {
      ordered.push({ id: UNCATEGORIZED_ID, name: "Uncategorized", items: uncat });
    }
    return ordered;
  }, [filtered, categories, groupByCat, viewMode]);

  // ── Handlers ─────────────────────────────────────────────────────────────
  const navigate = useCallback(
    (id?: string) => id && router.push(`/dashboard/products/${id}`),
    [router],
  );

  const onCardClick = (p: Product) => {
    if (selected.size > 0) {
      // Selection mode: clicks toggle selection
      toggleSelect(p.id);
    } else {
      navigate(p.id ?? undefined);
    }
  };

  const toggleSelect = (id?: string) => {
    if (!id) return;
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleToggleAvailability = (id?: string, current?: boolean) => {
    if (!id) return;
    toggleAvailability.mutate({ productId: id, isAvailable: !(current ?? true) });
  };

  const handleToggleFeatured = (id?: string, current?: boolean) => {
    if (!id) return;
    toggleFeatured.mutate({ productId: id, isFeatured: !current });
  };

  const handleDeleteSelected = () => {
    const n = selected.size;
    if (n === 0) return;
    if (!confirm(`Move ${n} product${n === 1 ? "" : "s"} to trash?`)) return;
    for (const id of selected) deleteProduct.mutate({ productId: id });
    setSelected(new Set());
  };

  const handleBulk = (kind: "show" | "hide" | "feature" | "unfeature") => {
    for (const id of selected) {
      if (kind === "show" || kind === "hide") {
        toggleAvailability.mutate({ productId: id, isAvailable: kind === "show" });
      } else {
        toggleFeatured.mutate({ productId: id, isFeatured: kind === "feature" });
      }
    }
    setSelected(new Set());
  };

  const activeCategory = (categories as any[]).find((c) => c.id === categoryId);
  const activeStatus   = STATUS_OPTIONS.find((s) => s.id === statusId)!;
  const activeSort     = SORT_OPTIONS.find((s) => s.value === sort)!;
  const hasSecondaryFilter =
    search.trim() !== "" || categoryId !== "all" || statusId !== "all" || noPhotoMode;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-7 pb-14">
      {/* ── Intro band ─────────────────────────────────────────────── */}
      <header className="flex flex-wrap items-start justify-between gap-4 mb-5">
        <p className="text-[13px] text-text-secondary max-w-md leading-relaxed">
          Your full catalog, organised by category. Click any card to edit;
          hover to toggle availability or feature.
        </p>

        {canCreate && (
          <button
            type="button"
            onClick={() => router.push("/dashboard/products/new")}
            className="inline-flex h-10 items-center gap-2 rounded-full bg-growth px-5 text-[12.5px] font-semibold text-growth-foreground shadow-[0_1px_3px_-1px_rgba(0,0,0,0.25),inset_0_1px_0_rgba(255,255,255,0.08)] transition-colors hover:bg-growth/90"
          >
            <Plus size={14} strokeWidth={2.5} />
            New product
          </button>
        )}
      </header>

      {/* ── Needs-attention banner ─────────────────────────────────── */}
      {noPhotoCount > 0 && !noPhotoMode && (
        <button
          type="button"
          onClick={() => setNoPhotoMode(true)}
          className="group flex w-full items-center gap-3 rounded-xl border border-border-subtle bg-card px-4 py-3 mb-5 text-left hover:border-text-primary/20 hover:bg-hover transition-colors"
        >
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-critical/10">
            <AlertTriangle size={13} className="text-critical" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[12.5px] font-semibold text-text-primary">
              <span className="tabular-nums">{noPhotoCount}</span>{" "}
              {noPhotoCount === 1 ? "item is missing a photo" : "items are missing photos"}
            </p>
            <p className="text-[11px] text-text-tertiary">
              They don't show up on the marketplace until you add one.
            </p>
          </div>
          <span className="text-[11.5px] font-semibold text-text-tertiary group-hover:text-text-primary transition-colors flex items-center gap-1">
            Show me
            <ChevronRight size={12} className="transition-transform group-hover:translate-x-0.5" />
          </span>
        </button>
      )}

      {/* ── Sticky toolbar OR bulk action bar ─────────────────────── */}
      <div className="sticky top-14 z-20 -mx-4 sm:-mx-6 px-4 sm:px-6 py-3 bg-background/85 backdrop-blur-md border-b border-border-subtle">
        {selected.size > 0 ? (
          <BulkActionBar
            count={selected.size}
            onClear={() => setSelected(new Set())}
            onMarkFeatured={() => handleBulk("feature")}
            onUnmarkFeatured={() => handleBulk("unfeature")}
            onMakeAvailable={() => handleBulk("show")}
            onMakeUnavailable={() => handleBulk("hide")}
            onDelete={handleDeleteSelected}
          />
        ) : (
          <Toolbar
            search={search}
            onSearch={setSearch}
            categoryId={categoryId}
            activeCategoryName={activeCategory?.name ?? null}
            categories={categories}
            onCategory={setCategoryId}
            statusId={statusId}
            activeStatusLabel={activeStatus.label}
            onStatus={setStatusId}
            sort={sort}
            activeSortLabel={activeSort.label}
            onSort={setSort}
            viewMode={viewMode}
            onViewMode={setViewMode}
            groupByCat={groupByCat}
            onToggleGroup={() => setGroupByCat((g) => !g)}
            resultCount={filtered.length}
            totalCount={products.length}
            noPhotoMode={noPhotoMode}
            onClearNoPhoto={() => setNoPhotoMode(false)}
          />
        )}
      </div>

      {/* ── Active-filter strip (only when filters narrow the view) ── */}
      {hasSecondaryFilter && (
        <div className="flex items-center gap-2 mt-4 mb-2 flex-wrap text-[11px]">
          <span className="text-text-disabled">Filtered by:</span>
          {noPhotoMode && (
            <FilterChip label="No photo" onClear={() => setNoPhotoMode(false)} />
          )}
          {statusId !== "all" && (
            <FilterChip label={activeStatus.label} onClear={() => setStatusId("all")} />
          )}
          {categoryId !== "all" && activeCategory && (
            <FilterChip label={activeCategory.name} onClear={() => setCategoryId("all")} />
          )}
          {search.trim() && (
            <FilterChip
              label={`"${search.trim()}"`}
              onClear={() => setSearch("")}
            />
          )}
          <button
            type="button"
            onClick={() => {
              setSearch("");
              setCategoryId("all");
              setStatusId("all");
              setNoPhotoMode(false);
            }}
            className="ml-1 text-[11px] font-semibold text-text-tertiary hover:text-text-primary transition-colors"
          >
            Clear all
          </button>
        </div>
      )}

      <div className="mt-6">
        {productsQuery.isLoading ? (
          <WallSkeleton />
        ) : filtered.length === 0 ? (
          <EmptyState
            totalProducts={products.length}
            hasFilters={hasSecondaryFilter}
            onClearFilters={() => {
              setSearch("");
              setCategoryId("all");
              setStatusId("all");
              setNoPhotoMode(false);
            }}
            onAddNew={() => router.push("/dashboard/products/new")}
          />
        ) : viewMode === "list" ? (
          <ProductList
            products={filtered}
            selected={selected}
            onToggleSelect={toggleSelect}
            onNavigate={navigate}
            onToggleAvailability={handleToggleAvailability}
            onToggleFeatured={handleToggleFeatured}
          />
        ) : grouped && grouped.length > 0 ? (
          <div className="space-y-10">
            {grouped.map((g) => (
              <CategorySection
                key={g.id}
                title={g.name}
                count={g.items.length}
              >
                <CardGrid>
                  {g.items.map((p) => (
                    <CatalogCard
                      key={p.id}
                      product={p}
                      isSelected={!!p.id && selected.has(p.id)}
                      anySelected={selected.size > 0}
                      onClick={() => onCardClick(p)}
                      onToggleSelect={() => toggleSelect(p.id)}
                      onToggleAvailability={() =>
                        handleToggleAvailability(p.id, p.isAvailable !== false)
                      }
                      onToggleFeatured={() =>
                        handleToggleFeatured(p.id, !!p.isFeatured)
                      }
                      onMore={() => navigate(p.id ?? undefined)}
                    />
                  ))}
                </CardGrid>
              </CategorySection>
            ))}
          </div>
        ) : (
          <CardGrid>
            {filtered.map((p) => (
              <CatalogCard
                key={p.id}
                product={p}
                isSelected={!!p.id && selected.has(p.id)}
                anySelected={selected.size > 0}
                onClick={() => onCardClick(p)}
                onToggleSelect={() => toggleSelect(p.id)}
                onToggleAvailability={() =>
                  handleToggleAvailability(p.id, p.isAvailable !== false)
                }
                onToggleFeatured={() =>
                  handleToggleFeatured(p.id, !!p.isFeatured)
                }
                onMore={() => navigate(p.id ?? undefined)}
              />
            ))}
          </CardGrid>
        )}
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// CATEGORY SECTION
// ═══════════════════════════════════════════════════════════════════════════

function CategorySection({
  title,
  count,
  children,
}: {
  title:    string;
  count:    number;
  children: React.ReactNode;
}) {
  return (
    <section>
      <header className="flex items-baseline gap-3 mb-3">
        <h2 className="font-display text-[14px] font-bold uppercase tracking-[0.18em] text-text-primary">
          {title}
        </h2>
        <span className="text-[11px] font-bold tabular-nums text-text-disabled">
          {count}
        </span>
        <span className="flex-1 h-px bg-border-subtle" />
      </header>
      {children}
    </section>
  );
}

function CardGrid({ children }: { children: React.ReactNode }) {
  // Tight grid: 2 on mobile, 4 from md upwards. Smaller gap so the wall
  // reads as a coherent surface, not a row of isolated tiles.
  return (
    <div className="grid gap-3 grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
      {children}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// CATALOG CARD — the wall's main element
// ═══════════════════════════════════════════════════════════════════════════

function CatalogCard({
  product,
  isSelected,
  anySelected,
  onClick,
  onToggleSelect,
  onToggleAvailability,
  onToggleFeatured,
  onMore,
}: {
  product:              Product;
  isSelected:           boolean;
  anySelected:          boolean;
  onClick:              () => void;
  onToggleSelect:       () => void;
  onToggleAvailability: () => void;
  onToggleFeatured:     () => void;
  onMore:               () => void;
}) {
  const photo       = getProductPhoto(product);
  const status      = getProductStatus(product);
  const active      = isProductActive(product);
  const price       = getProductPrice(product);
  const discount    = getDiscount(product);
  const isAvailable = product.isAvailable !== false;

  return (
    <article
      onClick={onClick}
      className={cn(
        "group relative overflow-hidden rounded-xl cursor-pointer text-left transition-all duration-150",
        "border bg-card",
        isSelected
          ? "border-text-primary/40 ring-1 ring-text-primary/20"
          : "border-border-subtle hover:border-text-primary/15",
      )}
    >
      {/* Photo area — square for compact 4-up grid */}
      <div className="relative aspect-square w-full bg-sunken">
        {photo ? (
          <img
            src={photo}
            alt={product.name ?? ""}
            className={cn(
              "h-full w-full object-cover transition-transform duration-300",
              "group-hover:scale-[1.02]",
              !active && "grayscale opacity-60",
            )}
          />
        ) : (
          <NoPhotoPlaceholder />
        )}

        {/* Selection checkbox (always visible while in selection mode) */}
        {(anySelected || isSelected) && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleSelect();
            }}
            className={cn(
              "absolute left-2 top-2 flex h-4 w-4 items-center justify-center rounded transition-all",
              isSelected
                ? "bg-primary border border-text-primary"
                : "bg-background/85 border border-border-subtle hover:border-text-primary/40",
            )}
            aria-label={isSelected ? "Deselect" : "Select"}
          >
            {isSelected && <Check size={9} strokeWidth={3} className="text-primary-foreground" />}
          </button>
        )}

        {/* Selection checkbox (hover-revealed when nothing is selected) */}
        {!anySelected && !isSelected && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleSelect();
            }}
            className="absolute left-2 top-2 h-4 w-4 rounded border border-border-subtle bg-background/85 backdrop-blur-sm opacity-0 group-hover:opacity-100 transition-opacity hover:border-text-primary/40"
            aria-label="Select"
          />
        )}

        {/* Featured / discount indicator — small icon only */}
        {product.isFeatured && (
          <div
            className="absolute right-2 top-2 flex h-5 w-5 items-center justify-center rounded-full bg-background/90 backdrop-blur-sm border border-border-subtle"
            title="Featured"
          >
            <Sparkles size={9} strokeWidth={2.5} className="text-text-primary" />
          </div>
        )}
        {discount && !product.isFeatured && (
          <div className="absolute right-2 top-2 rounded-full bg-critical px-1.5 py-0.5 text-[9.5px] font-bold tabular-nums text-background">
            −{discount.pct}%
          </div>
        )}

        {/* Hover overlay with quick actions — bottom-right cluster */}
        <div className="absolute inset-x-0 bottom-0 flex items-end justify-end gap-0.5 p-1.5 opacity-0 group-hover:opacity-100 transition-opacity bg-gradient-to-t from-black/25 to-transparent">
          <QuickAction
            title={isAvailable ? "Hide from menu" : "Show on menu"}
            onClick={(e) => {
              e.stopPropagation();
              onToggleAvailability();
            }}
            icon={isAvailable ? Eye : EyeOff}
          />
          <QuickAction
            title={product.isFeatured ? "Unfeature" : "Feature"}
            onClick={(e) => {
              e.stopPropagation();
              onToggleFeatured();
            }}
            icon={Star}
          />
          <QuickAction
            title="Edit details"
            onClick={(e) => {
              e.stopPropagation();
              onMore();
            }}
            icon={MoreHorizontal}
          />
        </div>
      </div>

      {/* Info band — single tight row: name + price */}
      <div className="px-2.5 py-2 flex items-center justify-between gap-2">
        <div className="min-w-0 flex-1">
          <p
            className={cn(
              "text-[12px] font-semibold leading-tight truncate",
              active ? "text-text-primary" : "text-text-disabled",
            )}
          >
            {product.name ?? "Untitled"}
          </p>
          <div className="flex items-center gap-1 mt-0.5">
            <StatusDot status={status} isAvailable={isAvailable} />
            <span className="text-[9.5px] font-semibold uppercase tracking-wider text-text-disabled truncate">
              {labelFor(status, isAvailable)}
            </span>
          </div>
        </div>
        <p className="text-[12px] font-bold tabular-nums text-text-primary shrink-0">
          {formatCurrency(price)}
        </p>
      </div>
    </article>
  );
}

function NoPhotoPlaceholder() {
  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-sunken">
      <div className="flex h-10 w-10 items-center justify-center rounded-full border border-dashed border-border-default text-text-disabled">
        <ImageIcon size={16} strokeWidth={1.5} />
      </div>
      <p className="text-[11px] font-semibold text-text-tertiary">No photo</p>
      <p className="text-[10px] text-text-disabled">Click to add one</p>
    </div>
  );
}

function QuickAction({
  icon: Icon,
  title,
  onClick,
}: {
  icon:    React.ComponentType<{ size?: number; strokeWidth?: number; className?: string }>;
  title:   string;
  onClick: (e: React.MouseEvent) => void;
}) {
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      className="flex h-7 w-7 items-center justify-center rounded-full bg-background/95 backdrop-blur-sm border border-border-subtle text-text-primary hover:bg-background transition-colors"
    >
      <Icon size={11} strokeWidth={2.25} />
    </button>
  );
}

function StatusDot({
  status,
  isAvailable,
}: {
  status:      ProductStatus;
  isAvailable: boolean;
}) {
  let bg = "bg-text-disabled";
  if (status === "ACTIVE" && isAvailable) bg = "bg-growth";
  else if (status === "OUT_OF_STOCK") bg = "bg-critical";
  return <span className={cn("h-1.5 w-1.5 rounded-full shrink-0", bg)} />;
}

function labelFor(status: ProductStatus, isAvailable: boolean): string {
  if (status === "OUT_OF_STOCK") return "Out of stock";
  if (status === "SEASONAL") return "Seasonal";
  if (status === "INACTIVE") return "Archived";
  return isAvailable ? "Active" : "Hidden";
}

// ═══════════════════════════════════════════════════════════════════════════
// TOOLBAR
// ═══════════════════════════════════════════════════════════════════════════

function Toolbar({
  search,
  onSearch,
  categoryId,
  activeCategoryName,
  categories,
  onCategory,
  statusId,
  activeStatusLabel,
  onStatus,
  sort,
  activeSortLabel,
  onSort,
  viewMode,
  onViewMode,
  groupByCat,
  onToggleGroup,
  resultCount,
  totalCount,
  noPhotoMode,
}: {
  search:             string;
  onSearch:           (v: string) => void;
  categoryId:         string;
  activeCategoryName: string | null;
  categories:         any[];
  onCategory:         (id: string) => void;
  statusId:           StatusFilterId;
  activeStatusLabel:  string;
  onStatus:           (id: StatusFilterId) => void;
  sort:               SortOption;
  activeSortLabel:    string;
  onSort:             (v: SortOption) => void;
  viewMode:           ViewMode;
  onViewMode:         (v: ViewMode) => void;
  groupByCat:         boolean;
  onToggleGroup:      () => void;
  resultCount:        number;
  totalCount:         number;
  noPhotoMode:        boolean;
  onClearNoPhoto:     () => void;
}) {
  return (
    <div className="flex items-center gap-2 flex-wrap">
      {/* Search */}
      <div className="relative flex-1 min-w-44">
        <Search
          size={13}
          className="absolute left-3 top-1/2 -translate-y-1/2 text-text-disabled pointer-events-none"
        />
        <input
          type="search"
          value={search}
          onChange={(e) => onSearch(e.target.value)}
          placeholder="Search products…"
          className="h-9 w-full rounded-full border border-border-subtle bg-card pl-9 pr-9 text-[13px] text-text-primary placeholder:text-text-disabled outline-none transition-colors focus:border-text-primary/30 focus:ring-1 focus:ring-text-primary/15"
        />
        {search && (
          <button
            type="button"
            onClick={() => onSearch("")}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-text-disabled hover:text-text-primary"
          >
            <X size={13} />
          </button>
        )}
      </div>

      {/* Category */}
      <DropdownChip
        active={categoryId !== "all"}
        icon={Layers3}
        label={activeCategoryName ?? "All categories"}
      >
        <DropdownItem
          active={categoryId === "all"}
          onSelect={() => onCategory("all")}
        >
          All categories
        </DropdownItem>
        <div className="my-1 h-px bg-border-subtle" />
        {categories.map((c: any) => (
          <DropdownItem
            key={c.id}
            active={categoryId === c.id}
            onSelect={() => onCategory(c.id)}
          >
            {c.name}
          </DropdownItem>
        ))}
      </DropdownChip>

      {/* Status */}
      <DropdownChip
        active={statusId !== "all"}
        label={statusId === "all" ? "Any status" : activeStatusLabel}
      >
        {STATUS_OPTIONS.map((s) => (
          <DropdownItem
            key={s.id}
            active={statusId === s.id}
            onSelect={() => onStatus(s.id)}
          >
            {s.label}
          </DropdownItem>
        ))}
      </DropdownChip>

      {/* Sort */}
      <DropdownChip
        active={sort !== "newest"}
        icon={ArrowUpDown}
        label={activeSortLabel}
      >
        {SORT_OPTIONS.map((s) => (
          <DropdownItem
            key={s.value}
            active={sort === s.value}
            onSelect={() => onSort(s.value)}
          >
            {s.label}
          </DropdownItem>
        ))}
      </DropdownChip>

      <div className="hidden sm:flex items-center gap-2 ml-auto">
        {/* Result count */}
        <span className="text-[11px] text-text-disabled tabular-nums">
          {resultCount === totalCount
            ? `${totalCount} ${totalCount === 1 ? "item" : "items"}`
            : `${resultCount} of ${totalCount}`}
        </span>

        {/* Group by category toggle (grid mode only) */}
        {viewMode === "grid" && (
          <button
            type="button"
            onClick={onToggleGroup}
            title={groupByCat ? "Show flat" : "Group by category"}
            className={cn(
              "h-7 px-2.5 rounded-full text-[11px] font-semibold transition-colors",
              groupByCat
                ? "bg-sunken text-text-primary"
                : "text-text-tertiary hover:text-text-primary hover:bg-hover",
            )}
          >
            Group
          </button>
        )}

        {/* View mode */}
        <div className="flex items-center rounded-full border border-border-subtle bg-card p-0.5 gap-0.5">
          {(
            [
              { mode: "grid", Icon: LayoutGrid, label: "Wall view" },
              { mode: "list", Icon: ListIcon, label: "List view"   },
            ] as const
          ).map(({ mode, Icon, label }) => (
            <button
              key={mode}
              type="button"
              title={label}
              onClick={() => onViewMode(mode as ViewMode)}
              className={cn(
                "h-7 w-7 rounded-full flex items-center justify-center transition-colors",
                viewMode === mode
                  ? "bg-sunken text-text-primary"
                  : "text-text-tertiary hover:text-text-primary hover:bg-hover",
              )}
            >
              <Icon size={13} strokeWidth={2} />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Dropdown chip primitive ────────────────────────────────────────────────

function DropdownChip({
  active,
  icon: Icon,
  label,
  children,
}: {
  active:   boolean;
  icon?:    React.ComponentType<{ size?: number; strokeWidth?: number; className?: string }>;
  label:    string;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  return (
    <div className="relative shrink-0" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={cn(
          "inline-flex h-9 items-center gap-1.5 rounded-full border bg-card px-3 text-[12px] font-semibold transition-colors",
          active
            ? "border-text-primary/30 text-text-primary"
            : "border-border-subtle text-text-secondary hover:text-text-primary hover:bg-hover",
        )}
      >
        {Icon && <Icon size={12} className="text-text-tertiary" />}
        <span className="truncate max-w-36">{label}</span>
        <ChevronDown size={11} className="text-text-tertiary" />
      </button>
      {open && (
        <div
          className="absolute right-0 top-full z-30 mt-2 min-w-52 rounded-xl border border-border-subtle bg-elevated p-1 shadow-[0_12px_32px_-8px_rgba(0,0,0,0.25)] max-h-80 overflow-y-auto thin-scrollbar"
          onClick={() => setOpen(false)}
        >
          {children}
        </div>
      )}
    </div>
  );
}

function DropdownItem({
  active,
  onSelect,
  children,
}: {
  active:   boolean;
  onSelect: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className={cn(
        "flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-[12.5px] transition-colors",
        active
          ? "bg-sunken text-text-primary font-semibold"
          : "text-text-secondary hover:bg-hover hover:text-text-primary",
      )}
    >
      <span
        className={cn(
          "flex h-4 w-4 shrink-0 items-center justify-center rounded-md border",
          active ? "border-text-primary bg-primary" : "border-border-subtle",
        )}
      >
        {active && <Check size={9} strokeWidth={3} className="text-primary-foreground" />}
      </span>
      <span className="truncate">{children}</span>
    </button>
  );
}

// ─── Filter chip (active-filter display) ────────────────────────────────────

function FilterChip({
  label,
  onClear,
}: {
  label:   string;
  onClear: () => void;
}) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-card border border-border-subtle px-2 py-1 text-[11px] font-medium text-text-secondary">
      {label}
      <button
        type="button"
        onClick={onClear}
        className="text-text-disabled hover:text-text-primary transition-colors"
      >
        <X size={10} />
      </button>
    </span>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// BULK ACTION BAR
// ═══════════════════════════════════════════════════════════════════════════

function BulkActionBar({
  count,
  onClear,
  onMarkFeatured,
  onUnmarkFeatured,
  onMakeAvailable,
  onMakeUnavailable,
  onDelete,
}: {
  count:             number;
  onClear:           () => void;
  onMarkFeatured:    () => void;
  onUnmarkFeatured:  () => void;
  onMakeAvailable:   () => void;
  onMakeUnavailable: () => void;
  onDelete:          () => void;
}) {
  return (
    <div className="flex items-center gap-2 rounded-full border border-text-primary/20 bg-card px-3 py-1.5 flex-wrap">
      <button
        type="button"
        onClick={onClear}
        className="flex h-7 w-7 items-center justify-center rounded-full text-text-tertiary hover:bg-hover hover:text-text-primary transition-colors"
        title="Clear selection"
      >
        <X size={13} />
      </button>
      <span className="text-[12px] font-semibold text-text-primary px-1">
        <span className="tabular-nums">{count}</span> selected
      </span>
      <div className="h-4 w-px bg-border-subtle" />
      <BulkButton onClick={onMakeAvailable} icon={Eye} label="Show" />
      <BulkButton onClick={onMakeUnavailable} icon={EyeOff} label="Hide" />
      <BulkButton onClick={onMarkFeatured} icon={Star} label="Feature" />
      <BulkButton onClick={onUnmarkFeatured} icon={StarOff} label="Unfeature" />
      <div className="h-4 w-px bg-border-subtle ml-auto" />
      <button
        type="button"
        onClick={onDelete}
        className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11.5px] font-semibold text-critical hover:bg-critical/10 transition-colors"
      >
        <Trash2 size={12} strokeWidth={2.25} />
        Delete
      </button>
    </div>
  );
}

function BulkButton({
  icon: Icon,
  label,
  onClick,
}: {
  icon:    React.ComponentType<{ size?: number; strokeWidth?: number }>;
  label:   string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11.5px] font-semibold text-text-secondary hover:bg-hover hover:text-text-primary transition-colors"
    >
      <Icon size={12} strokeWidth={2.25} />
      {label}
    </button>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// LIST FALLBACK (power-user dense table)
// ═══════════════════════════════════════════════════════════════════════════

function ProductList({
  products,
  selected,
  onToggleSelect,
  onNavigate,
  onToggleAvailability,
  onToggleFeatured,
}: {
  products:             Product[];
  selected:             Set<string>;
  onToggleSelect:       (id?: string) => void;
  onNavigate:           (id?: string) => void;
  onToggleAvailability: (id?: string, current?: boolean) => void;
  onToggleFeatured:     (id?: string, current?: boolean) => void;
}) {
  return (
    <div className="overflow-hidden rounded-xl border border-border-subtle">
      <div className="hidden sm:grid grid-cols-[36px_1fr_140px_120px_120px_100px] items-center gap-3 border-b border-border-subtle bg-sunken/30 px-3 py-2 text-[10px] font-bold uppercase tracking-[0.18em] text-text-disabled">
        <div />
        <div>Product</div>
        <div>Category</div>
        <div className="text-right">Price</div>
        <div>Status</div>
        <div />
      </div>
      {products.map((p, i) => {
        const photo = getProductPhoto(p);
        const status = getProductStatus(p);
        const active = isProductActive(p);
        const cat = getProductCategory(p);
        const price = getProductPrice(p);
        const isAvailable = p.isAvailable !== false;
        const isSelected = !!p.id && selected.has(p.id);
        return (
          <div
            key={p.id ?? i}
            className={cn(
              "group sm:grid sm:grid-cols-[36px_1fr_140px_120px_120px_100px] flex flex-col sm:flex-row sm:items-center gap-3 px-3 py-2.5 transition-colors",
              i < products.length - 1 && "border-b border-border-subtle",
              isSelected ? "bg-sunken/60" : "bg-background hover:bg-hover",
            )}
          >
            <div className="hidden sm:flex items-center justify-center">
              <button
                type="button"
                onClick={() => onToggleSelect(p.id)}
                className={cn(
                  "flex h-4 w-4 items-center justify-center rounded-md border transition-colors",
                  isSelected
                    ? "border-text-primary bg-primary"
                    : "border-border-subtle bg-card hover:border-text-primary/40",
                )}
              >
                {isSelected && (
                  <Check size={10} strokeWidth={3} className="text-primary-foreground" />
                )}
              </button>
            </div>

            <button
              type="button"
              onClick={() => onNavigate(p.id)}
              className="flex items-center gap-2.5 min-w-0 text-left"
            >
              <div className="h-9 w-9 shrink-0 rounded-lg bg-sunken overflow-hidden">
                {photo ? (
                  <img src={photo} alt="" className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-text-disabled">
                    <ImageIcon size={12} />
                  </div>
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <p
                    className={cn(
                      "text-[13px] font-semibold truncate",
                      active ? "text-text-primary" : "text-text-disabled",
                    )}
                  >
                    {p.name ?? "Untitled"}
                  </p>
                  {p.isFeatured && (
                    <Star
                      size={11}
                      strokeWidth={2.25}
                      className="text-text-primary fill-text-primary shrink-0"
                    />
                  )}
                </div>
                {p.description && (
                  <p className="text-[11px] text-text-disabled truncate mt-0.5">
                    {p.description}
                  </p>
                )}
              </div>
            </button>

            <div className="hidden sm:block text-[12px] text-text-tertiary truncate">
              {cat}
            </div>

            <div className="hidden sm:block text-right text-[13px] font-semibold tabular-nums text-text-primary">
              {formatCurrency(price)}
            </div>

            <div className="hidden sm:flex items-center gap-2">
              <StatusDot status={status} isAvailable={isAvailable} />
              <span className="text-[11.5px] font-semibold text-text-tertiary">
                {labelFor(status, isAvailable)}
              </span>
            </div>

            <div className="hidden sm:flex items-center justify-end gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
              <button
                type="button"
                title={isAvailable ? "Hide" : "Show"}
                onClick={() => onToggleAvailability(p.id, isAvailable)}
                className="flex h-7 w-7 items-center justify-center rounded-md text-text-disabled hover:text-text-primary hover:bg-hover transition-colors"
              >
                {isAvailable ? (
                  <Eye size={13} strokeWidth={2} />
                ) : (
                  <EyeOff size={13} strokeWidth={2} />
                )}
              </button>
              <button
                type="button"
                title={p.isFeatured ? "Unfeature" : "Feature"}
                onClick={() => onToggleFeatured(p.id, !!p.isFeatured)}
                className={cn(
                  "flex h-7 w-7 items-center justify-center rounded-md transition-colors",
                  p.isFeatured
                    ? "text-text-primary hover:bg-sunken"
                    : "text-text-disabled hover:text-text-primary hover:bg-hover",
                )}
              >
                <Star size={13} strokeWidth={2} />
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// EMPTY + SKELETON
// ═══════════════════════════════════════════════════════════════════════════

function EmptyState({
  totalProducts,
  hasFilters,
  onClearFilters,
  onAddNew,
}: {
  totalProducts:  number;
  hasFilters:     boolean;
  onClearFilters: () => void;
  onAddNew:       () => void;
}) {
  const truly = totalProducts === 0;

  return (
    <div className="rounded-2xl border border-dashed border-border-subtle bg-card/40 px-6 py-16 text-center">
      <p className="font-display text-[18px] font-extrabold text-text-primary tracking-tight">
        {truly ? "Nothing in your catalog yet" : "No matches"}
      </p>
      <p className="mt-1.5 text-[12.5px] text-text-tertiary max-w-sm mx-auto">
        {truly
          ? "Add your first product to start selling on the marketplace."
          : "Try a different search or clear the filters."}
      </p>
      <div className="mt-5 flex items-center justify-center gap-2">
        {!truly && hasFilters && (
          <button
            type="button"
            onClick={onClearFilters}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border-subtle bg-card px-4 text-[12px] font-semibold text-text-secondary hover:bg-hover hover:text-text-primary transition-colors"
          >
            Clear filters
          </button>
        )}
        <button
          type="button"
          onClick={onAddNew}
          className="inline-flex h-9 items-center gap-1.5 rounded-full bg-growth px-4 text-[12px] font-semibold text-growth-foreground hover:bg-growth/90 transition-colors"
        >
          <Plus size={13} strokeWidth={2.5} />
          New product
        </button>
      </div>
    </div>
  );
}

function WallSkeleton() {
  return (
    <div className="space-y-10">
      {Array.from({ length: 2 }).map((_, s) => (
        <div key={s}>
          <div className="flex items-baseline gap-3 mb-3">
            <div className="h-3.5 w-20 rounded bg-sunken animate-pulse" />
            <div className="h-3 w-6 rounded bg-sunken animate-pulse" />
            <div className="flex-1 h-px bg-border-subtle" />
          </div>
          <div className="grid gap-4 grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5">
            {Array.from({ length: 5 }).map((_, i) => (
              <div
                key={i}
                className="rounded-2xl overflow-hidden border border-border-subtle bg-card animate-pulse"
              >
                <div className="aspect-[4/5] bg-sunken" />
                <div className="px-3.5 py-3 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="h-3 w-2/3 rounded bg-sunken" />
                    <div className="h-3 w-12 rounded bg-sunken" />
                  </div>
                  <div className="h-2.5 w-1/3 rounded bg-sunken" />
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
