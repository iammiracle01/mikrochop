// app/dashboard/support/[id]/page.tsx
"use client";

/**
 * Support ticket thread — chat-style conversation.
 *
 * Header shows the ticket subject + status + meta. Below: the message
 * thread (yours right-aligned, support left-aligned), then a composer
 * pinned at the bottom.
 */

import { useState, useRef, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  AlertTriangle,
  RefreshCw,
  Loader2,
  Send,
  Headset,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  useTicket,
  useTicketMessages,
  useAddTicketMessage,
} from "@/lib/hooks/use-dashboard";
import { useUser } from "@/lib/stores/auth-store";
import { asArray } from "../../_components/resource-page";

type Status = "OPEN" | "IN_PROGRESS" | "WAITING_ON_CUSTOMER" | "RESOLVED" | "CLOSED";

const STATUS_META: Record<Status, { label: string; dotCls: string; chipCls: string; description: string }> = {
  OPEN:                { label: "Open",        dotCls: "bg-growth",        chipCls: "bg-growth/10 text-growth border-growth/15",       description: "Submitted, awaiting first response." },
  IN_PROGRESS:         { label: "In progress", dotCls: "bg-info",     chipCls: "bg-sunken text-text-primary border-border-subtle", description: "The team is working on it." },
  WAITING_ON_CUSTOMER: { label: "Your reply",  dotCls: "bg-critical",      chipCls: "bg-critical/10 text-critical border-critical/15",  description: "The team is waiting on your response." },
  RESOLVED:            { label: "Resolved",    dotCls: "bg-text-disabled", chipCls: "bg-sunken text-text-tertiary border-border-subtle", description: "Marked resolved by the team." },
  CLOSED:              { label: "Closed",      dotCls: "bg-text-disabled", chipCls: "bg-sunken text-text-tertiary border-border-subtle", description: "This ticket is closed." },
};

interface Ticket {
  id?: string;
  subject?: string;
  category?: string | null;
  priority?: string;
  status?: Status | string;
  createdAt?: string | null;
}

interface Message {
  id?: string;
  body?: string;
  message?: string;
  authorId?: string;
  isInternal?: boolean;
  createdAt?: string | null;
}

export default function TicketThreadPage() {
  const router   = useRouter();
  const params   = useParams();
  const ticketId = String(params?.id ?? "");
  const me       = useUser();

  const { data: ticket, isLoading, error, refetch } = useTicket(ticketId) as {
    data:      Ticket | undefined;
    isLoading: boolean;
    error:     unknown;
    refetch:   () => void;
  };

  const messagesQ  = useTicketMessages(ticketId);
  const addMessage = useAddTicketMessage();

  const [draft, setDraft] = useState("");
  const endRef = useRef<HTMLDivElement>(null);

  const messages = asArray<Message>(messagesQ.data);

  // Scroll to bottom on new messages
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  if (isLoading) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 animate-pulse space-y-6">
        <div className="h-3 w-32 rounded bg-sunken" />
        <div className="h-8 w-64 rounded bg-sunken" />
        <div className="space-y-4 mt-8">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className={cn("h-16 rounded-2xl bg-sunken/60", i % 2 === 0 ? "w-3/4" : "w-2/3 ml-auto")} />
          ))}
        </div>
      </div>
    );
  }

  if (error || !ticket || !ticket.id) {
    return (
      <div className="max-w-md mx-auto px-4 pt-28 text-center">
        <div className="flex h-12 w-12 mx-auto items-center justify-center rounded-full border border-border-subtle bg-card mb-5">
          <AlertTriangle size={18} className="text-text-tertiary" />
        </div>
        <p className="font-display text-[20px] font-extrabold text-text-primary tracking-tight">
          Ticket not found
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
            onClick={() => router.push("/dashboard/support")}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border-subtle bg-card px-4 text-[12px] font-semibold text-text-secondary hover:bg-hover hover:text-text-primary transition-colors"
          >
            <ArrowLeft size={12} /> Go back
          </button>
        </div>
      </div>
    );
  }

  const status = (ticket.status ?? "OPEN") as Status;
  const sMeta = STATUS_META[status] ?? STATUS_META.OPEN;
  const isClosed = status === "CLOSED" || status === "RESOLVED";

  const handleSend = () => {
    if (!draft.trim()) return;
    addMessage.mutate(
      { ticketId, data: { message: draft.trim(), isInternal: false } },
      {
        onSuccess: () => {
          setDraft("");
          messagesQ.refetch();
          refetch();
        },
      },
    );
  };

  // Messages carry only authorId. Anyone on this store's side authored from
  // their own user account; the other party in a tenant support thread is the
  // Mikrochop platform team. So: authored by me → "You", otherwise → support.
  const isMine = (m: Message): boolean =>
    !!m.authorId && !!me?.id && m.authorId === me.id;

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 flex flex-col min-h-[calc(100vh-3.5rem)]">
      <div className="flex items-center mb-6">
        <button
          type="button"
          onClick={() => router.push("/dashboard/support")}
          className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-text-tertiary hover:text-text-primary transition-colors"
        >
          <ArrowLeft size={13} strokeWidth={2.25} />
          All tickets
        </button>
      </div>

      {/* Ticket header */}
      <header className="pb-6 border-b border-border-subtle">
        <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-text-tertiary mb-1.5">
          Support
          {ticket.category && (
            <span className="lowercase tracking-normal"> · {ticket.category}</span>
          )}
        </p>
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <h1 className="font-display text-[22px] sm:text-[26px] font-extrabold leading-tight tracking-tight text-text-primary max-w-xl">
            {ticket.subject ?? "Untitled ticket"}
          </h1>
          <span
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10.5px] font-bold uppercase tracking-wider shrink-0",
              sMeta.chipCls,
            )}
          >
            <span className={cn("h-1.5 w-1.5 rounded-full", sMeta.dotCls)} />
            {sMeta.label}
          </span>
        </div>
        <p className="text-[11.5px] text-text-tertiary mt-2">{sMeta.description}</p>
      </header>

      {/* Thread */}
      <div className="flex-1 py-6 space-y-4">
        {messagesQ.isLoading ? (
          <div className="space-y-4 animate-pulse">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className={cn("h-16 rounded-2xl bg-sunken/60 max-w-[80%]", i % 2 === 1 && "ml-auto")} />
            ))}
          </div>
        ) : messages.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border-subtle bg-card/40 px-4 py-10 text-center">
            <p className="text-[12.5px] text-text-tertiary">
              No replies yet. The team will respond here — you'll see it in this thread.
            </p>
          </div>
        ) : (
          messages
            .filter((m) => !m.isInternal)
            .map((m, i) => (
              <MessageBubble key={m.id ?? i} message={m} mine={isMine(m)} />
            ))
        )}
        <div ref={endRef} />
      </div>

      {/* Composer */}
      {isClosed ? (
        <div className="sticky bottom-0 bg-background/95 backdrop-blur-md -mx-4 sm:-mx-6 px-4 sm:px-6 py-4 border-t border-border-subtle">
          <p className="text-center text-[12px] text-text-tertiary">
            This ticket is {sMeta.label.toLowerCase()}. Need more help?{" "}
            <button
              type="button"
              onClick={() => router.push("/dashboard/support")}
              className="font-semibold text-text-primary underline underline-offset-2"
            >
              Raise a new ticket
            </button>
            .
          </p>
        </div>
      ) : (
        <div className="sticky bottom-0 bg-background/95 backdrop-blur-md -mx-4 sm:-mx-6 px-4 sm:px-6 py-4 border-t border-border-subtle">
          <div className="flex items-end gap-2">
            <textarea
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                  e.preventDefault();
                  handleSend();
                }
              }}
              placeholder="Write a reply…  (⌘↵ to send)"
              rows={2}
              maxLength={5000}
              className="flex-1 rounded-xl border border-border-subtle bg-card px-3.5 py-2.5 text-[13px] text-text-primary placeholder:text-text-disabled outline-none transition-colors focus:border-primary/30 focus:ring-1 focus:ring-text-primary/15 resize-none leading-relaxed"
            />
            <button
              type="button"
              onClick={handleSend}
              disabled={!draft.trim() || addMessage.isPending}
              className={cn(
                "inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-growth text-growth-foreground shadow-[0_1px_3px_-1px_rgba(0,0,0,0.25),inset_0_1px_0_rgba(255,255,255,0.08)] transition-colors",
                draft.trim() && !addMessage.isPending ? "hover:bg-growth/90" : "opacity-50 cursor-not-allowed",
              )}
            >
              {addMessage.isPending ? (
                <Loader2 size={15} className="animate-spin" />
              ) : (
                <Send size={15} strokeWidth={2.25} />
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Message bubble ────────────────────────────────────────────────────

function MessageBubble({ message, mine }: { message: Message; mine: boolean }) {
  const body = message.body ?? message.message ?? "";
  const name = mine ? "You" : "Mikrochop support";

  return (
    <div className={cn("flex gap-2.5", mine ? "flex-row-reverse" : "flex-row")}>
      {/* Avatar */}
      <div
        className={cn(
          "flex h-8 w-8 shrink-0 items-center justify-center rounded-full border",
          mine
            ? "bg-primary border-primary text-primary-foreground"
            : "bg-sunken border-border-subtle text-text-tertiary",
        )}
      >
        {mine ? (
          <span className="text-[10px] font-bold">
            {(name === "You" ? "Y" : name).slice(0, 1).toUpperCase()}
          </span>
        ) : (
          <Headset size={13} strokeWidth={2} />
        )}
      </div>

      {/* Bubble */}
      <div className={cn("min-w-0 max-w-[78%]", mine ? "items-end" : "items-start")}>
        <div className={cn("flex items-baseline gap-2 mb-1", mine ? "flex-row-reverse" : "flex-row")}>
          <span className="text-[11px] font-semibold text-text-secondary">{name}</span>
          <span className="text-[10px] text-text-disabled tabular-nums">
            {formatTime(message.createdAt)}
          </span>
        </div>
        <div
          className={cn(
            "rounded-2xl px-3.5 py-2.5 text-[13px] leading-relaxed whitespace-pre-line",
            mine
              ? "bg-primary text-primary-foreground rounded-tr-sm"
              : "bg-card border border-border-subtle text-text-primary rounded-tl-sm",
          )}
        >
          {body}
        </div>
      </div>
    </div>
  );
}

function formatTime(iso?: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "";
  const today = new Date();
  const sameDay =
    d.getFullYear() === today.getFullYear() &&
    d.getMonth() === today.getMonth() &&
    d.getDate() === today.getDate();
  const time = d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  if (sameDay) return time;
  return `${d.toLocaleDateString("en-US", { month: "short", day: "numeric" })} · ${time}`;
}
