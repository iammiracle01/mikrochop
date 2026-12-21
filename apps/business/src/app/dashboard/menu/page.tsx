'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Plus } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  useProducts,
  useBootstrapCategories,
  useToggleAvailability,
  useToggleFeatured,
  useUpdateProductStatus,
} from '@/lib/hooks/use-dashboard';
import { asArray } from '../_components/resource-page';

import { Skeleton } from '@/components/ui/skeleton';

import {
  type Product,
  type ProductStatus,
  getProductStatus,
  getProductPrice,
  getDiscount,
} from '../products/_components/product-primitives';
import { MenuCard } from './_components/menu-card';
import { MenuListRow } from './_components/menu-list-row';
import {
  StatusDropdown,
  SortDropdown,
  DietaryDropdown,
  AllergenDropdown,
  SpiceLevelDropdown,
  PriceRangeDropdown,
  PrepTimeDropdown,
  OnSaleToggle,
  ViewModeToggle,
  RefreshButton,
  ActiveFilters,
  type StatusFilter,
  type SortOption,
  type ViewMode,
  type PrepTimeFilter,
  type SpiceLevelFilter,
} from './_components/menu-filters';

function isOnMenu(p: Product): boolean {
  return p.isAvailable !== false && getProductStatus(p) !== 'INACTIVE';
}

// ── A tree node rendered in the content area ───────────────────────────────
interface RootNode {
  id:          string;
  label:       string;
  sortKey:     string;
  description: string | null;
  icon:        string | null;
  direct:      Product[];
  children:    SubNode[];
}

interface SubNode {
  id:          string;
  label:       string;
  sortKey:     string;
  description: string | null;
  items:       Product[];
  isLast:      boolean;
}

const numPrice = (p: Product): number => {
  const v = getProductPrice(p);
  if (typeof v === 'number') return v;
  if (typeof v === 'string') return parseFloat(v) || 0;
  return 0;
};

export default function MenuPage() {
  const router = useRouter();

  const productsQuery  = useProducts({ limit: 100 });
  const categoriesData = useBootstrapCategories() ?? [];
  const products       = asArray<Product>(productsQuery.data);

  const toggleAvailability = useToggleAvailability();
  const toggleFeatured     = useToggleFeatured();
  const changeStatus       = useUpdateProductStatus();

  const [catFilter, setCatFilter]           = useState('all');
  const [statusFilter, setStatusFilter]     = useState<StatusFilter>('all');
  const [sortOption, setSortOption]         = useState<SortOption>('name-asc');
  const [dietaryFilters, setDietaryFilters] = useState<string[]>([]);
  const [priceMin, setPriceMin]               = useState('');
  const [priceMax, setPriceMax]               = useState('');
  const [allergenFilters, setAllergenFilters] = useState<string[]>([]);
  const [spiceLevelFilter, setSpiceLevelFilter] = useState<SpiceLevelFilter>('all');
  const [prepTimeFilter, setPrepTimeFilter]   = useState<PrepTimeFilter>('all');
  const [onSale, setOnSale]                   = useState(false);
  const [viewMode, setViewMode]               = useState<ViewMode>('grid');

  const menuProducts = useMemo(() => products.filter(isOnMenu), [products]);

  // ── Flat category map ────────────────────────────────────────────────────
  const categoryMap = useMemo(() => {
    const map = new Map<string, any>();
    (categoriesData as any[])?.forEach((c: any) => map.set(c.id, c));
    return map;
  }, [categoriesData]);

  const rootCategories = useMemo(
    () => (categoriesData as any[])?.filter((c: any) => !c.parentId) ?? [],
    [categoriesData],
  );

  const getRootId = (catId: string): string => {
    const cat = categoryMap.get(catId);
    if (!cat) return catId;
    if (!cat.parentId) return cat.id;
    const parent = categoryMap.get(cat.parentId);
    if (!parent?.parentId) return parent?.id ?? cat.parentId;
    return categoryMap.get(parent.parentId)?.id ?? parent.id;
  };

  // ── Category tabs ────────────────────────────────────────────────────────
  const categoryTabs = useMemo(() => {
    const counts = new Map<string, number>();
    menuProducts.forEach(p => {
      const catId = p.category?.id ?? p.categoryId;
      if (!catId) return;
      const rootId = getRootId(catId);
      counts.set(rootId, (counts.get(rootId) ?? 0) + 1);
    });
    return [
      { id: 'all', name: 'All', icon: null, description: null, count: menuProducts.length },
      ...rootCategories
        .map((c: any) => ({ id: c.id, name: c.name, icon: c.icon ?? null, description: c.description ?? null, count: counts.get(c.id) ?? 0 }))
        .filter(t => t.count > 0),
    ];
  }, [rootCategories, menuProducts, categoryMap]);

  // ── Status + dietary filter + sort ───────────────────────────────────────
  const statusFiltered = useMemo(() => {
    let r = menuProducts;

    switch (statusFilter) {
      case 'available':    r = r.filter(p => getProductStatus(p) === 'ACTIVE');       break;
      case 'out_of_stock': r = r.filter(p => getProductStatus(p) === 'OUT_OF_STOCK'); break;
      case 'seasonal':     r = r.filter(p => getProductStatus(p) === 'SEASONAL');     break;
      case 'featured':     r = r.filter(p => p.isFeatured === true);                  break;
    }

    if (dietaryFilters.includes('vegetarian'))  r = r.filter(p => p.isVegetarian === true);
    if (dietaryFilters.includes('vegan'))        r = r.filter(p => p.isVegan === true);
    if (dietaryFilters.includes('gluten-free'))  r = r.filter(p => p.isGlutenFree === true);
    if (dietaryFilters.includes('halal'))        r = r.filter(p => p.isHalal === true);
    if (dietaryFilters.includes('kosher'))       r = r.filter(p => p.isKosher === true);

    if (allergenFilters.length > 0) {
      r = r.filter(p =>
        !allergenFilters.some(a =>
          (p.allergens ?? []).some(pa => pa.toLowerCase().includes(a.toLowerCase()))
        )
      );
    }

    switch (spiceLevelFilter) {
      case 'no-spice': r = r.filter(p => !p.spiceLevel || p.spiceLevel === 0);                  break;
      case '1-plus':   r = r.filter(p => p.spiceLevel != null && p.spiceLevel >= 1);            break;
      case '2-plus':   r = r.filter(p => p.spiceLevel != null && p.spiceLevel >= 2);            break;
      case '3-plus':   r = r.filter(p => p.spiceLevel != null && p.spiceLevel >= 3);            break;
    }

    if (priceMin !== '') r = r.filter(p => numPrice(p) >= Number(priceMin));
    if (priceMax !== '') r = r.filter(p => numPrice(p) <= Number(priceMax));

    if (onSale) r = r.filter(p => getDiscount(p) !== null);

    switch (prepTimeFilter) {
      case 'quick':    r = r.filter(p => p.prepTime != null && p.prepTime < 15);              break;
      case 'standard': r = r.filter(p => p.prepTime != null && p.prepTime >= 15 && p.prepTime <= 30); break;
      case 'slow':     r = r.filter(p => p.prepTime != null && p.prepTime > 30);              break;
    }

    return [...r].sort((a, b) => {
      switch (sortOption) {
        case 'name-asc':   return (a.name ?? '').localeCompare(b.name ?? '');
        case 'name-desc':  return (b.name ?? '').localeCompare(a.name ?? '');
        case 'price-asc':  return numPrice(a) - numPrice(b);
        case 'price-desc': return numPrice(b) - numPrice(a);
        case 'availability': {
          const aOk = getProductStatus(a) === 'ACTIVE' ? 1 : 0;
          const bOk = getProductStatus(b) === 'ACTIVE' ? 1 : 0;
          return bOk - aOk;
        }
        default: return 0;
      }
    });
  }, [menuProducts, statusFilter, dietaryFilters, allergenFilters, spiceLevelFilter, sortOption, priceMin, priceMax, prepTimeFilter, onSale]);

  // ── Build tree nodes ──────────────────────────────────────────────────────
  const tree = useMemo((): RootNode[] => {
    const rootDirect  = new Map<string, Product[]>();
    const subProducts = new Map<string, Product[]>();

    statusFiltered.forEach(p => {
      const catId = p.category?.id ?? p.categoryId;
      if (!catId) return;
      const cat = categoryMap.get(catId);
      if (!cat) return;

      if (catFilter !== 'all') {
        const rootId = getRootId(catId);
        if (rootId !== catFilter) return;
      }

      if (!cat.parentId) {
        if (!rootDirect.has(cat.id)) rootDirect.set(cat.id, []);
        rootDirect.get(cat.id)!.push(p);
      } else {
        if (!subProducts.has(cat.id)) subProducts.set(cat.id, []);
        subProducts.get(cat.id)!.push(p);
      }
    });

    const rootsToShow = catFilter === 'all'
      ? rootCategories
      : rootCategories.filter((c: any) => c.id === catFilter);

    const nodes: RootNode[] = [];

    rootsToShow.forEach((root: any) => {
      const direct = rootDirect.get(root.id) ?? [];
      const subs = (categoriesData as any[])
        .filter((c: any) => c.parentId === root.id && subProducts.has(c.id))
        .sort((a: any, b: any) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));

      const children: SubNode[] = subs.map((sub: any, i: number) => ({
        id:          sub.id,
        label:       sub.name,
        sortKey:     String(sub.sortOrder ?? 0).padStart(6, '0'),
        description: (sub as any).description ?? null,
        items:       subProducts.get(sub.id) ?? [],
        isLast:      i === subs.length - 1,
      }));

      if (direct.length === 0 && children.length === 0) return;

      nodes.push({
        id:          root.id,
        label:       root.name,
        sortKey:     String(root.sortOrder ?? 0).padStart(6, '0'),
        description: (root as any).description ?? null,
        icon:        (root as any).icon ?? null,
        direct,
        children,
      });
    });

    return nodes.sort((a, b) => a.sortKey.localeCompare(b.sortKey));
  }, [statusFiltered, catFilter, categoryMap, rootCategories, categoriesData]);

  const totalFiltered = useMemo(() =>
    tree.reduce((n, root) =>
      n + root.direct.length + root.children.reduce((m, s) => m + s.items.length, 0), 0),
    [tree],
  );

  const DEFAULT_DESC = 'Manage your menu — add products, set pricing, and control what customers see.';
  const headerDesc = catFilter === 'all'
    ? DEFAULT_DESC
    : categoryTabs.find(t => t.id === catFilter)?.description ?? DEFAULT_DESC;

  const hasFilters =
    statusFilter !== 'all' || sortOption !== 'name-asc' ||
    dietaryFilters.length > 0 || catFilter !== 'all' ||
    allergenFilters.length > 0 || spiceLevelFilter !== 'all' ||
    priceMin !== '' || priceMax !== '' || prepTimeFilter !== 'all' || onSale;

  const clearFilters = () => {
    setStatusFilter('all');
    setSortOption('name-asc');
    setDietaryFilters([]);
    setAllergenFilters([]);
    setSpiceLevelFilter('all');
    setCatFilter('all');
    setPriceMin('');
    setPriceMax('');
    setPrepTimeFilter('all');
    setOnSale(false);
  };

  const handleToggleAvailability = (productId: string, isAvailable: boolean) =>
    toggleAvailability.mutate({ productId, isAvailable });
  const handleToggleFeatured = (productId: string, isFeatured: boolean) =>
    toggleFeatured.mutate({ productId, isFeatured });
  const handleChangeStatus = (productId: string, status: ProductStatus) =>
    changeStatus.mutate({ productId, status });
  const handleEdit = (productId: string) =>
    router.push(`/dashboard/products/${productId}/edit`);

  const itemProps = {
    onToggleAvailability: handleToggleAvailability,
    onToggleFeatured:     handleToggleFeatured,
    onChangeStatus:       handleChangeStatus,
    onEdit:               handleEdit,
  };

  return (
    <div className="max-w-7xl mx-auto">

      {/* ── Editorial intro — description + CTA, title lives on the topbar. ── */}
      <div className="px-4 sm:px-6 pt-7 pb-5">
        <header className="flex flex-wrap items-start justify-between gap-4">
          <p className="text-[13px] text-text-secondary max-w-md leading-relaxed transition-opacity duration-200">
            {headerDesc}
          </p>

          <button
            type="button"
            onClick={() => router.push('/dashboard/products/new')}
            className="group inline-flex h-10 items-center gap-2 rounded-full bg-growth px-5 text-[12.5px] font-semibold text-growth-foreground shadow-[0_1px_3px_-1px_rgba(0,0,0,0.25),inset_0_1px_0_rgba(255,255,255,0.08)] transition-all duration-150 hover:bg-growth/90 active:scale-[0.99]"
          >
            <Plus size={14} strokeWidth={2.5} />
            Add item
          </button>
        </header>
      </div>

      {/* ── Sticky category tabs ─────────────────────────────────────────── */}
      <div className="sticky top-14 z-10 bg-background/85 backdrop-blur-md border-y border-border-subtle">
        <div className="px-4 sm:px-6 flex items-center gap-2">
          {/* Scrollable tabs */}
          <div className="flex items-center flex-1 min-w-0 overflow-x-auto overflow-y-hidden [&::-webkit-scrollbar]:hidden">
            {categoryTabs.map(tab => {
              const active = catFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setCatFilter(tab.id)}
                  className={cn(
                    'relative h-10 px-4 whitespace-nowrap text-[12.5px] font-semibold',
                    'transition-colors flex items-center gap-2 shrink-0',
                    active
                      ? 'text-text-primary'
                      : 'text-text-tertiary hover:text-text-primary',
                  )}
                >
                  {tab.name}
                  <span className={cn(
                    'text-[10.5px] font-bold tabular-nums tracking-tight',
                    active ? 'text-text-secondary' : 'text-text-disabled',
                  )}>
                    {tab.count}
                  </span>
                  {active && (
                    <span className="absolute bottom-0 left-3 right-3 h-0.5 rounded-full bg-growth" />
                  )}
                </button>
              );
            })}
          </div>

          {/* Pinned right: count + refresh + view toggle */}
          <div className="flex items-center gap-2 shrink-0">
            <span className="text-[11px] text-text-tertiary tabular-nums hidden sm:block">
              {totalFiltered} item{totalFiltered !== 1 ? 's' : ''}
            </span>
            <div className="h-4 w-px bg-border-subtle hidden sm:block" />
            <RefreshButton isFetching={productsQuery.isFetching} onRefresh={() => productsQuery.refetch()} />
            <ViewModeToggle value={viewMode} onChange={setViewMode} />
          </div>
        </div>
      </div>

      {/* ── Filter bar (under the sticky tabs) ──────────────────────────── */}
      <div className="px-4 sm:px-6 pt-5 space-y-2">
        {/* Scrollable filter chips */}
        <div className="flex items-center gap-2 overflow-x-auto overflow-y-hidden [&::-webkit-scrollbar]:hidden -mx-1 px-1 py-0.5">
          <StatusDropdown value={statusFilter} onChange={setStatusFilter} />
          <SortDropdown value={sortOption} onChange={setSortOption} />
          <DietaryDropdown value={dietaryFilters} onChange={setDietaryFilters} />
          <AllergenDropdown value={allergenFilters} onChange={setAllergenFilters} />
          <SpiceLevelDropdown value={spiceLevelFilter} onChange={setSpiceLevelFilter} />
          <PriceRangeDropdown min={priceMin} max={priceMax} onChangeMin={setPriceMin} onChangeMax={setPriceMax} />
          <PrepTimeDropdown value={prepTimeFilter} onChange={setPrepTimeFilter} />
          <OnSaleToggle value={onSale} onChange={setOnSale} />
        </div>

        {/* Active filter pills */}
        <ActiveFilters
          statusFilter={statusFilter}
          categoryFilter={catFilter}
          catOptions={categoryTabs.map(t => ({ value: t.id, label: t.name }))}
          sort={sortOption}
          dietaryFilters={dietaryFilters}
          priceMin={priceMin}
          priceMax={priceMax}
          allergenFilters={allergenFilters}
          spiceLevelFilter={spiceLevelFilter}
          prepTimeFilter={prepTimeFilter}
          onClearStatus={() => setStatusFilter('all')}
          onClearCategory={() => setCatFilter('all')}
          onClearSort={() => setSortOption('name-asc')}
          onClearDietary={key => setDietaryFilters(prev => prev.filter(k => k !== key))}
          onClearAllergen={key => setAllergenFilters(prev => prev.filter(k => k !== key))}
          onClearSpiceLevel={() => setSpiceLevelFilter('all')}
          onClearPrice={() => { setPriceMin(''); setPriceMax(''); }}
          onClearPrepTime={() => setPrepTimeFilter('all')}
          onSale={onSale}
          onClearOnSale={() => setOnSale(false)}
          onClearAll={clearFilters}
        />
      </div>

      {/* ── Content ─────────────────────────────────────────────────────── */}
      <div className="px-4 sm:px-6 pt-5 pb-10">
        {productsQuery.isLoading ? (
          <MenuSkeleton viewMode={viewMode} />
        ) : totalFiltered === 0 ? (
          <EmptyMenu hasFilters={hasFilters} onClear={clearFilters} />
        ) : (
          <div className="space-y-14">
            {tree.map((root, idx) => (
              <RootSection
                key={root.id}
                root={root}
                index={idx}
                viewMode={viewMode}
                showRootLabel={catFilter === 'all'}
                {...itemProps}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Root Section ─────────────────────────────────────────────────────────

interface RootSectionProps {
  root:                 RootNode;
  viewMode:             ViewMode;
  showRootLabel:        boolean;
  onToggleAvailability: (id: string, v: boolean) => void;
  onToggleFeatured:     (id: string, v: boolean) => void;
  onChangeStatus:       (id: string, s: ProductStatus) => void;
  onEdit:               (id: string) => void;
}

function RootSection({
  root,
  viewMode,
  index,
  showRootLabel,
  onToggleAvailability,
  onToggleFeatured,
  onChangeStatus,
  onEdit,
}: RootSectionProps & { index: number }) {
  const totalItems = root.direct.length + root.children.reduce((n, s) => n + s.items.length, 0);
  const hasChildren = root.children.length > 0;
  const anchor = String(index + 1).padStart(2, '0');

  return (
    <section className="space-y-5">

      {showRootLabel && (
        <div className="space-y-2">
          <div className="flex items-baseline gap-4">
            <span className="font-display text-[40px] font-black leading-none tracking-tight text-text-primary/12 sm:text-[48px] tabular-nums">
              {anchor}
            </span>
            <span className="h-px flex-1 self-end bg-border-subtle" />
            <span className="text-[10.5px] font-bold uppercase tracking-[0.18em] text-text-tertiary tabular-nums">
              {totalItems} item{totalItems !== 1 ? 's' : ''}
            </span>
          </div>
          <div className="flex items-baseline gap-2.5">
            {root.icon && (
              <span className="text-lg leading-none shrink-0 select-none">{root.icon}</span>
            )}
            <h2 className="font-display text-[20px] font-extrabold leading-tight tracking-tight text-text-primary">
              {root.label}
            </h2>
          </div>
          {root.description && (
            <p className="text-[12px] text-text-tertiary line-clamp-1">
              {root.description}
            </p>
          )}
        </div>
      )}

      {root.direct.length > 0 && (
        <ProductGrid
          items={root.direct}
          viewMode={viewMode}
          onToggleAvailability={onToggleAvailability}
          onToggleFeatured={onToggleFeatured}
          onChangeStatus={onChangeStatus}
          onEdit={onEdit}
        />
      )}

      {hasChildren && (
        <div className="relative ml-3 space-y-6">
          <div className="absolute left-0 top-3 bottom-3 w-px bg-border" />
          {root.children.map(sub => (
            <SubSection
              key={sub.id}
              sub={sub}
              viewMode={viewMode}
              onToggleAvailability={onToggleAvailability}
              onToggleFeatured={onToggleFeatured}
              onChangeStatus={onChangeStatus}
              onEdit={onEdit}
            />
          ))}
        </div>
      )}
    </section>
  );
}

// ─── Sub Section ──────────────────────────────────────────────────────────

interface SubSectionProps {
  sub:                  SubNode;
  viewMode:             ViewMode;
  onToggleAvailability: (id: string, v: boolean) => void;
  onToggleFeatured:     (id: string, v: boolean) => void;
  onChangeStatus:       (id: string, s: ProductStatus) => void;
  onEdit:               (id: string) => void;
}

function SubSection({
  sub,
  viewMode,
  onToggleAvailability,
  onToggleFeatured,
  onChangeStatus,
  onEdit,
}: SubSectionProps) {
  const orderableCount = sub.items.filter(p => getProductStatus(p) === 'ACTIVE').length;

  return (
    <div className="pl-6">
      <div className="absolute left-0 mt-2.5 w-5 h-px bg-border" />

      <div className={cn("mb-3", sub.description && "space-y-0.5")}>
        <div className="flex items-center gap-2.5">
          <div className="absolute left-4.5 mt-1.75 size-1.5 rounded-full bg-muted-foreground/30 ring-2 ring-background" />

          <h3 className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground/50">
            {sub.label}
          </h3>

          <span className="text-[10px] tabular-nums text-muted-foreground/40 bg-muted/60 rounded-full px-1.5 py-px">
            {sub.items.length}
          </span>

          {orderableCount < sub.items.length && (
            <span className={cn(
              'text-[10px] tabular-nums rounded-full px-1.5 py-px',
              orderableCount === 0
                ? 'bg-critical/10 text-critical'
                : 'bg-sunken text-text-secondary',
            )}>
              {orderableCount}/{sub.items.length} orderable
            </span>
          )}
        </div>

        {sub.description && (
          <p className="text-[10px] text-muted-foreground/50 line-clamp-1 ml-0.5">
            {sub.description}
          </p>
        )}
      </div>

      <ProductGrid
        items={sub.items}
        viewMode={viewMode}
        onToggleAvailability={onToggleAvailability}
        onToggleFeatured={onToggleFeatured}
        onChangeStatus={onChangeStatus}
        onEdit={onEdit}
      />
    </div>
  );
}

// ─── Product Grid / List ──────────────────────────────────────────────────

interface ProductGridProps {
  items:                Product[];
  viewMode:             ViewMode;
  onToggleAvailability: (id: string, v: boolean) => void;
  onToggleFeatured:     (id: string, v: boolean) => void;
  onChangeStatus:       (id: string, s: ProductStatus) => void;
  onEdit:               (id: string) => void;
}

function ProductGrid({
  items, viewMode,
  onToggleAvailability, onToggleFeatured, onChangeStatus, onEdit,
}: ProductGridProps) {
  if (viewMode === 'grid') {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
        {items.map(item => (
          <MenuCard
            key={item.id ?? item.name}
            item={item}
            onToggleAvailability={onToggleAvailability}
            onToggleFeatured={onToggleFeatured}
            onChangeStatus={onChangeStatus}
            onEdit={onEdit}
          />
        ))}
      </div>
    );
  }
  const n = items.length;
  const listCols = n === 1 ? 'grid-cols-1'
    : n === 2 ? 'grid-cols-1 sm:grid-cols-2'
    : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3';

  return (
    <div className={cn('grid gap-2', listCols)}>
      {items.map(item => (
        <MenuListRow
          key={item.id ?? item.name}
          item={item}
          onToggleAvailability={onToggleAvailability}
          onToggleFeatured={onToggleFeatured}
          onChangeStatus={onChangeStatus}
          onEdit={onEdit}
        />
      ))}
    </div>
  );
}

// ─── Skeleton ─────────────────────────────────────────────────────────────

function MenuSkeleton({ viewMode }: { viewMode: ViewMode }) {
  if (viewMode === 'list') {
    return (
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 9 }).map((_, i) => (
          <div key={i} className="flex items-center gap-3 p-3 rounded-2xl border border-border bg-card">
            <Skeleton className="size-11 rounded-xl shrink-0" />
            <div className="flex-1 space-y-1.5 min-w-0">
              <Skeleton className="h-3.5 w-28" />
              <Skeleton className="h-2.5 w-20" />
            </div>
            <div className="shrink-0 flex flex-col items-end gap-1.5">
              <Skeleton className="h-4 w-12" />
              <div className="flex gap-1">
                <Skeleton className="size-5 rounded-md" />
                <Skeleton className="size-5 rounded-md" />
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  }
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
      {Array.from({ length: 10 }).map((_, i) => (
        <div key={i} className="rounded-2xl overflow-hidden border border-border bg-card">
          <Skeleton className="aspect-video w-full" />
          <div className="p-3 space-y-2.5">
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="h-3 w-full" />
            <Skeleton className="h-3 w-3/4" />
            <div className="flex gap-1.5">
              <Skeleton className="h-4 w-8 rounded-full" />
              <Skeleton className="h-4 w-12 rounded-full" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

// ─── Empty ────────────────────────────────────────────────────────────────

function EmptyMenu({ hasFilters, onClear }: { hasFilters: boolean; onClear: () => void }) {
  const router = useRouter();
  return (
    <div className="border-y border-border-subtle py-16">
      <div className="mx-auto max-w-md space-y-5 text-center">
        <div className="flex items-baseline justify-center gap-4">
          <span className="font-display text-[56px] font-black leading-none tracking-tight text-text-primary/12 tabular-nums">
            00
          </span>
          <span className="h-px w-10 self-end bg-primary/15" />
        </div>
        <div className="space-y-2">
          <h2 className="font-display text-[22px] font-extrabold leading-tight tracking-tight text-text-primary">
            {hasFilters ? 'No items match your filters' : 'Nothing on the menu yet'}
          </h2>
          <p className="text-[13px] text-text-secondary">
            {hasFilters
              ? 'Try adjusting your filters or clearing them.'
              : 'Add your first menu item to start serving customers.'}
          </p>
        </div>
        <div className="flex items-center justify-center gap-3 pt-1">
          {hasFilters && (
            <button
              type="button"
              onClick={onClear}
              className="inline-flex h-10 items-center gap-2 rounded-full border border-border-subtle bg-card px-5 text-[12.5px] font-semibold text-text-secondary hover:bg-hover hover:text-text-primary transition-colors"
            >
              Clear filters
            </button>
          )}
          <button
            type="button"
            onClick={() => router.push('/dashboard/products/new')}
            className="group inline-flex h-10 items-center gap-2 rounded-full bg-growth px-5 text-[12.5px] font-semibold text-growth-foreground shadow-[0_1px_3px_-1px_rgba(0,0,0,0.25),inset_0_1px_0_rgba(255,255,255,0.08)] hover:bg-growth/90 transition-colors"
          >
            <Plus size={14} strokeWidth={2.5} />
            Add item
          </button>
        </div>
      </div>
    </div>
  );
}
