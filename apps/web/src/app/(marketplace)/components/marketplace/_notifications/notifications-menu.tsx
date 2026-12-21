"use client"

/**
 * NotificationsMenu — bell icon + popover panel for the navbar.
 *
 * Hidden entirely for signed-out users. Shows an unread-count dot for signed-in
 * users. Clicking the bell opens a popover with the latest 50 notifications.
 */

import Link from "next/link"
import { Bell, CheckCheck, Inbox, Trash2 } from "lucide-react"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { useNotifications } from "@/lib/hooks/use-notifications"
import { useIsSignedIn } from "@/lib/stores/auth-store"
import { cn } from "@/lib/utils"
import type { AppNotification } from "@/lib/api/notification-api"

export function NotificationsMenu() {
  // useSyncExternalStore-backed selector → false on SSR + first paint,
  // immediately corrects after Zustand rehydrates. The bell renders only
  // for signed-in users, so signed-out users never see it (no skeleton,
  // no width-shift in the right-side row).
  const isSignedIn = useIsSignedIn()
  const { items, unreadCount, loaded, error, markRead, markAllRead, remove } =
    useNotifications()

  if (!isSignedIn) return null

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          suppressHydrationWarning
          aria-label={
            unreadCount > 0
              ? `Notifications, ${unreadCount} unread`
              : "Notifications"
          }
          className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary/60 transition-all duration-150"
        >
          <Bell size={16} strokeWidth={2.25} />
          {unreadCount > 0 && (
            <span
              className="absolute -right-0.5 -top-0.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-foreground px-1 text-[10px] font-bold tabular-nums ring-2 ring-background text-background"
            >
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          )}
        </button>
      </PopoverTrigger>

      <PopoverContent
        align="end"
        className="w-[360px] p-0 overflow-hidden rounded-xl shadow-[0_10px_30px_-10px_rgba(0,0,0,0.18),0_4px_12px_-6px_rgba(0,0,0,0.08)]"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-3.5 py-2.5 border-b border-border/60">
          <div>
            <p className="text-sm font-bold tracking-tight text-foreground">
              Notifications
            </p>
            {unreadCount > 0 ? (
              <p className="text-[10.5px] text-muted-foreground">
                {unreadCount} unread
              </p>
            ) : (
              <p className="text-[10.5px] text-muted-foreground">All caught up</p>
            )}
          </div>
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={markAllRead}
              className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-[10.5px] font-semibold text-foreground/70 hover:bg-secondary hover:text-foreground transition-colors"
            >
              <CheckCheck size={11} strokeWidth={2.5} />
              Mark all read
            </button>
          )}
        </div>

        {/* Body */}
        <div className="max-h-[420px] overflow-y-auto">
          {!loaded ? (
            <ListSkeleton />
          ) : error ? (
            <div className="px-4 py-8 text-center text-[12px] text-muted-foreground">
              {error}
            </div>
          ) : items.length === 0 ? (
            <EmptyState />
          ) : (
            <ul className="divide-y divide-border/60">
              {items.map((n) => (
                <NotificationRow
                  key={n.id}
                  notification={n}
                  onMarkRead={() => markRead(n.id)}
                  onRemove={() => remove(n.id)}
                />
              ))}
            </ul>
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-border/60 px-3.5 py-2 bg-secondary/30">
          <Link
            href="/profile"
            className="block text-center text-[11.5px] font-semibold text-foreground/80 hover:text-foreground transition-colors"
          >
            Notification settings
          </Link>
        </div>
      </PopoverContent>
    </Popover>
  )
}

// ── Row ────────────────────────────────────────────────────────────

function NotificationRow({
  notification,
  onMarkRead,
  onRemove,
}: {
  notification: AppNotification
  onMarkRead: () => void
  onRemove: () => void
}) {
  const { isRead, title, message, createdAt } = notification

  return (
    <li
      className={cn(
        "group relative flex items-start gap-2.5 px-3.5 py-2.5 hover:bg-secondary/40 transition-colors",
        !isRead && "bg-attention-muted/15",
      )}
    >
      {/* Unread dot */}
      <div className="pt-1.5 w-2.5 shrink-0">
        {!isRead && (
          <span
            className="block h-2 w-2 rounded-full bg-foreground/60"
            aria-label="Unread"
          />
        )}
      </div>

      <button
        type="button"
        onClick={isRead ? undefined : onMarkRead}
        className="min-w-0 flex-1 text-left"
      >
        <p
          className={cn(
            "text-[12.5px] tracking-tight text-foreground",
            !isRead ? "font-bold" : "font-semibold",
          )}
        >
          {title}
        </p>
        <p className="mt-0.5 text-[11.5px] text-muted-foreground line-clamp-2 leading-snug">
          {message}
        </p>
        <p className="mt-1 text-[10px] text-muted-foreground/80 tabular-nums">
          {formatRelative(createdAt)}
        </p>
      </button>

      <button
        type="button"
        onClick={onRemove}
        aria-label="Delete notification"
        className="opacity-0 group-hover:opacity-100 inline-flex h-6 w-6 items-center justify-center rounded-md text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-all"
      >
        <Trash2 size={11} strokeWidth={2.25} />
      </button>
    </li>
  )
}

// ── States ─────────────────────────────────────────────────────────

function ListSkeleton() {
  return (
    <ul className="divide-y divide-border/60">
      {Array.from({ length: 3 }).map((_, i) => (
        <li key={i} className="px-3.5 py-3 space-y-1.5">
          <div className="h-3 w-32 rounded bg-secondary/70 animate-pulse" />
          <div className="h-2.5 w-52 rounded bg-secondary/50 animate-pulse" />
          <div className="h-2 w-16 rounded bg-secondary/40 animate-pulse" />
        </li>
      ))}
    </ul>
  )
}

function EmptyState() {
  return (
    <div className="px-4 py-10 text-center">
      <div className="mx-auto mb-2.5 flex h-10 w-10 items-center justify-center rounded-full bg-secondary">
        <Inbox size={16} strokeWidth={1.75} className="text-muted-foreground" />
      </div>
      <p className="text-[12.5px] font-semibold text-foreground">
        No notifications yet
      </p>
      <p className="mt-0.5 text-[11px] text-muted-foreground">
        Order updates and offers will show up here.
      </p>
    </div>
  )
}

// ── Time formatter ─────────────────────────────────────────────────

function formatRelative(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime()
  const minutes = Math.floor(diff / 60_000)
  if (minutes < 1) return "Just now"
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  if (days < 7) return `${days}d ago`
  return new Date(iso).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  })
}
