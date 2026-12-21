// app/dashboard/support/page.tsx
"use client";

/**
 * Support — help tickets you raise with the Mikrochop team.
 *
 * Pivots: Open / Resolved / All. Each row shows subject, last activity,
 * priority and status. New-ticket modal collects subject, category,
 * priority and message.
 */

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Plus,
  Search,
  X,
  LifeBuoy,
  ChevronDown,
  ChevronRight,
  Loader2,
  MessageSquare,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  useTickets,
  useCreateTicket,
} from "@/lib/hooks/use-dashboard";
import { asArray } from "../_components/resource-page";

type Status = "OPEN" | "IN_PROGRESS" | "WAITING_ON_CUSTOMER" | "RESOLVED" | "CLOSED";
type Priority = "LOW" | "NORMAL" | "HIGH" | "URGENT";

const STATUS_META: Record<Status, { label: string; dotCls: string; chipCls: string }> = {
  OPEN:                { label: "Open",        dotCls: "bg-growth",         chipCls: "bg-growth/10 text-growth border-growth/15" },
  IN_PROGRESS:         { label: "In progress", dotCls: "bg-info",      chipCls: "bg-sunken text-text-primary border-border-subtle" },
  WAITING_ON_CUSTOMER: { label: "Your reply",  dotCls: "bg-critical",       chipCls: "bg-critical/10 text-critical border-critical/15" },
  RESOLVED:            { label: "Resolved",    dotCls: "bg-text-disabled",  chipCls: "bg-sunken text-text-tertiary border-border-subtle" },
  CLOSED:              { label: "Closed",      dotCls: "bg-text-disabled",  chipCls: "bg-sunken text-text-tertiary border-border-subtle" },
};

const PRIORITY_META: Record<Priority, { label: string; cls: string }> = {
  LOW:    { label: "Low",    cls: "text-text-disabled" },
  NORMAL: { label: "Normal", cls: "text-text-tertiary" },
  HIGH:   { label: "High",   cls: "text-text-primary" },
  URGENT: { label: "Urgent", cls: "text-critical" },
};

interface Ticket {
  id?: string;
  subject?: string;
  category?: string | null;
  priority?: Priority | string;
  status?: Status | string;
  messageCount?: number;
  lastMessageAt?: string | null;
  createdAt?: string | null;
  updatedAt?: string | null;
}

type PivotId = "open" | "resolved" | "all";
const PIVOTS: { id: PivotId; label: string }[] = [
  { id: "open",     label: "Open"     },
  { id: "resolved", label: "Resolved" },
  { id: "all",      label: "All"      },
];

const OPEN_STATUSES: Status[] = ["OPEN", "IN_PROGRESS", "WAITING_ON_CUSTOMER"];

export default function SupportPage() {
  const router       = useRouter();
  const ticketsQ     = useTickets({ limit: 200 } as any);
  const createTicket = useCreateTicket();

  const tickets = asArray<Ticket>(ticketsQ.data);

  const [activeView, setActiveView] = useState<PivotId>("open");
  const [search,     setSearch]     = useState("");
  const [createOpen, setCreateOpen] = useState(false);

  const counts = useMemo(() => {
    const c: Record<PivotId, number> = { open: 0, resolved: 0, all: tickets.length };
    for (const t of tickets) {
      const s = (t.status ?? "OPEN") as Status;
      if (OPEN_STATUSES.includes(s)) c.open++;
      if (s === "RESOLVED" || s === "CLOSED") c.resolved++;
    }
    return c;
  }, [tickets]);

  const filtered = useMemo(() => {
    let r = tickets.filter((t) => {
      const s = (t.status ?? "OPEN") as Status;
      if (activeView === "open" && !OPEN_STATUSES.includes(s)) return false;
      if (activeView === "resolved" && s !== "RESOLVED" && s !== "CLOSED") return false;
      return true;
    });
    const q = search.trim().toLowerCase();
    if (q) {
      r = r.filter((t) =>
        [t.subject ?? "", t.category ?? ""].join(" ").toLowerCase().includes(q),
      );
    }
    return [...r].sort(
      (a, b) =>
        Date.parse(b.lastMessageAt ?? b.updatedAt ?? b.createdAt ?? "0") -
        Date.parse(a.lastMessageAt ?? a.updatedAt ?? a.createdAt ?? "0"),
    );
  }, [tickets, activeView, search]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-7 pb-12">
      <header className="flex flex-wrap items-start justify-between gap-4 mb-5">
        <p className="text-[13px] text-text-secondary max-w-md leading-relaxed">
          Need a hand? Raise a ticket and the Mikrochop team will get back to
          you. Track all your conversations here.
        </p>
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex h-10 items-center gap-2 rounded-full bg-growth px-5 text-[12.5px] font-semibold text-growth-foreground shadow-[0_1px_3px_-1px_rgba(0,0,0,0.25),inset_0_1px_0_rgba(255,255,255,0.08)] hover:bg-growth/90 transition-colors"
        >
          <Plus size={14} strokeWidth={2.5} />
          New ticket
        </button>
      </header>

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
          placeholder="Search tickets…"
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

      {ticketsQ.isLoading ? (
        <ListSkeleton />
      ) : tickets.length === 0 ? (
        <EmptyState onAddNew={() => setCreateOpen(true)} />
      ) : filtered.length === 0 ? (
        <NoMatches view={activeView} />
      ) : (
        <div className="overflow-hidden rounded-xl border border-border-subtle">
          {filtered.map((t, i) => (
            <TicketRow
              key={t.id ?? i}
              ticket={t}
              isLast={i === filtered.length - 1}
              onClick={() => t.id && router.push(`/dashboard/support/${t.id}`)}
            />
          ))}
        </div>
      )}

      {createOpen && (
        <CreateTicketModal
          isSaving={createTicket.isPending}
          onCancel={() => setCreateOpen(false)}
          onSave={(data) =>
            createTicket.mutate(data as any, {
              onSuccess: (result: any) => {
                setCreateOpen(false);
                const id = result?.ticket?.id ?? result?.id;
                if (id) router.push(`/dashboard/support/${id}`);
              },
            })
          }
        />
      )}
    </div>
  );
}

// ─── Row ──────────────────────────────────────────────────────────────

function TicketRow({
  ticket,
  isLast,
  onClick,
}: {
  ticket:  Ticket;
  isLast:  boolean;
  onClick: () => void;
}) {
  const t = ticket;
  const status = (t.status ?? "OPEN") as Status;
  const sMeta = STATUS_META[status] ?? STATUS_META.OPEN;
  const priority = (t.priority ?? "NORMAL") as Priority;
  const pMeta = PRIORITY_META[priority] ?? PRIORITY_META.NORMAL;

  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "group flex items-center gap-3 w-full px-4 py-3.5 text-left hover:bg-hover transition-colors",
        !isLast && "border-b border-border-subtle",
      )}
    >
      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-sunken border border-border-subtle text-text-tertiary shrink-0">
        <LifeBuoy size={14} strokeWidth={2} />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-[13px] font-semibold text-text-primary truncate">
          {t.subject ?? "Untitled ticket"}
        </p>
        <p className="text-[10.5px] text-text-tertiary mt-0.5">
          {t.category && <span>{t.category} · </span>}
          <span className={cn("font-semibold", pMeta.cls)}>{pMeta.label}</span>
          <span className="text-text-disabled">
            {" · "}
            {formatRelative(t.lastMessageAt ?? t.updatedAt ?? t.createdAt)}
          </span>
          {t.messageCount != null && t.messageCount > 0 && (
            <span className="text-text-disabled inline-flex items-center gap-0.5 ml-1.5">
              <MessageSquare size={9} /> {t.messageCount}
            </span>
          )}
        </p>
      </div>
      <span
        className={cn(
          "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10.5px] font-bold uppercase tracking-wider shrink-0",
          sMeta.chipCls,
        )}
      >
        <span className={cn("h-1.5 w-1.5 rounded-full", sMeta.dotCls)} />
        {sMeta.label}
      </span>
      <ChevronRight
        size={12}
        className="text-text-disabled opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
      />
    </button>
  );
}

// ─── Create modal ─────────────────────────────────────────────────────

const CATEGORIES = [
  "Orders & payments",
  "Menu & products",
  "Account & billing",
  "Technical issue",
  "Feature request",
  "Other",
];

const PRIORITIES: { value: Priority; label: string; description: string }[] = [
  { value: "LOW",    label: "Low",    description: "Minor — no rush." },
  { value: "NORMAL", label: "Normal", description: "Standard request." },
  { value: "HIGH",   label: "High",   description: "Affecting your work." },
  { value: "URGENT", label: "Urgent", description: "Store is impacted now." },
];

function CreateTicketModal({
  isSaving,
  onCancel,
  onSave,
}: {
  isSaving: boolean;
  onCancel: () => void;
  onSave:   (data: { subject: string; message: string; category?: string; priority: Priority }) => void;
}) {
  const [subject, setSubject]   = useState("");
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [priority, setPriority] = useState<Priority>("NORMAL");
  const [message, setMessage]   = useState("");

  const canSave = subject.trim().length > 0 && message.trim().length > 0;

  return (
    <>
      <div className="fixed inset-0 z-40 bg-black/40 backdrop-blur-[2px]" onClick={onCancel} />
      <div
        role="dialog"
        className="fixed left-1/2 top-1/2 z-50 -translate-x-1/2 -translate-y-1/2 w-[calc(100%-2rem)] max-w-lg rounded-2xl border border-border-subtle bg-elevated p-6 shadow-2xl max-h-[90vh] overflow-y-auto thin-scrollbar"
      >
        <div className="flex items-start justify-between gap-4 mb-4">
          <div>
            <h3 className="font-display text-[18px] font-extrabold text-text-primary tracking-tight">
              New support ticket
            </h3>
            <p className="text-[12px] text-text-tertiary mt-1">
              Tell us what's going on and we'll help.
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

        <label className="block mb-4">
          <span className="block text-[11.5px] font-semibold text-text-tertiary uppercase tracking-wider mb-1.5">
            Subject <span className="text-critical">*</span>
          </span>
          <input
            type="text"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="A short summary"
            maxLength={200}
            autoFocus
            className={inputCls}
          />
        </label>

        <label className="block mb-4">
          <span className="block text-[11.5px] font-semibold text-text-tertiary uppercase tracking-wider mb-1.5">
            Category
          </span>
          <div className="relative">
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className={cn(inputCls, "pr-9 appearance-none cursor-pointer")}
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <ChevronDown size={13} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-text-tertiary pointer-events-none" />
          </div>
        </label>

        <p className="text-[11.5px] font-semibold text-text-tertiary uppercase tracking-wider mb-2">
          Priority
        </p>
        <div className="grid grid-cols-2 gap-2 mb-4">
          {PRIORITIES.map((p) => {
            const active = priority === p.value;
            return (
              <button
                key={p.value}
                type="button"
                onClick={() => setPriority(p.value)}
                className={cn(
                  "flex items-start gap-2.5 rounded-xl border px-3 py-2.5 text-left transition-colors",
                  active ? "border-text-primary/30 bg-card" : "border-border-subtle bg-card hover:bg-hover",
                )}
              >
                <span
                  className={cn(
                    "flex h-4 w-4 mt-0.5 items-center justify-center rounded-full border-2 shrink-0 transition-colors",
                    active ? "border-text-primary" : "border-border-default",
                  )}
                >
                  {active && <span className="h-1.5 w-1.5 rounded-full bg-primary" />}
                </span>
                <div className="min-w-0">
                  <p className={cn(
                    "text-[12.5px] font-semibold",
                    p.value === "URGENT" ? "text-critical" : "text-text-primary",
                  )}>
                    {p.label}
                  </p>
                  <p className="text-[10.5px] text-text-tertiary mt-0.5 leading-snug">{p.description}</p>
                </div>
              </button>
            );
          })}
        </div>

        <label className="block mb-1">
          <span className="block text-[11.5px] font-semibold text-text-tertiary uppercase tracking-wider mb-1.5">
            Message <span className="text-critical">*</span>
          </span>
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Describe the issue in detail. The more context, the faster we can help."
            rows={5}
            maxLength={5000}
            className={cn(inputCls, "resize-none leading-relaxed h-auto py-2.5")}
          />
        </label>

        <div className="flex items-center justify-end gap-2 mt-5">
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
            onClick={() =>
              canSave &&
              onSave({
                subject: subject.trim(),
                message: message.trim(),
                priority,
                ...(category ? { category } : {}),
              })
            }
            disabled={!canSave || isSaving}
            className={cn(
              "inline-flex h-9 items-center gap-1.5 rounded-full bg-growth px-4 text-[12px] font-semibold text-growth-foreground transition-colors",
              canSave && !isSaving ? "hover:bg-growth/90" : "opacity-50 cursor-not-allowed",
            )}
          >
            {isSaving ? <Loader2 size={12} className="animate-spin" /> : <Plus size={12} strokeWidth={2.5} />}
            Submit ticket
          </button>
        </div>
      </div>
    </>
  );
}

// ─── Helpers ──────────────────────────────────────────────────────────

const inputCls =
  "h-10 w-full rounded-xl border border-border-subtle bg-card px-3.5 text-[13px] text-text-primary placeholder:text-text-disabled outline-none transition-colors focus:border-text-primary/30 focus:ring-1 focus:ring-text-primary/15";

function EmptyState({ onAddNew }: { onAddNew: () => void }) {
  return (
    <div className="rounded-2xl border border-dashed border-border-subtle bg-card/40 px-6 py-14 text-center">
      <div className="flex h-12 w-12 mx-auto items-center justify-center rounded-full border border-border-subtle bg-card mb-4">
        <LifeBuoy size={18} className="text-text-tertiary" />
      </div>
      <p className="font-display text-[18px] font-extrabold text-text-primary tracking-tight">
        No tickets yet
      </p>
      <p className="mt-1.5 text-[12.5px] text-text-tertiary max-w-sm mx-auto">
        Hit a snag or have a question? Raise a ticket and we'll help you out.
      </p>
      <button
        type="button"
        onClick={onAddNew}
        className="mt-5 inline-flex h-9 items-center gap-1.5 rounded-full bg-growth px-4 text-[12px] font-semibold text-growth-foreground hover:bg-growth/90 transition-colors"
      >
        <Plus size={13} strokeWidth={2.5} />
        Raise a ticket
      </button>
    </div>
  );
}

function NoMatches({ view }: { view: PivotId }) {
  return (
    <div className="rounded-xl border border-dashed border-border-subtle bg-card/40 px-4 py-10 text-center">
      <p className="text-[13px] font-semibold text-text-primary">
        {view === "open" ? "No open tickets" : "Nothing here"}
      </p>
      <p className="text-[11.5px] text-text-tertiary mt-1">
        {view === "open" ? "You're all caught up." : "Try a different filter or search."}
      </p>
    </div>
  );
}

function ListSkeleton() {
  return (
    <div className="rounded-xl border border-border-subtle overflow-hidden animate-pulse">
      {Array.from({ length: 5 }).map((_, i) => (
        <div
          key={i}
          className={cn(
            "flex items-center gap-3 px-4 py-3.5",
            i < 4 && "border-b border-border-subtle",
          )}
        >
          <div className="h-9 w-9 rounded-lg bg-sunken shrink-0" />
          <div className="flex-1 space-y-1.5">
            <div className="h-3 w-1/2 rounded bg-sunken" />
            <div className="h-2.5 w-1/3 rounded bg-sunken" />
          </div>
          <div className="h-5 w-20 rounded-full bg-sunken" />
        </div>
      ))}
    </div>
  );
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
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}
