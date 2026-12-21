// app/dashboard/categories/page.tsx
"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Layers3,
  Package,
  Plus,
  ArrowRight,
  ChevronRight,
  ChevronDown,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Card } from "@/components/ui/card";
import { useCategories } from "@/lib/hooks/use-dashboard";
import { asArray } from "../_components/resource-page";
import {
  SearchInput,
  RefreshButton,
  ViewModeToggle,
  type ViewMode,
} from "./_components/category-filters";
import type { Category, CategoryChild } from "./_components/category-primitives";
import {
  CategoryStatusBadge,
  formatDate,
} from "./_components/category-primitives";

// ─── Types ─────────────────────────────────────────────────────────────────────

type StatusFilter = "all" | "active" | "inactive";
type CategoryNode = Category & { kids: CategoryChild[] };

// ─── Status tabs ───────────────────────────────────────────────────────────────

// Editorial: no per-status dot color, no rainbow.
const STATUS_TABS = [
  { value: "all" as const, label: "All" },
  { value: "active" as const, label: "Active" },
  { value: "inactive" as const, label: "Inactive" },
];

// ─── Page ──────────────────────────────────────────────────────────────────────

export default function CategoriesPage() {
  const router = useRouter();
  const categoriesQuery = useCategories();
  const categories = asArray<Category>(categoriesQuery.data);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [viewMode, setViewMode] = useState<ViewMode>("grid");

  const treeNodes = useMemo<CategoryNode[]>(
    () =>
      categories.map((c) => ({
        ...c,
        kids: [...(c.children ?? [])].sort(
          (a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0),
        ),
      })),
    [categories],
  );

  const filteredNodes = useMemo(() => {
    const matchesStatus = (c: Category | CategoryChild) => {
      if (statusFilter === "active") return c.isActive !== false;
      if (statusFilter === "inactive") return c.isActive === false;
      return true;
    };
    const matchesSearch = (c: Category | CategoryChild) => {
      if (!search.trim()) return true;
      const q = search.trim().toLowerCase();
      return (
        (c.name ?? "").toLowerCase().includes(q) ||
        ((c as Category).description ?? "").toLowerCase().includes(q)
      );
    };
    const matches = (c: Category | CategoryChild) =>
      matchesStatus(c) && matchesSearch(c);

    return treeNodes
      .map((node) => ({ ...node, kids: node.kids.filter(matches) }))
      .filter((node) => matches(node) || node.kids.length > 0);
  }, [treeNodes, statusFilter, search]);

  const stats = useMemo(() => {
    const allSubs = categories.flatMap((c) => c.children ?? []);
    const all = [...categories, ...allSubs];
    return {
      total: all.length,
      parents: categories.length,
      subs: allSubs.length,
      active: all.filter((c) => c.isActive !== false).length,
      inactive: all.filter((c) => c.isActive === false).length,
    };
  }, [categories]);

  const navigate = (id: string) => router.push(`/dashboard/categories/${id}`);
  const hasFilters = statusFilter !== "all" || search.trim() !== "";

  return (
    <div className="max-w-7xl mx-auto">

      {/* ── Working-surface lite header ── */}
      <div className="px-4 sm:px-6 pt-7 pb-5 space-y-4">
        <header className="flex flex-wrap items-start justify-between gap-4">
          <p className="text-[13px] text-text-secondary max-w-md leading-relaxed">
            Organize your menu into browsable groups so customers can find
            related products together.
          </p>

          <button
            type="button"
            onClick={() => router.push("/dashboard/categories/new")}
            className="group inline-flex h-10 items-center gap-2 rounded-full bg-growth px-5 text-[12.5px] font-semibold text-growth-foreground shadow-[0_1px_3px_-1px_rgba(0,0,0,0.25),inset_0_1px_0_rgba(255,255,255,0.08)] transition-all duration-150 hover:bg-growth/90 active:scale-[0.99]"
          >
            <Plus size={14} strokeWidth={2.5} />
            New category
          </button>
        </header>

        {/* Inline counts — single line, no card chrome. */}
        <p className="text-[11.5px] text-text-tertiary">
          <span className="font-semibold tabular-nums text-text-secondary">
            {stats.parents}
          </span>{" "}
          {stats.parents === 1 ? "category" : "categories"}
          {stats.subs > 0 && (
            <>
              {" · "}
              <span className="font-semibold tabular-nums text-text-secondary">
                {stats.subs}
              </span>{" "}
              {stats.subs === 1 ? "subcategory" : "subcategories"}
            </>
          )}
          {" · "}
          <span className="font-semibold tabular-nums text-text-secondary">
            {stats.active}
          </span>{" "}
          active
        </p>
      </div>

      {/* ── Sticky status tabs ── */}
      <div className="sticky top-14 z-10 bg-background/85 backdrop-blur-md border-y border-border-subtle">
        <div className="px-4 sm:px-6 flex items-center gap-2">
          <div className="flex items-center flex-1 min-w-0 overflow-x-auto overflow-y-hidden [&::-webkit-scrollbar]:hidden">
            {STATUS_TABS.map((tab) => {
              const active = statusFilter === tab.value;
              const count =
                tab.value === "all"
                  ? stats.total
                  : tab.value === "active"
                    ? stats.active
                    : stats.inactive;
              return (
                <button
                  key={tab.value}
                  onClick={() => setStatusFilter(tab.value)}
                  className={cn(
                    "relative h-10 px-4 whitespace-nowrap text-[12.5px] font-semibold",
                    "transition-colors flex items-center gap-2 shrink-0",
                    active
                      ? "text-text-primary"
                      : "text-text-tertiary hover:text-text-primary",
                  )}
                >
                  {tab.label}
                  <span
                    className={cn(
                      "text-[10.5px] font-bold tabular-nums tracking-tight",
                      active ? "text-text-secondary" : "text-text-disabled",
                    )}
                  >
                    {count}
                  </span>
                  {active && (
                    <span className="absolute bottom-0 left-3 right-3 h-0.5 rounded-full bg-growth" />
                  )}
                </button>
              );
            })}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <RefreshButton
              isFetching={categoriesQuery.isFetching}
              onRefresh={() => categoriesQuery.refetch()}
            />
            <ViewModeToggle value={viewMode} onChange={setViewMode} />
          </div>
        </div>
      </div>

      {/* Search + content */}
      <div className="px-4 sm:px-6 pt-5 pb-10 space-y-5">
        <SearchInput value={search} onChange={setSearch} />

        {categoriesQuery.isLoading ? (
          <CategorySkeleton viewMode={viewMode} />
        ) : filteredNodes.length === 0 ? (
          <EmptyState hasFilters={hasFilters} />
        ) : viewMode === "grid" ? (
          <CategoryGrid nodes={filteredNodes} onNavigate={navigate} />
        ) : (
          <CategoryList nodes={filteredNodes} onNavigate={navigate} />
        )}
      </div>
    </div>
  );
}

// ─── Grid ──────────────────────────────────────────────────────────────────────

function CategoryGrid({
  nodes,
  onNavigate,
}: {
  nodes: CategoryNode[];
  onNavigate: (id: string) => void;
}) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
      {nodes.map((node, i) =>
        node.kids.length > 0 ? (
          <div key={node.id ?? i} className="col-span-full">
            <CategoryGridGroup node={node} onNavigate={onNavigate} />
          </div>
        ) : (
          <CategoryCard key={node.id ?? i} node={node} onNavigate={onNavigate} />
        ),
      )}
    </div>
  );
}

function CategoryCard({
  node,
  onNavigate,
}: {
  node: CategoryNode;
  onNavigate: (id: string) => void;
}) {
  const active = node.isActive !== false;
  const ownProducts = Number(node._count?.products ?? 0);
  const childProducts = node.kids.reduce(
    (s, k) => s + Number(k._count?.products ?? 0),
    0,
  );
  const totalProducts = ownProducts + childProducts;
  const hasKids = node.kids.length > 0;
  const shownKids = node.kids.slice(0, 3);
  const extra = node.kids.length - 3;

  return (
    <article
      onClick={() => node.id && onNavigate(node.id)}
      className={cn(
        "group cursor-pointer rounded-2xl border bg-card overflow-hidden flex flex-col",
        "transition-all duration-200 hover:shadow-md hover:shadow-black/5 hover:border-foreground/15 hover:-translate-y-px",
        active ? "border-border" : "border-border opacity-60",
      )}
    >
      <div className="p-4 flex-1 flex flex-col">
        <div className="flex items-start justify-between gap-2 mb-3">
          <div className="w-12 h-12 rounded-2xl bg-muted border border-border flex items-center justify-center text-2xl leading-none shrink-0">
            {node.icon || "🗂️"}
          </div>
          <CategoryStatusBadge active={active} />
        </div>

        <h3 className="text-[14px] font-black text-foreground truncate mb-1 transition-colors duration-200">
          {node.name ?? "Unnamed"}
        </h3>
        <p
          className={cn(
            "text-[12px] leading-relaxed line-clamp-2 flex-1",
            node.description
              ? "text-muted-foreground"
              : "text-muted-foreground/40 italic",
          )}
        >
          {node.description ?? "No description yet"}
        </p>
      </div>

      <div className="px-4 pb-4 space-y-2.5">
        <div className="h-px bg-border" />

        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1 text-[11px] text-muted-foreground">
            <Package size={10} className="shrink-0" />
            <span className="font-semibold text-foreground tabular-nums">
              {totalProducts}
            </span>
            <span>product{totalProducts !== 1 ? "s" : ""}</span>
            {childProducts > 0 && (
              <span className="text-muted-foreground/50 text-[10px]">
                · incl. subs
              </span>
            )}
          </div>
          {hasKids && (
            <span className="shrink-0 text-[10px] font-bold text-text-secondary bg-sunken border border-border-subtle rounded-full px-2 py-0.5">
              {node.kids.length} sub{node.kids.length !== 1 ? "s" : ""}
            </span>
          )}
        </div>

        {hasKids ? (
          <div className="flex flex-wrap gap-1">
            {shownKids.map((kid) => (
              <button
                key={kid.id}
                onClick={(e) => {
                  e.stopPropagation();
                  onNavigate(kid.id);
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-border bg-muted px-2 py-1 text-[10px] font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              >
                <span className="leading-none">{kid.icon ?? "📁"}</span>
                <span className="truncate max-w-18">
                  {kid.name ?? "Unnamed"}
                </span>
              </button>
            ))}
            {extra > 0 && (
              <span className="inline-flex items-center rounded-lg border border-border bg-muted px-2 py-1 text-[10px] font-medium text-muted-foreground/60">
                +{extra}
              </span>
            )}
          </div>
        ) : (
          <div className="flex justify-end">
            <div className="w-6 h-6 rounded-full flex items-center justify-center text-muted-foreground/20 group-hover:text-text-primary group-hover:bg-hover transition-all duration-200">
              <ArrowRight size={11} />
            </div>
          </div>
        )}
      </div>
    </article>
  );
}

// ─── Grid Group (parent card + children tree) ─────────────────────────────────

function CategoryGridGroup({
  node,
  onNavigate,
}: {
  node: CategoryNode;
  onNavigate: (id: string) => void;
}) {
  const [expanded, setExpanded] = useState(true);
  const active = node.isActive !== false;
  const ownProducts = Number(node._count?.products ?? 0);
  const childProducts = node.kids.reduce(
    (s, k) => s + Number(k._count?.products ?? 0),
    0,
  );
  const totalProducts = ownProducts + childProducts;

  return (
    <div className="flex flex-col sm:flex-row gap-3 items-start">
      {/* Parent — same vertical card design, with a chevron toggle added */}
      <article
        onClick={() => node.id && onNavigate(node.id)}
        className={cn(
          "group cursor-pointer rounded-2xl border bg-card overflow-hidden flex flex-col w-full sm:w-60 sm:shrink-0",
          "transition-all duration-200 hover:shadow-md hover:shadow-black/5 hover:border-foreground/15 hover:-translate-y-px",
          active ? "border-border" : "border-border opacity-60",
        )}
      >
        <div className="p-4 flex-1 flex flex-col">
          <div className="flex items-start justify-between gap-2 mb-3">
            <div className="w-12 h-12 rounded-2xl bg-muted border border-border flex items-center justify-center text-2xl leading-none shrink-0">
              {node.icon || "🗂️"}
            </div>
            <div className="flex items-center gap-1.5">
              <CategoryStatusBadge active={active} />
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setExpanded((x) => !x);
                }}
                className="w-6 h-6 rounded-lg flex items-center justify-center text-muted-foreground/60 hover:bg-accent hover:text-foreground transition-colors"
              >
                <ChevronDown
                  size={12}
                  className={cn(
                    "transition-transform duration-200",
                    !expanded && "-rotate-90",
                  )}
                />
              </button>
            </div>
          </div>
          <h3 className="text-[14px] font-black text-foreground truncate mb-1 transition-colors duration-200">
            {node.name ?? "Unnamed"}
          </h3>
          <p
            className={cn(
              "text-[12px] leading-relaxed line-clamp-2 flex-1",
              node.description
                ? "text-muted-foreground"
                : "text-muted-foreground/40 italic",
            )}
          >
            {node.description ?? "No description yet"}
          </p>
        </div>
        <div className="px-4 pb-4 space-y-2.5">
          <div className="h-px bg-border" />
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1 text-[11px] text-muted-foreground">
              <Package size={10} className="shrink-0" />
              <span className="font-semibold text-foreground tabular-nums">
                {totalProducts}
              </span>
              <span>product{totalProducts !== 1 ? "s" : ""}</span>
              {childProducts > 0 && (
                <span className="text-muted-foreground/50 text-[10px]">
                  · incl. subs
                </span>
              )}
            </div>
            <span className="text-[10px] font-bold text-text-secondary bg-sunken border border-border-subtle rounded-full px-2 py-0.5">
              {node.kids.length} sub{node.kids.length !== 1 ? "s" : ""}
            </span>
          </div>
          <div className="flex justify-end">
            <div className="w-6 h-6 rounded-full flex items-center justify-center text-muted-foreground/20 group-hover:text-text-primary group-hover:bg-hover transition-all duration-200">
              <ArrowRight size={11} />
            </div>
          </div>
        </div>
      </article>

      {/* Children — mini-grid to the right, connected by trunk line */}
      {expanded && (
        <div className="flex-1 min-w-0 border-l-2 border-border/50 pl-3">
          <div className="grid gap-3 grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
            {node.kids.map((kid) => (
              <ChildGridCard key={kid.id} kid={kid} onNavigate={onNavigate} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Child grid card ───────────────────────────────────────────────────────────

function ChildGridCard({
  kid,
  onNavigate,
}: {
  kid: CategoryChild;
  onNavigate: (id: string) => void;
}) {
  const kidActive = kid.isActive !== false;
  const kidProducts = Number(kid._count?.products ?? 0);

  return (
    <article
      onClick={() => onNavigate(kid.id)}
      className={cn(
        "group cursor-pointer rounded-xl border bg-card overflow-hidden flex flex-col",
        "transition-all duration-200 hover:shadow-md hover:shadow-black/5 hover:border-foreground/15 hover:-translate-y-px",
        kidActive ? "border-border" : "border-border opacity-60",
      )}
    >
      <div className="p-3 flex-1 flex flex-col">
        <div className="flex items-start justify-between gap-2 mb-2">
          <div className="w-9 h-9 rounded-xl bg-muted border border-border flex items-center justify-center text-base leading-none shrink-0">
            {kid.icon || "📁"}
          </div>
          <CategoryStatusBadge active={kidActive} />
        </div>
        <p className="text-[13px] font-bold text-foreground truncate mb-0.5 transition-colors duration-200">
          {kid.name ?? "Unnamed"}
        </p>
        <p
          className={cn(
            "text-[11px] leading-relaxed line-clamp-2 flex-1",
            kid.description
              ? "text-muted-foreground"
              : "text-muted-foreground/40 italic",
          )}
        >
          {kid.description ?? "No description yet"}
        </p>
      </div>
      <div className="px-3 pb-3">
        <div className="h-px bg-border mb-2" />
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-1 text-[10px] text-muted-foreground">
            <Package size={9} className="shrink-0" />
            <span className="font-semibold text-foreground tabular-nums">
              {kidProducts}
            </span>
            <span>product{kidProducts !== 1 ? "s" : ""}</span>
          </span>
          <div className="w-5 h-5 rounded-full flex items-center justify-center text-muted-foreground/20 group-hover:text-text-primary group-hover:bg-hover transition-all duration-200">
            <ArrowRight size={10} />
          </div>
        </div>
      </div>
    </article>
  );
}

// ─── List ──────────────────────────────────────────────────────────────────────

function CategoryList({
  nodes,
  onNavigate,
}: {
  nodes: CategoryNode[];
  onNavigate: (id: string) => void;
}) {
  return (
    <div className="space-y-2">
      {nodes.map((node, i) => (
        <CategoryTreeNode
          key={node.id ?? i}
          node={node}
          onNavigate={onNavigate}
        />
      ))}
    </div>
  );
}

// ─── Tree Node (parent + children file-tree style) ─────────────────────────────

function CategoryTreeNode({
  node,
  onNavigate,
}: {
  node: CategoryNode;
  onNavigate: (id: string) => void;
}) {
  const [expanded, setExpanded] = useState(true);
  const active = node.isActive !== false;
  const ownProducts = Number(node._count?.products ?? 0);
  const childProducts = node.kids.reduce(
    (s, k) => s + Number(k._count?.products ?? 0),
    0,
  );
  const totalProducts = ownProducts + childProducts;
  const hasKids = node.kids.length > 0;

  return (
    <div className="space-y-0.5">
      {/* ── Parent row ── */}
      <div
        onClick={() => node.id && onNavigate(node.id)}
        className={cn(
          "group flex items-center gap-2 rounded-xl border bg-card px-3 py-2.5 cursor-pointer",
          "transition-all duration-150 hover:bg-accent/40 hover:border-foreground/10",
          active ? "border-border" : "border-border opacity-60",
        )}
      >
        {/* Expand / collapse toggle */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            if (hasKids) setExpanded((x) => !x);
          }}
          className={cn(
            "w-5 h-5 rounded flex items-center justify-center shrink-0 transition-colors",
            hasKids
              ? "text-muted-foreground/60 hover:text-foreground hover:bg-accent"
              : "text-transparent cursor-default",
          )}
        >
          {hasKids && (
            <ChevronDown
              size={12}
              className={cn(
                "transition-transform duration-200",
                !expanded && "-rotate-90",
              )}
            />
          )}
        </button>

        {/* Icon */}
        <div className="w-8 h-8 rounded-xl bg-muted border border-border flex items-center justify-center text-base leading-none shrink-0">
          {node.icon || "🗂️"}
        </div>

        {/* Name + slug */}
        <div className="min-w-0 flex-1">
          <p
            className={cn(
              "text-[13px] font-bold truncate transition-colors",
              active
                ? "text-text-primary"
                : "text-text-tertiary",
            )}
          >
            {node.name ?? "Unnamed"}
          </p>
          {node.slug && (
            <p className="text-[10px] text-muted-foreground/50 truncate">
              /{node.slug}
            </p>
          )}
        </div>

        {/* Description — hidden on small screens */}
        <p className="hidden md:block text-[11px] text-muted-foreground truncate max-w-48 shrink-0">
          {node.description || (
            <span className="italic text-muted-foreground/30">No description</span>
          )}
        </p>

        {/* Meta chips */}
        <div className="flex items-center gap-2 shrink-0 ml-auto">
          {hasKids && (
            <span className="text-[10px] font-bold text-text-secondary bg-sunken border border-border-subtle rounded-full px-2 py-0.5">
              {node.kids.length} sub{node.kids.length !== 1 ? "s" : ""}
            </span>
          )}
          <span className="flex items-center gap-1 text-[11px] text-muted-foreground tabular-nums">
            <Package size={10} className="shrink-0" />
            {totalProducts}
          </span>
          <CategoryStatusBadge active={active} />
          <p className="hidden lg:block text-[11px] text-muted-foreground/60 tabular-nums whitespace-nowrap">
            {formatDate(node.createdAt)}
          </p>
          <div className="w-6 h-6 rounded-lg flex items-center justify-center text-muted-foreground/20 group-hover:text-text-primary group-hover:bg-hover transition-all">
            <ChevronRight size={13} />
          </div>
        </div>
      </div>

      {/* ── Children (file-tree style) ── */}
      {hasKids && expanded && (
        <div className="relative ml-3 pl-3 space-y-0.5">
          {/* Vertical trunk line */}
          <div className="absolute left-0 top-1 bottom-1 w-px bg-border" />

          {node.kids.map((kid, idx) => {
            const kidActive = kid.isActive !== false;
            const isLast = idx === node.kids.length - 1;
            const kidProducts = Number(kid._count?.products ?? 0);

            return (
              <div key={kid.id} className="relative">
                {/* Horizontal branch connector */}
                <div
                  className={cn(
                    "absolute left-0 top-1/2 -translate-y-1/2 w-3 h-px bg-border",
                    // For the last child, clip the vertical line below
                    isLast && "before:absolute before:left-[-1px] before:top-1/2 before:bottom-[-9999px] before:w-px before:bg-card",
                  )}
                />

                {/* Dot on the branch */}
                <div className="absolute left-3 top-1/2 -translate-y-1/2 -translate-x-1/2 size-1.5 rounded-full bg-border ring-2 ring-background z-10" />

                <div
                  onClick={() => onNavigate(kid.id)}
                  className={cn(
                    "group flex items-center gap-2 rounded-xl border bg-card px-3 py-2 cursor-pointer ml-4",
                    "transition-all duration-150 hover:bg-accent/40 hover:border-foreground/10",
                    kidActive ? "border-border" : "border-border opacity-60",
                  )}
                >
                  {/* Spacer where the toggle would be */}
                  <span className="w-5 shrink-0" />

                  {/* Icon */}
                  <div className="w-7 h-7 rounded-lg bg-muted border border-border flex items-center justify-center text-sm leading-none shrink-0">
                    {kid.icon || "📁"}
                  </div>

                  {/* Name + slug */}
                  <div className="min-w-0 flex-1">
                    <p
                      className={cn(
                        "text-[12px] font-semibold truncate transition-colors",
                        kidActive
                          ? "text-muted-foreground group-hover:text-foreground"
                          : "text-muted-foreground/40",
                      )}
                    >
                      {kid.name ?? "Unnamed"}
                    </p>
                    {kid.slug && (
                      <p className="text-[9px] text-muted-foreground/40 truncate">
                        /{kid.slug}
                      </p>
                    )}
                  </div>

                  {/* Description */}
                  <p className="hidden md:block text-[11px] text-muted-foreground/60 truncate max-w-48 shrink-0">
                    {kid.description || (
                      <span className="italic text-muted-foreground/30">—</span>
                    )}
                  </p>

                  {/* Meta */}
                  <div className="flex items-center gap-2 shrink-0 ml-auto">
                    <span className="flex items-center gap-1 text-[11px] text-muted-foreground/70 tabular-nums">
                      <Package size={9} className="shrink-0" />
                      {kidProducts}
                    </span>
                    <CategoryStatusBadge active={kidActive} />
                    <p className="hidden lg:block text-[11px] text-muted-foreground/50 tabular-nums whitespace-nowrap">
                      {formatDate(kid.createdAt)}
                    </p>
                    <div className="w-6 h-6 rounded-lg flex items-center justify-center text-muted-foreground/20 group-hover:text-text-primary group-hover:bg-hover transition-all">
                      <ChevronRight size={13} />
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ─── Empty state ───────────────────────────────────────────────────────────────

function EmptyState({ hasFilters }: { hasFilters: boolean }) {
  const router = useRouter();
  return (
    <Card className="rounded-2xl border-border bg-card p-16 text-center">
      <div className="w-14 h-14 rounded-2xl bg-muted border border-border flex items-center justify-center mx-auto mb-4">
        <Layers3 size={22} className="text-muted-foreground" />
      </div>
      <p className="text-[14px] font-bold text-foreground">
        {hasFilters ? "No categories match" : "No categories yet"}
      </p>
      <p className="text-[12px] text-muted-foreground mt-1.5 max-w-xs mx-auto leading-relaxed">
        {hasFilters
          ? "Try adjusting your search or filter."
          : "Create your first category to start organizing your menu."}
      </p>
      {!hasFilters && (
        <button
          onClick={() => router.push("/dashboard/categories/new")}
          className="mt-5 inline-flex h-10 items-center gap-2 rounded-full bg-growth px-5 text-[12.5px] font-semibold text-growth-foreground shadow-[0_1px_3px_-1px_rgba(0,0,0,0.25),inset_0_1px_0_rgba(255,255,255,0.08)] hover:bg-growth/90 transition-colors"
        >
          <Plus size={13} /> Create category
        </button>
      )}
    </Card>
  );
}

// ─── Skeleton ──────────────────────────────────────────────────────────────────

function CategorySkeleton({ viewMode }: { viewMode: ViewMode }) {
  if (viewMode === "grid") {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            className="rounded-2xl border border-border bg-card p-4 space-y-4 animate-pulse"
          >
            <div className="flex items-center justify-between">
              <div className="w-12 h-12 rounded-2xl bg-muted" />
              <div className="h-5 w-16 rounded-full bg-muted" />
            </div>
            <div className="space-y-2 mt-3">
              <div className="h-4 w-32 rounded-lg bg-muted" />
              <div className="h-3 w-full rounded bg-muted" />
              <div className="h-3 w-2/3 rounded bg-muted" />
            </div>
            <div className="h-px bg-muted" />
            <div className="flex gap-2">
              <div className="h-7 w-20 rounded-lg bg-muted" />
              <div className="h-7 w-16 rounded-lg bg-muted" />
              <div className="h-7 w-12 rounded-lg bg-muted" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  // List skeleton — mirrors the tree node shape
  return (
    <div className="space-y-2 animate-pulse">
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="space-y-0.5">
          {/* Parent */}
          <div className="flex items-center gap-2 rounded-xl border border-border bg-card px-3 py-2.5">
            <div className="w-5 h-5 rounded bg-muted shrink-0" />
            <div className="w-8 h-8 rounded-xl bg-muted shrink-0" />
            <div className="flex-1 space-y-1.5">
              <div className="h-3.5 w-32 rounded bg-muted" />
              <div className="h-2.5 w-20 rounded bg-muted" />
            </div>
            <div className="h-5 w-14 rounded-full bg-muted" />
          </div>
          {/* Children */}
          {i % 2 === 0 && (
            <div className="ml-3 pl-3 space-y-0.5">
              {Array.from({ length: 2 }).map((_, j) => (
                <div
                  key={j}
                  className="flex items-center gap-2 rounded-xl border border-border bg-card px-3 py-2 ml-4"
                >
                  <div className="w-5 h-5 rounded bg-muted shrink-0" />
                  <div className="w-7 h-7 rounded-lg bg-muted shrink-0" />
                  <div className="flex-1 space-y-1">
                    <div className="h-3 w-24 rounded bg-muted" />
                    <div className="h-2 w-16 rounded bg-muted" />
                  </div>
                  <div className="h-4 w-12 rounded-full bg-muted" />
                </div>
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}