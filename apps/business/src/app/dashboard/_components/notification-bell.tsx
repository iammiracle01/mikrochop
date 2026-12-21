'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Bell, ShoppingCart, Star, Package, Check, Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  useNotifications, useMarkNotificationRead, useMarkAllNotificationsRead,
  type AppNotification,
} from '@/lib/hooks/use-notifications';

export function NotificationBell() {
  const router = useRouter();
  const { data } = useNotifications();
  const markRead = useMarkNotificationRead();
  const markAll = useMarkAllNotificationsRead();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  const items = data ?? [];
  const unread = items.filter((n) => !n.isRead).length;

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  const openItem = (n: AppNotification) => {
    if (!n.isRead) markRead.mutate(n.id);
    setOpen(false);
    const orderId   = n.data?.orderId;
    if (orderId)   router.push(`/dashboard/orders/${orderId}`);
    else if (n.type === 'SYSTEM') router.push('/dashboard/messages');
    else if (n.type === 'REVIEW') router.push('/dashboard/reviews');
  };

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((v) => !v)}
        className="relative flex h-9 w-9 items-center justify-center rounded-lg text-text-secondary hover:bg-hover transition-colors"
        aria-label="Notifications"
      >
        <Bell size={17} />
        {unread > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-critical px-1 text-[9px] font-bold text-white ring-2 ring-sidebar tabular-nums">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-full z-50 mt-2 w-80 overflow-hidden rounded-xl border border-border-subtle bg-elevated shadow-[0_12px_32px_-8px_rgba(0,0,0,0.25)]">
          <div className="flex items-center justify-between border-b border-border-subtle px-3.5 py-2.5">
            <p className="text-[12.5px] font-bold text-text-primary">Notifications</p>
            {unread > 0 && (
              <button onClick={() => markAll.mutate()} className="inline-flex items-center gap-1 text-[11px] font-semibold text-text-tertiary hover:text-text-primary transition-colors">
                <Check size={11} /> Mark all read
              </button>
            )}
          </div>

          <div className="max-h-96 overflow-y-auto thin-scrollbar">
            {items.length === 0 ? (
              <p className="px-3.5 py-8 text-center text-[12px] text-text-disabled">No notifications yet.</p>
            ) : (
              items.slice(0, 20).map((n) => (
                <button
                  key={n.id}
                  onClick={() => openItem(n)}
                  className={cn('flex w-full items-start gap-2.5 px-3.5 py-2.5 text-left transition-colors hover:bg-hover border-b border-border-subtle last:border-0',
                    !n.isRead && 'bg-growth/[0.04]')}
                >
                  <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-sunken text-text-tertiary">
                    {icon(n.type)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[12.5px] font-semibold text-text-primary">{n.title}</p>
                    <p className="truncate text-[11.5px] text-text-secondary">{n.message}</p>
                    <p className="mt-0.5 text-[10px] text-text-disabled">{ago(n.createdAt)}</p>
                  </div>
                  {!n.isRead && <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-growth" />}
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function icon(type: string) {
  if (type === 'ORDER') return <ShoppingCart size={13} />;
  if (type === 'REVIEW') return <Star size={13} />;
  if (type === 'LOW_STOCK') return <Package size={13} />;
  return <Sparkles size={13} />;
}

function ago(iso: string) {
  const m = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}
