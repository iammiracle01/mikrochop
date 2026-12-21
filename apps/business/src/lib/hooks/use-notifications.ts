'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api/client';

export interface AppNotification {
  id: string;
  type: string;
  title: string;
  message: string;
  data?: { orderId?: string; reviewId?: string } | null;
  isRead: boolean;
  createdAt: string;
}

const unwrap = (d: any): AppNotification[] => (Array.isArray(d) ? d : (d?.data ?? []));

export function useNotifications() {
  return useQuery({
    queryKey: ['notifications'],
    queryFn: async () => unwrap((await api.get('/notifications')).data),
    refetchInterval: 30_000,
    staleTime: 15_000,
  });
}

export function useMarkNotificationRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.patch(`/notifications/${id}/read`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['notifications'] }),
  });
}

export function useMarkAllNotificationsRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => api.patch('/notifications/read-all'),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['notifications'] }),
  });
}
