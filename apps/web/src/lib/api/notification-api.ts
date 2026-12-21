/**
 * Notifications — typed wrappers over `/notifications` gateway routes.
 *
 * All routes require auth (gateway enforces). Server returns raw Notification[]
 * for list (no envelope) and { count } for unread-count.
 */

import { api } from "./client";

export interface AppNotification {
  id:        string;
  userId:    string;
  tenantId:  string | null;
  type:      string;
  title:     string;
  message:   string;
  data:      Record<string, unknown> | null;
  isRead:    boolean;
  readAt:    string | null;
  createdAt: string;
}

export const notificationApi = {
  list: () =>
    api.get<AppNotification[]>("/notifications").then((r) => r.data),

  unreadCount: () =>
    api.get<{ count: number }>("/notifications/unread-count").then((r) => r.data),

  markRead: (notificationId: string) =>
    api
      .patch<{ message: string }>(`/notifications/${notificationId}/read`)
      .then((r) => r.data),

  markAllRead: () =>
    api
      .patch<{ message: string }>("/notifications/read-all")
      .then((r) => r.data),

  remove: (notificationId: string) =>
    api
      .delete<{ message: string }>(`/notifications/${notificationId}`)
      .then((r) => r.data),
};
