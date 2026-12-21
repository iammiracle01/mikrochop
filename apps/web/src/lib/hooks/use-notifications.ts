/**
 * Notifications hook — auth-gated list + unread badge.
 *
 * Loads notifications once after sign-in. `refresh()` for manual reload.
 * `markRead`, `markAllRead`, `remove` mutate optimistically.
 */

"use client";

import { useCallback, useEffect, useState } from "react";
import {
  notificationApi,
  type AppNotification,
} from "../api/notification-api";
import { useAuthStore } from "../stores/auth-store";

export function useNotifications() {
  const isSignedIn = useAuthStore((s) => s.isAuthenticated);

  const [items,   setItems]   = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(false);
  const [loaded,  setLoaded]  = useState(false);
  const [error,   setError]   = useState<string | null>(null);

  const unreadCount = items.filter((n) => !n.isRead).length;

  const refresh = useCallback(async () => {
    if (!isSignedIn) return;
    setLoading(true);
    setError(null);
    try {
      const list = await notificationApi.list();
      setItems(Array.isArray(list) ? list : []);
    } catch (err: any) {
      setError(err?.response?.data?.message ?? "Could not load notifications");
    } finally {
      setLoaded(true);
      setLoading(false);
    }
  }, [isSignedIn]);

  useEffect(() => {
    if (!isSignedIn) {
      setItems([]);
      setLoaded(false);
      return;
    }
    if (!loaded && !loading) refresh();
  }, [isSignedIn, loaded, loading, refresh]);

  const markRead = useCallback(async (id: string) => {
    const prev = items;
    setItems((curr) =>
      curr.map((n) =>
        n.id === id
          ? { ...n, isRead: true, readAt: new Date().toISOString() }
          : n,
      ),
    );
    try {
      await notificationApi.markRead(id);
    } catch (err) {
      setItems(prev);
      throw err;
    }
  }, [items]);

  const markAllRead = useCallback(async () => {
    if (unreadCount === 0) return;
    const prev = items;
    const now = new Date().toISOString();
    setItems((curr) =>
      curr.map((n) =>
        n.isRead ? n : { ...n, isRead: true, readAt: now },
      ),
    );
    try {
      await notificationApi.markAllRead();
    } catch (err) {
      setItems(prev);
      throw err;
    }
  }, [items, unreadCount]);

  const remove = useCallback(async (id: string) => {
    const prev = items;
    setItems((curr) => curr.filter((n) => n.id !== id));
    try {
      await notificationApi.remove(id);
    } catch (err) {
      setItems(prev);
      throw err;
    }
  }, [items]);

  return {
    items,
    unreadCount,
    loading,
    loaded,
    error,
    refresh,
    markRead,
    markAllRead,
    remove,
  };
}
