"use client";

import { useState } from "react";
import {
  Search,
  X,
  Mail,
  MailOpen,
  Trash2,
  Phone,
  Clock,
  Loader2,
  ChevronRight,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  useTenantMessages,
  useMarkMessageRead,
  useDeleteTenantMessage,
} from "@/lib/hooks/use-dashboard";
import { asArray } from "../_components/resource-page";

interface TenantMessage {
  id:          string;
  senderName:  string;
  senderEmail: string;
  senderPhone: string | null;
  subject:     string | null;
  message:     string;
  isRead:      boolean;
  readAt:      string | null;
  createdAt:   string;
}

export default function MessagesPage() {
  const messagesQ   = useTenantMessages();
  const markRead    = useMarkMessageRead();
  const deleteMsg   = useDeleteTenantMessage();

  const raw      = messagesQ.data?.data ?? messagesQ.data;
  const messages = asArray<TenantMessage>(raw);

  const [search,   setSearch]   = useState("");
  const [filter,   setFilter]   = useState<"all" | "unread">("all");
  const [selected, setSelected] = useState<TenantMessage | null>(null);

  const filtered = messages.filter((m) => {
    if (filter === "unread" && m.isRead) return false;
    const q = search.trim().toLowerCase();
    if (q) {
      return [m.senderName, m.senderEmail, m.subject ?? "", m.message]
        .join(" ")
        .toLowerCase()
        .includes(q);
    }
    return true;
  });

  const unreadCount = messages.filter((m) => !m.isRead).length;

  function openMessage(msg: TenantMessage) {
    setSelected(msg);
    if (!msg.isRead) markRead.mutate(msg.id);
  }

  function handleDelete(msgId: string) {
    deleteMsg.mutate(msgId);
    if (selected?.id === msgId) setSelected(null);
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-7 pb-12">
      <header className="mb-5 flex items-start justify-between gap-4">
        <div>
          <p className="text-[13px] text-text-secondary max-w-md leading-relaxed">
            Messages from customers sent through your storefront contact form.
          </p>
        </div>
        {unreadCount > 0 && (
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-foreground/[0.06] border border-border px-3 py-1 text-[11.5px] font-bold text-foreground">
            <Mail size={11} strokeWidth={2.5} />
            {unreadCount} unread
          </span>
        )}
      </header>

      {/* Filter + search */}
      <div className="flex flex-wrap items-center gap-3 mb-5">
        <div className="flex items-center gap-1">
          {(["all", "unread"] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={cn(
                "inline-flex h-8 items-center gap-1.5 rounded-full px-3.5 text-[12.5px] font-semibold transition-colors",
                filter === f
                  ? "bg-primary text-primary-foreground"
                  : "text-text-tertiary hover:text-text-primary hover:bg-hover",
              )}
            >
              {f === "all" ? "All" : `Unread${unreadCount > 0 ? ` (${unreadCount})` : ""}`}
            </button>
          ))}
        </div>

        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-disabled pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search messages…"
            className="h-9 w-full rounded-full border border-border-subtle bg-card pl-9 pr-9 text-[13px] text-text-primary placeholder:text-text-disabled outline-none focus:border-text-primary/30 focus:ring-1 focus:ring-text-primary/15"
          />
          {search && (
            <button type="button" onClick={() => setSearch("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-text-disabled hover:text-text-primary">
              <X size={13} />
            </button>
          )}
        </div>
      </div>

      {/* Layout: list + detail */}
      <div className="grid gap-4 lg:grid-cols-[340px_1fr]">
        {/* List */}
        <div className="space-y-1.5">
          {messagesQ.isLoading ? (
            <ListSkeleton />
          ) : filtered.length === 0 ? (
            <EmptyState filter={filter} hasSearch={!!search.trim()} />
          ) : (
            filtered.map((msg) => (
              <button
                key={msg.id}
                type="button"
                onClick={() => openMessage(msg)}
                className={cn(
                  "w-full rounded-xl border px-4 py-3 text-left transition-colors",
                  selected?.id === msg.id
                    ? "border-primary/30 bg-primary/5"
                    : "border-border-subtle bg-card hover:bg-hover",
                )}
              >
                <div className="flex items-start gap-2.5">
                  <div className={cn("mt-1 h-2 w-2 shrink-0 rounded-full", msg.isRead ? "bg-transparent" : "bg-foreground/60")} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className={cn("truncate text-[13px]", msg.isRead ? "font-medium text-text-primary" : "font-bold text-text-primary")}>
                        {msg.senderName}
                      </p>
                      <span className="shrink-0 text-[10.5px] text-text-disabled">{formatDate(msg.createdAt)}</span>
                    </div>
                    {msg.subject && (
                      <p className="mt-0.5 truncate text-[11.5px] font-semibold text-text-secondary">{msg.subject}</p>
                    )}
                    <p className="mt-0.5 line-clamp-2 text-[11.5px] text-text-tertiary leading-relaxed">
                      {msg.message}
                    </p>
                  </div>
                  <ChevronRight size={13} className="mt-1 shrink-0 text-text-disabled" />
                </div>
              </button>
            ))
          )}
        </div>

        {/* Detail panel */}
        <div className="rounded-2xl border border-border-subtle bg-card min-h-[300px]">
          {selected ? (
            <div className="flex h-full flex-col">
              <div className="flex items-start justify-between gap-4 border-b border-border-subtle px-5 py-4">
                <div className="min-w-0">
                  <h2 className="font-display text-[16px] font-bold text-text-primary">
                    {selected.subject || "No subject"}
                  </h2>
                  <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span className="flex items-center gap-1 text-[11.5px] text-text-secondary">
                      <Mail size={10} strokeWidth={2} className="text-text-disabled" />
                      {selected.senderName} &lt;{selected.senderEmail}&gt;
                    </span>
                    {selected.senderPhone && (
                      <span className="flex items-center gap-1 text-[11.5px] text-text-tertiary">
                        <Phone size={10} strokeWidth={2} className="text-text-disabled" />
                        {selected.senderPhone}
                      </span>
                    )}
                    <span className="flex items-center gap-1 text-[11px] text-text-disabled">
                      <Clock size={10} strokeWidth={2} />
                      {formatFullDate(selected.createdAt)}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleDelete(selected.id)}
                  disabled={deleteMsg.isPending}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-text-tertiary hover:bg-critical/10 hover:text-critical transition-colors disabled:opacity-50"
                  aria-label="Delete message"
                >
                  {deleteMsg.isPending ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} strokeWidth={2} />}
                </button>
              </div>

              <div className="flex-1 px-5 py-5">
                <p className="text-[14px] text-text-secondary leading-relaxed whitespace-pre-wrap">
                  {selected.message}
                </p>
              </div>

              <div className="border-t border-border-subtle px-5 py-3">
                <a
                  href={`mailto:${selected.senderEmail}?subject=Re: ${encodeURIComponent(selected.subject ?? "Your message")}`}
                  className="inline-flex h-9 items-center gap-2 rounded-full bg-primary px-4 text-[12.5px] font-semibold text-primary-foreground shadow-sm hover:bg-primary/90 transition-colors"
                >
                  <Mail size={13} strokeWidth={2.25} />
                  Reply via email
                </a>
              </div>
            </div>
          ) : (
            <div className="flex h-full flex-col items-center justify-center px-6 py-16 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-full border border-border-subtle bg-sunken mb-4">
                <MailOpen size={18} className="text-text-tertiary" />
              </div>
              <p className="font-display text-[15px] font-bold text-text-primary">Select a message</p>
              <p className="mt-1 text-[12px] text-text-tertiary max-w-xs">
                Choose a message from the list to read it here.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function EmptyState({ filter, hasSearch }: { filter: string; hasSearch: boolean }) {
  return (
    <div className="rounded-2xl border border-dashed border-border-subtle bg-card/40 px-6 py-12 text-center">
      <div className="flex h-12 w-12 mx-auto items-center justify-center rounded-full border border-border-subtle bg-card mb-4">
        <Mail size={18} className="text-text-tertiary" />
      </div>
      <p className="font-display text-[17px] font-extrabold text-text-primary tracking-tight">
        {hasSearch ? "No matches" : filter === "unread" ? "All caught up" : "No messages yet"}
      </p>
      <p className="mt-1.5 text-[12.5px] text-text-tertiary max-w-sm mx-auto">
        {hasSearch
          ? "No messages match your search."
          : filter === "unread"
            ? "You've read all incoming messages."
            : "Customer messages from your storefront contact form will appear here."}
      </p>
    </div>
  );
}

function ListSkeleton() {
  return (
    <div className="space-y-1.5 animate-pulse">
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} className="rounded-xl border border-border-subtle bg-card p-4">
          <div className="flex items-center gap-3">
            <div className="h-2 w-2 rounded-full bg-sunken" />
            <div className="flex-1 space-y-2">
              <div className="h-3 w-1/3 rounded bg-sunken" />
              <div className="h-2.5 w-2/3 rounded bg-sunken" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  const diff = Date.now() - d.getTime();
  const hrs = Math.floor(diff / 3_600_000);
  if (hrs < 1) return "just now";
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(diff / 86_400_000);
  if (days < 7) return `${days}d ago`;
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function formatFullDate(iso: string): string {
  return new Date(iso).toLocaleString("en-US", {
    month: "short", day: "numeric", year: "numeric",
    hour: "numeric", minute: "2-digit",
  });
}
