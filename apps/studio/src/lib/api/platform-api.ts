import { api } from './client';

// ── Stats ─────────────────────────────────────────────────────────

export interface PlatformStats {
  totalTenants:    number;
  activeTenants:   number;
  suspendedTenants: number;
  totalUsers:      number;
  totalInquiries:  number;
  openTickets:     number;
}

export interface GrowthData {
  labels:       string[];
  tenants:      number[];
  users:        number[];
  totalTenants: number;
  totalUsers:   number;
}

export interface RevenueData {
  labels:  string[];
  revenue: number[];
  orders:  number[];
}

export interface PlatformAlert {
  id:          string;
  severity:    'critical' | 'warning' | 'info';
  title:       string;
  description: string;
  action:      string;
}

export interface AlertsData {
  alerts: PlatformAlert[];
}

export interface ServiceHealth {
  status:  'operational' | 'degraded' | 'down';
  latency: string | null;
}

export interface HealthData {
  db:        ServiceHealth;
  gateway:   ServiceHealth;
  redis?:    ServiceHealth;
  auth?:     ServiceHealth;
  tenant?:   ServiceHealth;
  checkedAt: string;
}

// ── Shared pagination meta ─────────────────────────────────────────

export interface PageMeta {
  total:      number;
  page:       number;
  limit:      number;
  totalPages: number;
  hasNext:    boolean;
  hasPrev:    boolean;
}

// ── Query params ──────────────────────────────────────────────────

export interface ListTenantsParams {
  page?:         number;
  limit?:        number;
  search?:       string;
  status?:       string;
  businessType?: string;
  city?:         string;
}

export interface ListUsersParams {
  page?:   number;
  limit?:  number;
  search?: string;
  role?:   string;
  status?: string;
}

export interface ListAuditParams {
  page?:     number;
  limit?:    number;
  tenantId?: string;
  userId?:   string;
  entity?:   string;
  action?:   string;
  from?:     string;
  to?:       string;
}

// ─────────────────────────────────────────────────────────────────

export const platformApi = {

  // ── Stats ───────────────────────────────────────────────────────

  getStats: () =>
    api.get<PlatformStats>('/platform/stats').then((r) => r.data),

  getGrowth: (months = 7) =>
    api.get<GrowthData>('/platform/stats/growth', { params: { months } }).then((r) => r.data),

  getRevenue: (months = 7) =>
    api.get<RevenueData>('/platform/stats/revenue', { params: { months } }).then((r) => r.data),

  getAlerts: () =>
    api.get<AlertsData>('/platform/stats/alerts').then((r) => r.data),

  getHealth: () =>
    api.get<HealthData>('/platform/stats/health').then((r) => r.data),

  // ── Tenants ─────────────────────────────────────────────────────

  createTenant: (data: Record<string, unknown>) =>
    api.post<{ message: string; tenant: any }>('/platform/tenants', data).then((r) => r.data),

  listTenants: (params?: ListTenantsParams) =>
    api.get<{ data: any[]; meta: PageMeta }>('/platform/tenants', { params }).then((r) => r.data),

  getTenant: (tenantId: string) =>
    api.get<any>(`/platform/tenants/${tenantId}`).then((r) => r.data),

  updateTenant: (tenantId: string, data: Record<string, unknown>) =>
    api.patch<{ message: string; tenant: any }>(`/platform/tenants/${tenantId}`, data).then((r) => r.data),

  suspendTenant: (tenantId: string, reason?: string) =>
    api
      .post<{ message: string }>(`/platform/tenants/${tenantId}/suspend`, { reason })
      .then((r) => r.data),

  reactivateTenant: (tenantId: string) =>
    api.post<{ message: string }>(`/platform/tenants/${tenantId}/reactivate`).then((r) => r.data),

  deleteTenant: (tenantId: string) =>
    api.delete<{ message: string }>(`/platform/tenants/${tenantId}`).then((r) => r.data),

  // ── Users ────────────────────────────────────────────────────────

  createUser: (data: Record<string, unknown>) =>
    api.post<{ message: string; user: any }>('/platform/users', data).then((r) => r.data),

  listUsers: (params?: ListUsersParams) =>
    api.get<{ data: any[]; meta: PageMeta }>('/platform/users', { params }).then((r) => r.data),

  getUser: (userId: string) =>
    api.get<any>(`/platform/users/${userId}`).then((r) => r.data),

  suspendUser: (userId: string, reason?: string) =>
    api
      .post<{ message: string }>(`/platform/users/${userId}/suspend`, { reason })
      .then((r) => r.data),

  banUser: (userId: string, reason?: string) =>
    api
      .post<{ message: string }>(`/platform/users/${userId}/ban`, { reason })
      .then((r) => r.data),

  reactivateUser: (userId: string) =>
    api.post<{ message: string }>(`/platform/users/${userId}/reactivate`).then((r) => r.data),

  // ── Team ─────────────────────────────────────────────────────────

  listTeam: (params?: { page?: number; limit?: number }) =>
    api.get<{ data: any[]; meta: PageMeta }>('/platform/team', { params }).then((r) => r.data),

  getTeamMember: (memberId: string) =>
    api.get<any>(`/platform/team/${memberId}`).then((r) => r.data),

  // ── Audit Logs ───────────────────────────────────────────────────

  listAuditLogs: (params?: ListAuditParams) =>
    api.get<{ data: any[]; meta: PageMeta }>('/platform/audit', { params }).then((r) => r.data),

  // ── Inquiries ────────────────────────────────────────────────────

  listInquiries: (params?: { page?: number; limit?: number; status?: string; type?: string; search?: string }) =>
    api.get<{ data: any[]; meta: PageMeta }>('/platform/inquiries', { params }).then((r) => r.data),

  getInquiry: (inquiryId: string) =>
    api.get<any>(`/platform/inquiries/${inquiryId}`).then((r) => r.data),

  respondToInquiry: (inquiryId: string, response: string) =>
    api
      .post<{ message: string }>(`/platform/inquiries/${inquiryId}/respond`, { response })
      .then((r) => r.data),

  // ── Orders ───────────────────────────────────────────────────────

  listOrders: (params?: { page?: number; limit?: number; search?: string; status?: string; tenantId?: string; type?: string }) =>
    api.get<{ data: any[]; meta: PageMeta }>('/platform/orders', { params }).then((r) => r.data),

  getOrder: (orderId: string) =>
    api.get<any>(`/platform/orders/${orderId}`).then((r) => r.data),

  // ── Transactions / Payments ───────────────────────────────────────

  listTransactions: (params?: { page?: number; limit?: number; search?: string; status?: string; tenantId?: string; method?: string }) =>
    api.get<{ data: any[]; meta: PageMeta }>('/platform/transactions', { params }).then((r) => r.data),

  getTransaction: (paymentId: string) =>
    api.get<any>(`/platform/transactions/${paymentId}`).then((r) => r.data),

  // ── Support Tickets ───────────────────────────────────────────────

  listTickets: (params?: { page?: number; limit?: number; status?: string; priority?: string }) =>
    api.get<{ data: any[]; meta: PageMeta }>('/platform/tickets', { params }).then((r) => r.data),

  getTicket: (ticketId: string) =>
    api.get<any>(`/platform/tickets/${ticketId}`).then((r) => r.data),

  assignTicket: (ticketId: string, assignedTo: string) =>
    api
      .post<{ message: string }>(`/platform/tickets/${ticketId}/assign`, { assignedTo })
      .then((r) => r.data),

  updateTicketStatus: (ticketId: string, status: string) =>
    api
      .patch<{ message: string }>(`/platform/tickets/${ticketId}/status`, { status })
      .then((r) => r.data),

  // ── Products ─────────────────────────────────────────────────────

  listProducts: (params?: { page?: number; limit?: number; search?: string; status?: string; tenantId?: string; categoryId?: string }) =>
    api.get<{ data: any[]; meta: PageMeta }>('/platform/products', { params }).then((r) => r.data),

  getProduct: (productId: string) =>
    api.get<any>(`/platform/products/${productId}`).then((r) => r.data),

  // ── Reviews ──────────────────────────────────────────────────────

  listReviews: (params?: { page?: number; limit?: number; search?: string; tenantId?: string; status?: string; rating?: number }) =>
    api.get<{ data: any[]; meta: PageMeta }>('/platform/reviews', { params }).then((r) => r.data),

  getReview: (reviewId: string) =>
    api.get<any>(`/platform/reviews/${reviewId}`).then((r) => r.data),

  updateReview: (reviewId: string, data: { isVisible?: boolean; reply?: string }) =>
    api.patch<any>(`/platform/reviews/${reviewId}`, data).then((r) => r.data),

  // ── Ticket Messages ───────────────────────────────────────────────

  getTicketMessages: (ticketId: string) =>
    api.get<any[]>(`/platform/tickets/${ticketId}/messages`).then((r) => r.data),

  addTicketMessage: (ticketId: string, body: string, isInternal?: boolean) =>
    api.post<any>(`/platform/tickets/${ticketId}/messages`, { body, isInternal }).then((r) => r.data),

  // ── Announcements ─────────────────────────────────────────────────

  listAnnouncements: (params?: { status?: string; target?: string }) =>
    api.get<{ data: any[]; meta: any }>('/platform/announcements', { params }).then((r) => r.data),

  getAnnouncement: (announcementId: string) =>
    api.get<any>(`/platform/announcements/${announcementId}`).then((r) => r.data),

  createAnnouncement: (data: { title: string; body: string; status?: string; target?: string; publishAt?: string; expiresAt?: string }) =>
    api.post<any>('/platform/announcements', data).then((r) => r.data),

  updateAnnouncement: (announcementId: string, data: { title?: string; body?: string; status?: string; target?: string; publishAt?: string; expiresAt?: string }) =>
    api.patch<any>(`/platform/announcements/${announcementId}`, data).then((r) => r.data),

  deleteAnnouncement: (announcementId: string) =>
    api.delete<any>(`/platform/announcements/${announcementId}`).then((r) => r.data),

  // ── Suppliers ─────────────────────────────────────────────────────

  listSuppliers: (params?: { page?: number; limit?: number; search?: string; tenantId?: string; status?: string }) =>
    api.get<{ data: any[]; meta: PageMeta }>('/platform/suppliers', { params }).then((r) => r.data),

  getSupplier: (supplierId: string) =>
    api.get<any>(`/platform/suppliers/${supplierId}`).then((r) => r.data),

  // ── Receipts ──────────────────────────────────────────────────────

  listReceipts: (params?: { page?: number; limit?: number; search?: string; tenantId?: string; status?: string }) =>
    api.get<{ data: any[]; meta: PageMeta }>('/platform/receipts', { params }).then((r) => r.data),

  getReceipt: (receiptId: string) =>
    api.get<any>(`/platform/receipts/${receiptId}`).then((r) => r.data),

  // ── Categories ────────────────────────────────────────────────────

  listCategories: (params?: { page?: number; limit?: number; search?: string; tenantId?: string }) =>
    api.get<{ data: any[]; meta: PageMeta }>('/platform/categories', { params }).then((r) => r.data),

  getCategory: (categoryId: string) =>
    api.get<any>(`/platform/categories/${categoryId}`).then((r) => r.data),

  // ── Ingredients ───────────────────────────────────────────────────

  listIngredients: (params?: { page?: number; limit?: number; search?: string; tenantId?: string; supplierId?: string }) =>
    api.get<{ data: any[]; meta: PageMeta }>('/platform/ingredients', { params }).then((r) => r.data),

  getIngredient: (ingredientId: string) =>
    api.get<any>(`/platform/ingredients/${ingredientId}`).then((r) => r.data),
};
