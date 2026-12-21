'use client';

import { useEffect, useRef } from 'react';
import { io, type Socket } from 'socket.io-client';
import { useAuthStore } from '@/lib/stores/auth-store';
import { useTenantId } from '@/lib/hooks/use-dashboard';

export type OrderEvent = { type: 'created' | 'status' | 'cancelled'; orderId: string; status?: string };

// Socket server lives at the gateway root (strip the trailing /api).
const SOCKET_URL = (process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api').replace(/\/api\/?$/, '');

/**
 * Subscribes to realtime order events for the active tenant. Calls `onEvent`
 * whenever an order is created / changes status / is cancelled — used by the
 * Kitchen Display and POS to update instantly instead of polling.
 */
export function useOrderRealtime(onEvent: (e: OrderEvent) => void) {
  const token = useAuthStore((s) => s.accessToken);
  const tenantId = useTenantId();
  const cb = useRef(onEvent);
  cb.current = onEvent;

  useEffect(() => {
    if (!token || !tenantId) return;

    const socket: Socket = io(SOCKET_URL, {
      auth: { token },
      withCredentials: true,
      transports: ['websocket'],
      reconnectionDelay: 1000,
    });

    socket.on('connect', () => socket.emit('join', { tenantId }));
    socket.on('order', (e: OrderEvent) => cb.current(e));

    return () => {
      socket.removeAllListeners();
      socket.disconnect();
    };
  }, [token, tenantId]);
}
