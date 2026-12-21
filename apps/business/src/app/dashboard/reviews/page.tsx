// app/dashboard/reviews/page.tsx
"use client";

/**
 * Reviews — customer feedback feed.
 *
 * Top: rating summary (avg + distribution bars). Pivots: All / Needs reply /
 * Hidden / Reported. Each review is a card with stars, comment, customer,
 * and inline reply / hide / report actions.
 */

import { useMemo, useState } from "react";
import {
  Search,
  X,
  Star,
  MessageSquare,
  Eye,
  EyeOff,
  Flag,
  Loader2,
  CornerDownRight,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  useReviews,
  useReplyReview,
  useToggleReviewVisibility,
  useReportReview,
} from "@/lib/hooks/use-dashboard";
import { asArray } from "../_components/resource-page";

interface Review {
  id?: string;
  rating?: number;
  foodRating?: number | null;
  serviceRating?: number | null;
  comment?: string | null;
  reply?: string | null;
  repliedAt?: string | null;
  isVisible?: boolean;
  reportCount?: number;
  customer?: { id?: string; fullName?: string; name?: string } | null;
  user?: { firstName?: string; lastName?: string } | null;
  order?: { id?: string; orderNumber?: string } | null;
  createdAt?: string | null;
}

type PivotId = "all" | "needsReply" | "hidden" | "reported";
const PIVOTS: { id: PivotId; label: string }[] = [
  { id: "all",        label: "All"         },
  { id: "needsReply", label: "Needs reply" },
  { id: "hidden",     label: "Hidden"      },
  { id: "reported",   label: "Reported"    },
];

export default function ReviewsPage() {
  const reviewsQ      = useReviews({ limit: 200 } as any);
  const replyReview   = useReplyReview();
  const toggleVis     = useToggleReviewVisibility();
  const reportReview  = useReportReview();

  const reviews = asArray<Review>(reviewsQ.data);

  const [activeView,   setActiveView]   = useState<PivotId>("all");
  const [search,       setSearch]       = useState("");
  const [ratingFilter, setRatingFilter] = useState<number | "all">("all");
  const [replyingId,   setReplyingId]   = useState<string | null>(null);

  // Rating summary
  const summary = useMemo(() => {
    const dist = [0, 0, 0, 0, 0]; // index 0 = 1 star
    let sum = 0;
    for (const r of reviews) {
      const rt = Math.round(Number(r.rating ?? 0));
      if (rt >= 1 && rt <= 5) {
        dist[rt - 1]++;
        sum += rt;
      }
    }
    const avg = reviews.length > 0 ? sum / reviews.length : 0;
    return { dist, avg, total: reviews.length };
  }, [reviews]);

  const counts = useMemo(() => {
    const c: Record<PivotId, number> = { all: reviews.length, needsReply: 0, hidden: 0, reported: 0 };
    for (const r of reviews) {
      if (!r.reply && r.isVisible !== false) c.needsReply++;
      if (r.isVisible === false) c.hidden++;
      if (Number(r.reportCount ?? 0) > 0) c.reported++;
    }
    return c;
  }, [reviews]);

  const filtered = useMemo(() => {
    let r = reviews.filter((rev) => {
      if (activeView === "needsReply" && (rev.reply || rev.isVisible === false)) return false;
      if (activeView === "hidden" && rev.isVisible !== false) return false;
      if (activeView === "reported" && Number(rev.reportCount ?? 0) === 0) return false;
      if (ratingFilter !== "all" && Math.round(Number(rev.rating ?? 0)) !== ratingFilter) return false;
      return true;
    });
    const q = search.trim().toLowerCase();
    if (q) {
      r = r.filter((rev) =>
        [rev.comment ?? "", customerName(rev), rev.order?.orderNumber ?? ""]
          .join(" ")
          .toLowerCase()
          .includes(q),
      );
    }
    return [...r].sort((a, b) => Date.parse(b.createdAt ?? "0") - Date.parse(a.createdAt ?? "0"));
  }, [reviews, activeView, ratingFilter, search]);

  const hasFilters = search.trim() !== "" || ratingFilter !== "all";

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-7 pb-12">
      <header className="mb-5">
        <p className="text-[13px] text-text-secondary max-w-md leading-relaxed">
          What customers say after their orders. Reply to build relationships,
          hide spam, and report abuse to the marketplace.
        </p>
      </header>

      {/* Rating summary */}
      {reviews.length > 0 && (
        <div className="rounded-2xl border border-border-subtle bg-card p-5 mb-6 flex flex-col sm:flex-row items-start gap-6">
          <div className="text-center shrink-0">
            <p className="font-display text-[44px] font-black leading-none tracking-tight text-text-primary tabular-nums">
              {summary.avg.toFixed(1)}
            </p>
            <div className="flex items-center justify-center gap-0.5 mt-2">
              {[1, 2, 3, 4, 5].map((s) => (
                <Star
                  key={s}
                  size={13}
                  strokeWidth={2}
                  className={cn(
                    s <= Math.round(summary.avg)
                      ? "text-text-primary fill-text-primary"
                      : "text-border-default",
                  )}
                />
              ))}
            </div>
            <p className="text-[10.5px] text-text-disabled mt-1.5 tabular-nums">
              {summary.total} {summary.total === 1 ? "review" : "reviews"}
            </p>
          </div>

          <div className="flex-1 min-w-0 w-full space-y-1.5">
            {[5, 4, 3, 2, 1].map((star) => {
              const count = summary.dist[star - 1];
              const pct = summary.total > 0 ? (count / summary.total) * 100 : 0;
              return (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRatingFilter(ratingFilter === star ? "all" : star)}
                  className="flex items-center gap-2.5 w-full group"
                >
                  <span className="inline-flex items-center gap-0.5 w-7 text-[11px] font-semibold text-text-tertiary tabular-nums shrink-0">
                    {star}
                    <Star size={9} className="text-text-disabled fill-text-disabled" />
                  </span>
                  <span className="flex-1 h-1.5 rounded-full bg-sunken overflow-hidden">
                    <span
                      className={cn(
                        "block h-full rounded-full transition-all",
                        ratingFilter === star ? "bg-primary" : "bg-primary/40 group-hover:bg-primary/60",
                      )}
                      style={{ width: `${pct}%` }}
                    />
                  </span>
                  <span className="w-8 text-[10.5px] text-text-disabled tabular-nums text-right shrink-0">
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Pivot */}
      <div className="flex items-center gap-1 overflow-x-auto overflow-y-hidden [&::-webkit-scrollbar]:hidden -mx-1 px-1 py-0.5">
        {PIVOTS.map((v) => {
          const isActive = activeView === v.id;
          const count = counts[v.id];
          return (
            <button
              key={v.id}
              type="button"
              onClick={() => setActiveView(v.id)}
              className={cn(
                "inline-flex items-center gap-2 h-9 px-3.5 rounded-full text-[12.5px] font-semibold whitespace-nowrap shrink-0 transition-colors",
                isActive
                  ? "bg-primary text-primary-foreground"
                  : "text-text-tertiary hover:text-text-primary hover:bg-hover",
              )}
            >
              {v.id === "reported" && (
                <Flag
                  size={11}
                  strokeWidth={2.25}
                  className={isActive ? "text-primary-foreground" : "text-critical"}
                />
              )}
              {v.label}
              <span
                className={cn(
                  "text-[10.5px] font-bold tabular-nums tracking-tight",
                  isActive ? "text-primary-foreground/70" : "text-text-disabled",
                )}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Search */}
      <div className="relative w-full max-w-sm mt-3 mb-6">
        <Search
          size={13}
          className="absolute left-3 top-1/2 -translate-y-1/2 text-text-disabled pointer-events-none"
        />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search reviews…"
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

      {hasFilters && (
        <div className="flex items-center justify-between mb-3 text-[11px] text-text-disabled">
          <span className="tabular-nums">
            {filtered.length} {filtered.length === 1 ? "review" : "reviews"}
            {ratingFilter !== "all" && ` · ${ratingFilter}★`}
          </span>
          <button
            type="button"
            onClick={() => {
              setSearch("");
              setRatingFilter("all");
            }}
            className="font-semibold text-text-tertiary hover:text-text-primary transition-colors"
          >
            Clear filters
          </button>
        </div>
      )}

      {reviewsQ.isLoading ? (
        <FeedSkeleton />
      ) : reviews.length === 0 ? (
        <EmptyState />
      ) : filtered.length === 0 ? (
        <NoMatches view={activeView} />
      ) : (
        <div className="space-y-3">
          {filtered.map((r) => (
            <ReviewCard
              key={r.id}
              review={r}
              isReplying={replyingId === r.id}
              onStartReply={() => setReplyingId(r.id ?? null)}
              onCancelReply={() => setReplyingId(null)}
              onSubmitReply={(reply) =>
                r.id &&
                replyReview.mutate(
                  { reviewId: r.id, reply },
                  { onSuccess: () => setReplyingId(null) },
                )
              }
              onToggleVisibility={() =>
                r.id && toggleVis.mutate({ reviewId: r.id, isVisible: r.isVisible === false })
              }
              onReport={() => {
                if (!r.id) return;
                const reason = prompt("Why are you reporting this review? (optional)");
                if (reason === null) return; // cancelled
                reportReview.mutate({ reviewId: r.id, reason: reason || undefined });
              }}
              isSavingReply={replyReview.isPending}
              isTogglingVis={toggleVis.isPending}
            />
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Review card ───────────────────────────────────────────────────────

function ReviewCard({
  review,
  isReplying,
  onStartReply,
  onCancelReply,
  onSubmitReply,
  onToggleVisibility,
  onReport,
  isSavingReply,
  isTogglingVis,
}: {
  review:             Review;
  isReplying:         boolean;
  onStartReply:       () => void;
  onCancelReply:      () => void;
  onSubmitReply:      (reply: string) => void;
  onToggleVisibility: () => void;
  onReport:           () => void;
  isSavingReply:      boolean;
  isTogglingVis:      boolean;
}) {
  const r = review;
  const [draft, setDraft] = useState(r.reply ?? "");
  const name = customerName(r);
  const initials =
    name.split(" ").filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase() || "?";
  const rating = Math.round(Number(r.rating ?? 0));
  const hidden = r.isVisible === false;
  const reported = Number(r.reportCount ?? 0) > 0;

  return (
    <article
      className={cn(
        "rounded-xl border bg-card p-4 transition-colors",
        hidden ? "border-border-subtle opacity-70" : "border-border-subtle",
      )}
    >
      {/* Header */}
      <div className="flex items-start gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-sunken border border-border-subtle text-[11px] font-bold text-text-secondary">
          {initials}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 flex-wrap">
            <p className="text-[13px] font-semibold text-text-primary truncate">{name}</p>
            <div className="flex items-center gap-0.5">
              {[1, 2, 3, 4, 5].map((s) => (
                <Star
                  key={s}
                  size={11}
                  strokeWidth={2}
                  className={s <= rating ? "text-text-primary fill-text-primary" : "text-border-default"}
                />
              ))}
            </div>
            {hidden && (
              <span className="inline-flex items-center gap-1 rounded-full bg-sunken px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-wider text-text-tertiary">
                Hidden
              </span>
            )}
            {reported && (
              <span className="inline-flex items-center gap-1 rounded-full bg-critical/10 border border-critical/15 px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-wider text-critical">
                <Flag size={8} /> {r.reportCount}
              </span>
            )}
          </div>
          <p className="text-[10.5px] text-text-disabled mt-0.5">
            {formatRelative(r.createdAt)}
            {r.order?.orderNumber && <span> · Order {r.order.orderNumber}</span>}
          </p>
        </div>
      </div>

      {/* Comment */}
      {r.comment && (
        <p className="text-[13px] text-text-secondary leading-relaxed mt-3">
          {r.comment}
        </p>
      )}

      {/* Existing reply */}
      {r.reply && !isReplying && (
        <div className="mt-3 ml-4 pl-3 border-l-2 border-border-subtle">
          <p className="text-[10.5px] font-bold uppercase tracking-wider text-text-disabled mb-1 inline-flex items-center gap-1">
            <CornerDownRight size={10} /> Your reply
            {r.repliedAt && (
              <span className="font-normal normal-case tracking-normal text-text-disabled">
                · {formatRelative(r.repliedAt)}
              </span>
            )}
          </p>
          <p className="text-[12.5px] text-text-secondary leading-relaxed">{r.reply}</p>
        </div>
      )}

      {/* Reply editor */}
      {isReplying && (
        <div className="mt-3">
          <textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Write a thoughtful reply…"
            rows={3}
            autoFocus
            maxLength={2000}
            className="w-full rounded-xl border border-border-subtle bg-card px-3.5 py-2.5 text-[13px] text-text-primary placeholder:text-text-disabled outline-none transition-colors focus:border-text-primary/30 focus:ring-1 focus:ring-text-primary/15 resize-none leading-relaxed"
          />
          <div className="flex items-center justify-end gap-2 mt-2">
            <button
              type="button"
              onClick={onCancelReply}
              className="inline-flex h-8 items-center gap-1.5 rounded-full px-4 text-[12px] font-semibold text-text-tertiary hover:text-text-primary transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => draft.trim() && onSubmitReply(draft.trim())}
              disabled={!draft.trim() || isSavingReply}
              className={cn(
                "inline-flex h-8 items-center gap-1.5 rounded-full bg-growth px-4 text-[12px] font-semibold text-growth-foreground transition-colors",
                draft.trim() && !isSavingReply ? "hover:bg-growth/90" : "opacity-50 cursor-not-allowed",
              )}
            >
              {isSavingReply ? <Loader2 size={11} className="animate-spin" /> : <MessageSquare size={11} strokeWidth={2.25} />}
              {r.reply ? "Update reply" : "Post reply"}
            </button>
          </div>
        </div>
      )}

      {/* Actions */}
      {!isReplying && (
        <div className="flex items-center gap-1 mt-3 pt-3 border-t border-border-subtle">
          <button
            type="button"
            onClick={() => { setDraft(r.reply ?? ""); onStartReply(); }}
            className="inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[11.5px] font-semibold text-text-secondary hover:bg-hover hover:text-text-primary transition-colors"
          >
            <MessageSquare size={12} strokeWidth={2.25} />
            {r.reply ? "Edit reply" : "Reply"}
          </button>
          <button
            type="button"
            onClick={onToggleVisibility}
            disabled={isTogglingVis}
            className="inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[11.5px] font-semibold text-text-secondary hover:bg-hover hover:text-text-primary transition-colors disabled:opacity-50"
          >
            {hidden ? <Eye size={12} strokeWidth={2.25} /> : <EyeOff size={12} strokeWidth={2.25} />}
            {hidden ? "Unhide" : "Hide"}
          </button>
          <button
            type="button"
            onClick={onReport}
            className="inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[11.5px] font-semibold text-text-tertiary hover:bg-critical/10 hover:text-critical transition-colors ml-auto"
          >
            <Flag size={12} strokeWidth={2.25} />
            Report
          </button>
        </div>
      )}
    </article>
  );
}

// ─── Empty + skeleton ─────────────────────────────────────────────────

function EmptyState() {
  return (
    <div className="rounded-2xl border border-dashed border-border-subtle bg-card/40 px-6 py-14 text-center">
      <div className="flex h-12 w-12 mx-auto items-center justify-center rounded-full border border-border-subtle bg-card mb-4">
        <Star size={18} className="text-text-tertiary" />
      </div>
      <p className="font-display text-[18px] font-extrabold text-text-primary tracking-tight">
        No reviews yet
      </p>
      <p className="mt-1.5 text-[12.5px] text-text-tertiary max-w-sm mx-auto">
        After customers complete orders, their ratings and comments will show up
        here for you to respond to.
      </p>
    </div>
  );
}

function NoMatches({ view }: { view: PivotId }) {
  const label = PIVOTS.find((p) => p.id === view)?.label.toLowerCase() ?? "this filter";
  return (
    <div className="rounded-xl border border-dashed border-border-subtle bg-card/40 px-4 py-10 text-center">
      <p className="text-[13px] font-semibold text-text-primary">Nothing in {label}</p>
      <p className="text-[11.5px] text-text-tertiary mt-1">
        {view === "needsReply"
          ? "You're all caught up on replies. Nice."
          : "Try a different filter."}
      </p>
    </div>
  );
}

function FeedSkeleton() {
  return (
    <div className="space-y-3 animate-pulse">
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="rounded-xl border border-border-subtle bg-card p-4 space-y-3">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-full bg-sunken" />
            <div className="flex-1 space-y-1.5">
              <div className="h-3 w-1/3 rounded bg-sunken" />
              <div className="h-2.5 w-1/4 rounded bg-sunken" />
            </div>
          </div>
          <div className="h-3 w-full rounded bg-sunken" />
          <div className="h-3 w-2/3 rounded bg-sunken" />
        </div>
      ))}
    </div>
  );
}

// ─── Helpers ──────────────────────────────────────────────────────────

function customerName(r: Review): string {
  if (r.customer?.fullName) return r.customer.fullName;
  if (r.customer?.name) return r.customer.name;
  if (r.user) return `${r.user.firstName ?? ""} ${r.user.lastName ?? ""}`.trim() || "Anonymous";
  return "Anonymous";
}

function formatRelative(iso?: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "—";
  const diff = Date.now() - d.getTime();
  const days = Math.floor(diff / 86_400_000);
  const hrs = Math.floor(diff / 3_600_000);
  if (hrs < 1) return "just now";
  if (hrs < 24) return `${hrs}h ago`;
  if (days < 30) return `${days}d ago`;
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}
