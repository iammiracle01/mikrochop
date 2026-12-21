"use client";

import { SearchableFilter } from "../_components/searchable-filter";
import { useState, useMemo, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  Star, Search, X, ArrowUpDown, Check, Building2,
  Eye, XCircle, MoreHorizontal, ExternalLink,
} from "lucide-react";
import { Badge }    from "@/components/ui/badge";
import { Button }   from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useReviews, useUpdateReview } from "@/lib/hooks/use-platform";
import type { Review } from "./_data/reviews";

// ── Helpers ───────────────────────────────────────────────────────

function fmtDate(iso: string) {
  try { return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" }).format(new Date(iso)); }
  catch { return "—"; }
}

function mapApiReview(r: any): Review {
  const flagged = r.reportCount > 0;
  return {
    id:            r.id,
    reviewerName:  r.user?.name  ?? r.customer?.name ?? "Anonymous",
    reviewerEmail: r.user?.email ?? r.customer?.email ?? "—",
    reviewerId:    r.userId ?? r.customerId ?? "",
    tenantId:      r.tenant?.id   ?? r.tenantId ?? "",
    tenantName:    r.tenant?.name ?? "—",
    productId:     null,
    productName:   null,
    orderId:       r.order?.id ?? null,
    orderNumber:   r.order?.orderNumber ?? null,
    rating:        r.rating ?? 0,
    title:         r.comment?.slice(0, 60) ?? "Review",
    comment:       r.comment ?? "",
    status:        !r.isVisible ? "hidden" : flagged ? "flagged" : "published",
    flagReason:    flagged ? `${r.reportCount} report(s)` : null,
    createdAt:     fmtDate(r.createdAt),
    createdDate:   r.createdAt,
  };
}

function useDebounce<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    timer.current = setTimeout(() => setDebounced(value), delay);
    return () => { if (timer.current !== null) clearTimeout(timer.current); };
  }, [value, delay]);
  return debounced;
}

// ── UI ────────────────────────────────────────────────────────────

const statusStyles: Record<string, string> = {
  published: "bg-growth/10 text-growth border-growth/20",
  pending:   "bg-warning/10 text-warning border-warning/20",
  flagged:   "bg-critical/10 text-critical border-critical/20",
  hidden:    "bg-sidebar-foreground/10 text-sidebar-foreground/50 border-sidebar-foreground/20",
};

const statusLabels: Record<string, string> = {
  published: "Published", pending: "Pending", flagged: "Flagged", hidden: "Hidden",
};

const statusFilters = [
  { value: "all",     label: "All" },
  { value: "visible", label: "Published" },
  { value: "hidden",  label: "Hidden" },
  { value: "flagged", label: "Flagged" },
];

const ratingFilters = [
  { value: "all", label: "All Ratings" },
  { value: "5",   label: "5 Stars" },
  { value: "4",   label: "4 Stars" },
  { value: "3",   label: "3 Stars" },
  { value: "2",   label: "2 Stars" },
  { value: "1",   label: "1 Star" },
];

const sorts = [
  { value: "newest",      label: "Newest first" },
  { value: "oldest",      label: "Oldest first" },
  { value: "rating-high", label: "Rating: high → low" },
  { value: "rating-low",  label: "Rating: low → high" },
];

function FilterDropdown({ label, icon: Icon, value, onChange, options }: {
  label: string; icon: React.ElementType; value: string;
  onChange: (v: string) => void; options: { value: string; label: string }[];
}) {
  const activeLabel = options.find((o) => o.value === value)?.label;
  const isFiltered  = value !== "all";
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" className={`gap-1.5 rounded-lg h-9 px-3 text-xs font-medium focus-visible:ring-0 ${
          isFiltered ? "border-action/40 bg-action/5 text-action hover:bg-action/10" : "border-border/60 text-sidebar-foreground/70 hover:text-sidebar-foreground"
        }`}><Icon className="h-3.5 w-3.5" /><span className="hidden sm:inline">{activeLabel}</span><span className="sm:hidden">{label}</span></Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={4} className="w-44 max-h-64 overflow-y-auto rounded-xl border-border/60 bg-card p-1 shadow-lg">
        <DropdownMenuLabel className="px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-sidebar-foreground/40">{label}</DropdownMenuLabel>
        <DropdownMenuSeparator className="my-1 bg-border/60" />
        {options.map((opt) => (
          <DropdownMenuItem key={opt.value} onClick={() => onChange(opt.value)} className={`flex items-center justify-between rounded-lg px-2.5 py-2 text-sm cursor-pointer focus:bg-sidebar-accent/50 hover:bg-sidebar-accent/40 ${
            value === opt.value ? "bg-action/10 text-action font-medium" : "text-sidebar-foreground/70"
          }`}>{opt.label}{value === opt.value && <Check className="h-3.5 w-3.5 text-action" />}</DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function StarRating({ rating }: { rating: number }) {
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((star) => (
        <Star key={star} className={`h-3.5 w-3.5 ${star <= rating ? "text-warning fill-warning" : "text-sidebar-foreground/15"}`} />
      ))}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────

export default function ReviewsPage() {
  const router = useRouter();
  const [search, setSearch]           = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [ratingFilter, setRatingFilter] = useState("all");
  const [tenantFilter, setTenantFilter] = useState("all");
  const [sortBy, setSortBy]           = useState("newest");

  const debouncedSearch = useDebounce(search, 300);

  const { data, isLoading } = useReviews({
    search:   debouncedSearch || undefined,
    status:   statusFilter !== "all" ? statusFilter : undefined,
    tenantId: tenantFilter !== "all" ? tenantFilter : undefined,
    rating:   ratingFilter !== "all" ? Number(ratingFilter) : undefined,
    limit:    200,
  });

  const { mutate: updateReview } = useUpdateReview();

  const reviews: Review[] = useMemo(() => (data?.data ?? []).map(mapApiReview), [data]);

  const tenantOptions = useMemo(() => {
    const seen = new Map<string, string>();
    reviews.forEach((r) => { if (r.tenantId) seen.set(r.tenantId, r.tenantName); });
    return [{ value: "all", label: "All Tenants" }, ...Array.from(seen.entries()).map(([id, name]) => ({ value: id, label: name }))];
  }, [reviews]);

  const avgRating  = reviews.length ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1) : "—";
  const flaggedCnt = reviews.filter((r) => r.status === "flagged").length;
  const hiddenCnt  = reviews.filter((r) => r.status === "hidden").length;

  const counts = useMemo(() => ({
    all:     data?.meta.total ?? reviews.length,
    visible: reviews.filter((r) => r.status === "published").length,
    hidden:  reviews.filter((r) => r.status === "hidden").length,
    flagged: reviews.filter((r) => r.status === "flagged").length,
  }), [reviews, data?.meta.total]);

  const filtered = useMemo(() => {
    return [...reviews].sort((a, b) => {
      switch (sortBy) {
        case "newest":      return new Date(b.createdDate).getTime() - new Date(a.createdDate).getTime();
        case "oldest":      return new Date(a.createdDate).getTime() - new Date(b.createdDate).getTime();
        case "rating-high": return b.rating - a.rating;
        case "rating-low":  return a.rating - b.rating;
        default:            return 0;
      }
    });
  }, [reviews, sortBy]);

  const activeFiltersCount = [ratingFilter, tenantFilter].filter((f) => f !== "all").length;

  return (
    <div className="space-y-6 page-enter">
      <div className="space-y-1">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-warning/10">
            <Star className="h-4.5 w-4.5 text-warning" />
          </div>
          <h1 className="text-2xl font-bold font-display tracking-tight text-sidebar-foreground">Reviews</h1>
        </div>
        <p className="text-sm text-sidebar-foreground/60">Moderate customer reviews across all tenants.</p>
      </div>

      {/* Stats */}
      <div className="rounded-2xl border border-border/60 bg-card overflow-hidden">
        <div className="grid grid-cols-2 lg:grid-cols-4 divide-x divide-y lg:divide-y-0 divide-border/60">
          <div className="p-4">
            <p className="text-[11px] font-medium uppercase tracking-wider text-sidebar-foreground/50 mb-1">Total Reviews</p>
            <p className="text-2xl font-bold font-display text-sidebar-foreground tabular-nums">{data?.meta.total ?? reviews.length}</p>
          </div>
          <div className="p-4">
            <p className="text-[11px] font-medium uppercase tracking-wider text-sidebar-foreground/50 mb-1">Avg Rating</p>
            <div className="flex items-center gap-2">
              <p className="text-2xl font-bold font-display text-sidebar-foreground tabular-nums">{avgRating}</p>
              {avgRating !== "—" && <StarRating rating={Math.round(parseFloat(avgRating))} />}
            </div>
          </div>
          <div className="p-4">
            <p className="text-[11px] font-medium uppercase tracking-wider text-sidebar-foreground/50 mb-1">Flagged</p>
            <p className="text-2xl font-bold font-display text-critical tabular-nums">{flaggedCnt}</p>
          </div>
          <div className="p-4">
            <p className="text-[11px] font-medium uppercase tracking-wider text-sidebar-foreground/50 mb-1">Hidden</p>
            <p className="text-2xl font-bold font-display text-sidebar-foreground/50 tabular-nums">{hiddenCnt}</p>
          </div>
        </div>
      </div>

      {/* Toolbar */}
      <div className="space-y-3">
        <div className="flex items-center gap-1 overflow-x-auto rounded-xl border border-border/60 bg-card p-1">
          {statusFilters.map((sf) => (
            <button key={sf.value} onClick={() => setStatusFilter(sf.value)} className={`flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-medium transition-all ${
              statusFilter === sf.value ? "bg-action text-action-foreground shadow-sm" : "text-sidebar-foreground/60 hover:text-sidebar-foreground hover:bg-sidebar-accent/50"
            }`}>
              {sf.label}
              <Badge className={`h-4.5 min-w-4.5 rounded-full border-0 px-1 text-[10px] ${
                statusFilter === sf.value ? "bg-action-foreground/20 text-action-foreground" : "bg-sidebar-foreground/10 text-sidebar-foreground/50"
              }`}>{counts[sf.value as keyof typeof counts] ?? 0}</Badge>
            </button>
          ))}
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative max-w-xs flex-1">
            <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-sidebar-foreground/40" />
            <input type="text" placeholder="Search reviews..." value={search} onChange={(e) => setSearch(e.target.value)}
              className="h-9 w-full rounded-lg border border-border/60 bg-card pl-9 pr-9 text-sm text-sidebar-foreground placeholder:text-sidebar-foreground/40 outline-none focus:border-action/50 focus:ring-2 focus:ring-action/20 focus:ring-offset-0 transition-all" />
            {search && (<button onClick={() => setSearch("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-sidebar-foreground/40 hover:text-sidebar-foreground"><X className="h-3.5 w-3.5" /></button>)}
          </div>
          <div className="flex items-center gap-1.5 flex-wrap">
            <FilterDropdown label="Rating" icon={Star} value={ratingFilter} onChange={setRatingFilter} options={ratingFilters} />
            <SearchableFilter label="Tenant" icon={Building2} value={tenantFilter} onChange={setTenantFilter} options={tenantOptions} />
            <DropdownMenu modal={false}>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="gap-1.5 rounded-lg border-border/60 h-9 px-3 text-xs font-medium text-sidebar-foreground/70 hover:text-sidebar-foreground focus-visible:ring-0">
                  <ArrowUpDown className="h-3.5 w-3.5" /><span className="hidden lg:inline">{sorts.find((s) => s.value === sortBy)?.label}</span><span className="lg:hidden">Sort</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" sideOffset={4} className="w-48 rounded-xl border-border/60 bg-card p-1 shadow-lg">
                {sorts.map((s) => (
                  <DropdownMenuItem key={s.value} onClick={() => setSortBy(s.value)} className={`flex items-center justify-between rounded-lg px-2.5 py-2 text-sm cursor-pointer focus:bg-sidebar-accent/50 hover:bg-sidebar-accent/40 ${
                    sortBy === s.value ? "bg-action/10 text-action font-medium" : "text-sidebar-foreground/70"
                  }`}>{s.label}{sortBy === s.value && <Check className="h-3.5 w-3.5 text-action" />}</DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
            {activeFiltersCount > 0 && (
              <button onClick={() => { setRatingFilter("all"); setTenantFilter("all"); }} className="text-xs text-action hover:text-action/80 underline ml-1 whitespace-nowrap">Clear filters</button>
            )}
          </div>
        </div>
      </div>

      {/* Reviews list */}
      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-28 w-full rounded-2xl bg-sidebar-border" />)}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border/60 bg-card/50 flex flex-col items-center justify-center py-20 text-sidebar-foreground/30">
          <Star className="h-8 w-8 mb-3 text-sidebar-foreground/20" /><p className="text-sm font-medium">No reviews found</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((review) => (
            <div key={review.id} className={`rounded-2xl border overflow-hidden transition-all ${
              review.status === "flagged" ? "border-critical/30 bg-critical/5" :
              review.status === "hidden"  ? "border-border/40 bg-card/50 opacity-60" :
              "border-border/60 bg-card"
            }`}>
              <div className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sidebar-accent/50 text-sm font-bold text-sidebar-foreground/50 mt-0.5">
                      {(review.reviewerName.charAt(0) || "?").toUpperCase()}
                    </div>
                    <div className="min-w-0 space-y-1.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <StarRating rating={review.rating} />
                        <Badge className={`rounded-full border text-[10px] ${statusStyles[review.status]}`}>{statusLabels[review.status]}</Badge>
                        {review.flagReason && (
                          <span className="text-[10px] text-critical flex items-center gap-1">{review.flagReason}</span>
                        )}
                      </div>
                      <p className="text-xs text-sidebar-foreground/60 leading-relaxed">{review.comment || "No comment."}</p>
                      <div className="flex items-center gap-2 flex-wrap pt-0.5">
                        <span className="text-[11px] font-medium text-sidebar-foreground/70">{review.reviewerName}</span>
                        <span className="text-sidebar-foreground/20">·</span>
                        <span className="text-[11px] text-sidebar-foreground/40">{review.tenantName}</span>
                        {review.orderNumber && (<><span className="text-sidebar-foreground/20">·</span><span className="text-[11px] text-sidebar-foreground/40">{review.orderNumber}</span></>)}
                        <span className="text-sidebar-foreground/20">·</span>
                        <span className="text-[11px] text-sidebar-foreground/30">{review.createdAt}</span>
                      </div>
                    </div>
                  </div>

                  <DropdownMenu modal={false}>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon" className="h-7 w-7 rounded-lg text-sidebar-foreground/40 hover:text-sidebar-foreground shrink-0 focus-visible:ring-0">
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" sideOffset={4} className="w-44 rounded-xl border-border/60 bg-card p-1 shadow-lg">
                      {review.status === "hidden" ? (
                        <DropdownMenuItem onClick={() => updateReview({ reviewId: review.id, isVisible: true })}
                          className="gap-2 rounded-lg px-2.5 py-2 text-sm cursor-pointer text-growth focus:text-growth focus:bg-growth/10 hover:bg-growth/10">
                          <Eye className="h-3.5 w-3.5" /> Unhide
                        </DropdownMenuItem>
                      ) : (
                        <DropdownMenuItem onClick={() => updateReview({ reviewId: review.id, isVisible: false })}
                          className="gap-2 rounded-lg px-2.5 py-2 text-sm cursor-pointer text-critical focus:text-critical focus:bg-critical/10 hover:bg-critical/10">
                          <XCircle className="h-3.5 w-3.5" /> Hide
                        </DropdownMenuItem>
                      )}
                      <DropdownMenuSeparator className="my-1 bg-border/60" />
                      <DropdownMenuItem onClick={() => router.push(`/dashboard/tenants/${review.tenantId}`)}
                        className="gap-2 rounded-lg px-2.5 py-2 text-sm cursor-pointer focus:bg-sidebar-accent/50 hover:bg-sidebar-accent/40">
                        <ExternalLink className="h-3.5 w-3.5" /> View Tenant
                      </DropdownMenuItem>
                      {review.orderId && (
                        <DropdownMenuItem onClick={() => router.push(`/dashboard/orders/${review.orderId}`)}
                          className="gap-2 rounded-lg px-2.5 py-2 text-sm cursor-pointer focus:bg-sidebar-accent/50 hover:bg-sidebar-accent/40">
                          <ExternalLink className="h-3.5 w-3.5" /> View Order
                        </DropdownMenuItem>
                      )}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>
            </div>
          ))}
          <p className="text-xs text-sidebar-foreground/40 text-center pt-2">Showing {filtered.length} of {data?.meta.total ?? reviews.length} reviews</p>
        </div>
      )}
    </div>
  );
}
