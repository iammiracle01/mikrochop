'use client';

import {
  useQuery,
  useMutation,
  useQueryClient,
  keepPreviousData,
} from '@tanstack/react-query';
import { toast } from 'sonner';
import { platformApi } from '../api/platform-api';
import type {
  ListTenantsParams,
  ListUsersParams,
  ListAuditParams,
  GrowthData,
  RevenueData,
  AlertsData,
  HealthData,
} from '../api/platform-api';

// ─── Query keys ───────────────────────────────────────────────────

export const platformKeys = {
  stats:        () => ['platform', 'stats']                              as const,
  growth:       (m?: number) => ['platform', 'growth', m]               as const,
  revenue:      (m?: number) => ['platform', 'revenue', m]              as const,
  alerts:       () => ['platform', 'alerts']                            as const,
  health:       () => ['platform', 'health']                            as const,
  tenants:      (p?: unknown) => ['platform', 'tenants', p]             as const,
  tenant:       (id: string)  => ['platform', 'tenants', id]            as const,
  users:        (p?: unknown) => ['platform', 'users', p]               as const,
  user:         (id: string)  => ['platform', 'users', id]              as const,
  team:         (p?: unknown) => ['platform', 'team', p]                as const,
  audit:        (p?: unknown) => ['platform', 'audit', p]               as const,
  orders:       (p?: unknown) => ['platform', 'orders', p]              as const,
  order:        (id: string)  => ['platform', 'orders', id]             as const,
  transactions: (p?: unknown) => ['platform', 'transactions', p]        as const,
  transaction:  (id: string)  => ['platform', 'transactions', id]       as const,
  inquiries:    (p?: unknown) => ['platform', 'inquiries', p]           as const,
  inquiry:      (id: string)  => ['platform', 'inquiries', id]          as const,
  tickets:      (p?: unknown) => ['platform', 'tickets', p]             as const,
  ticket:       (id: string)  => ['platform', 'tickets', id]            as const,
  products:     (p?: unknown) => ['platform', 'products', p]            as const,
  product:      (id: string)  => ['platform', 'products', id]           as const,
  reviews:      (p?: unknown) => ['platform', 'reviews', p]             as const,
  review:       (id: string)  => ['platform', 'reviews', id]            as const,
  suppliers:    (p?: unknown) => ['platform', 'suppliers', p]           as const,
  supplier:     (id: string)  => ['platform', 'suppliers', id]          as const,
  receipts:     (p?: unknown) => ['platform', 'receipts', p]            as const,
  receipt:      (id: string)  => ['platform', 'receipts', id]           as const,
  categories:   (p?: unknown) => ['platform', 'categories', p]          as const,
  category:     (id: string)  => ['platform', 'categories', id]         as const,
  ingredients:  (p?: unknown) => ['platform', 'ingredients', p]         as const,
  ingredient:   (id: string)  => ['platform', 'ingredients', id]        as const,
};

// ─── Query factory ────────────────────────────────────────────────

function usePlatformQuery<T>(
  key: readonly unknown[],
  fetcher: () => Promise<T>,
  options?: {
    staleTime?: number;
    gcTime?: number;
    enabled?: boolean;
  },
) {
  return useQuery<T>({
    queryKey:           key,
    queryFn:            fetcher,
    enabled:            options?.enabled ?? true,
    staleTime:          options?.staleTime ?? 30_000,
    gcTime:             options?.gcTime ?? 5 * 60_000,
    placeholderData:    keepPreviousData,
    refetchOnWindowFocus: false,
  });
}

// ─── Mutation factory ─────────────────────────────────────────────

function usePlatformMutation<TVariables, TData = unknown>(
  mutationFn: (variables: TVariables) => Promise<TData>,
  invalidate: readonly (readonly unknown[])[],
  successMsg?: string,
) {
  const queryClient = useQueryClient();

  return useMutation<TData, unknown, TVariables>({
    mutationFn,
    onSuccess: () => {
      invalidate.forEach((key) =>
        queryClient.invalidateQueries({ queryKey: key }),
      );
      if (successMsg) toast.success(successMsg);
    },
    onError: (e: any) => {
      const msg =
        e?.response?.data?.message ??
        e?.message ??
        'Something went wrong';
      toast.error(msg);
    },
  });
}

// ═══════════════════════════════════════════════════════════════════
// QUERIES
// ═══════════════════════════════════════════════════════════════════

export const usePlatformStats = () =>
  usePlatformQuery(
    platformKeys.stats(),
    () => platformApi.getStats(),
    { staleTime: 60_000 },
  );

export const usePlatformGrowth = (months = 7) =>
  usePlatformQuery<GrowthData>(
    platformKeys.growth(months),
    () => platformApi.getGrowth(months),
    { staleTime: 5 * 60_000 },
  );

export const usePlatformRevenue = (months = 7) =>
  usePlatformQuery<RevenueData>(
    platformKeys.revenue(months),
    () => platformApi.getRevenue(months),
    { staleTime: 5 * 60_000 },
  );

export const usePlatformAlerts = () =>
  usePlatformQuery<AlertsData>(
    platformKeys.alerts(),
    () => platformApi.getAlerts(),
    { staleTime: 60_000 },
  );

export const usePlatformHealth = () =>
  usePlatformQuery<HealthData>(
    platformKeys.health(),
    () => platformApi.getHealth(),
    { staleTime: 30_000 },
  );

export const useTenants = (params?: ListTenantsParams) =>
  usePlatformQuery(
    platformKeys.tenants(params),
    () => platformApi.listTenants(params),
    { staleTime: 30_000 },
  );

export const useTenant = (tenantId: string) =>
  usePlatformQuery(
    platformKeys.tenant(tenantId),
    () => platformApi.getTenant(tenantId),
    { enabled: !!tenantId, staleTime: 60_000 },
  );

export const usePlatformUsers = (params?: ListUsersParams) =>
  usePlatformQuery(
    platformKeys.users(params),
    () => platformApi.listUsers(params),
    { staleTime: 30_000 },
  );

export const usePlatformUser = (userId: string) =>
  usePlatformQuery(
    platformKeys.user(userId),
    () => platformApi.getUser(userId),
    { enabled: !!userId, staleTime: 60_000 },
  );

export const usePlatformTeam = (params?: { page?: number; limit?: number }) =>
  usePlatformQuery(
    platformKeys.team(params),
    () => platformApi.listTeam(params),
    { staleTime: 5 * 60_000 },
  );

export const useTeamMember = (memberId: string) =>
  usePlatformQuery(
    ['platform', 'team', memberId] as const,
    () => platformApi.getTeamMember(memberId),
    { enabled: !!memberId, staleTime: 60_000 },
  );

export const useAuditLogs = (params?: ListAuditParams) =>
  usePlatformQuery(
    platformKeys.audit(params),
    () => platformApi.listAuditLogs(params),
    { staleTime: 30_000 },
  );

export const useOrders = (params?: { page?: number; limit?: number; search?: string; status?: string; tenantId?: string; type?: string }) =>
  usePlatformQuery(
    platformKeys.orders(params),
    () => platformApi.listOrders(params),
    { staleTime: 30_000 },
  );

export const useOrder = (orderId: string) =>
  usePlatformQuery(
    platformKeys.order(orderId),
    () => platformApi.getOrder(orderId),
    { enabled: !!orderId, staleTime: 60_000 },
  );

export const useTransactions = (params?: { page?: number; limit?: number; search?: string; status?: string; tenantId?: string; method?: string }) =>
  usePlatformQuery(
    platformKeys.transactions(params),
    () => platformApi.listTransactions(params),
    { staleTime: 30_000 },
  );

export const useTransaction = (paymentId: string) =>
  usePlatformQuery(
    platformKeys.transaction(paymentId),
    () => platformApi.getTransaction(paymentId),
    { enabled: !!paymentId, staleTime: 60_000 },
  );

export const useInquiries = (params?: { page?: number; limit?: number; status?: string; type?: string; search?: string }) =>
  usePlatformQuery(
    platformKeys.inquiries(params),
    () => platformApi.listInquiries(params),
    { staleTime: 30_000 },
  );

export const useInquiry = (inquiryId: string) =>
  usePlatformQuery(
    platformKeys.inquiry(inquiryId),
    () => platformApi.getInquiry(inquiryId),
    { enabled: !!inquiryId },
  );

export const useTickets = (params?: { page?: number; limit?: number; status?: string; priority?: string }) =>
  usePlatformQuery(
    platformKeys.tickets(params),
    () => platformApi.listTickets(params),
    { staleTime: 30_000 },
  );

export const useTicket = (ticketId: string) =>
  usePlatformQuery(
    platformKeys.ticket(ticketId),
    () => platformApi.getTicket(ticketId),
    { enabled: !!ticketId },
  );

// ═══════════════════════════════════════════════════════════════════
// MUTATIONS — Tenants
// ═══════════════════════════════════════════════════════════════════

export const useCreateTenant = () =>
  usePlatformMutation(
    (data: Record<string, unknown>) => platformApi.createTenant(data),
    [platformKeys.tenants(), platformKeys.stats()],
    'Tenant created',
  );

export const useSuspendTenant = () =>
  usePlatformMutation(
    ({ tenantId, reason }: { tenantId: string; reason?: string }) =>
      platformApi.suspendTenant(tenantId, reason),
    [platformKeys.tenants(), platformKeys.stats()],
    'Tenant suspended',
  );

export const useReactivateTenant = () =>
  usePlatformMutation(
    ({ tenantId }: { tenantId: string }) =>
      platformApi.reactivateTenant(tenantId),
    [platformKeys.tenants(), platformKeys.stats()],
    'Tenant reactivated',
  );

export const useDeleteTenant = () =>
  usePlatformMutation(
    ({ tenantId }: { tenantId: string }) =>
      platformApi.deleteTenant(tenantId),
    [platformKeys.tenants(), platformKeys.stats()],
    'Tenant deleted',
  );

// ═══════════════════════════════════════════════════════════════════
// MUTATIONS — Users
// ═══════════════════════════════════════════════════════════════════

export const useCreateUser = () =>
  usePlatformMutation(
    (data: Record<string, unknown>) => platformApi.createUser(data),
    [platformKeys.users(), platformKeys.stats()],
    'User created',
  );

export const useSuspendUser = () =>
  usePlatformMutation(
    ({ userId, reason }: { userId: string; reason?: string }) =>
      platformApi.suspendUser(userId, reason),
    [platformKeys.users(), platformKeys.stats()],
    'User suspended',
  );

export const useBanUser = () =>
  usePlatformMutation(
    ({ userId, reason }: { userId: string; reason?: string }) =>
      platformApi.banUser(userId, reason),
    [platformKeys.users(), platformKeys.stats()],
    'User banned',
  );

export const useReactivateUser = () =>
  usePlatformMutation(
    ({ userId }: { userId: string }) =>
      platformApi.reactivateUser(userId),
    [platformKeys.users(), platformKeys.stats()],
    'User reactivated',
  );

// ═══════════════════════════════════════════════════════════════════
// MUTATIONS — Inquiries
// ═══════════════════════════════════════════════════════════════════

export const useRespondToInquiry = () =>
  usePlatformMutation(
    ({ inquiryId, response }: { inquiryId: string; response: string }) =>
      platformApi.respondToInquiry(inquiryId, response),
    [platformKeys.inquiries()],
    'Response sent',
  );

// ═══════════════════════════════════════════════════════════════════
// MUTATIONS — Tickets
// ═══════════════════════════════════════════════════════════════════

export const useProducts = (params?: { page?: number; limit?: number; search?: string; status?: string; tenantId?: string; categoryId?: string }) =>
  usePlatformQuery(
    platformKeys.products(params),
    () => platformApi.listProducts(params),
    { staleTime: 30_000 },
  );

export const useProduct = (productId: string) =>
  usePlatformQuery(
    platformKeys.product(productId),
    () => platformApi.getProduct(productId),
    { enabled: !!productId, staleTime: 60_000 },
  );

export const useReviews = (params?: { page?: number; limit?: number; search?: string; tenantId?: string; status?: string; rating?: number }) =>
  usePlatformQuery(
    platformKeys.reviews(params),
    () => platformApi.listReviews(params),
    { staleTime: 30_000 },
  );

export const useReview = (reviewId: string) =>
  usePlatformQuery(
    platformKeys.review(reviewId),
    () => platformApi.getReview(reviewId),
    { enabled: !!reviewId, staleTime: 60_000 },
  );

export const useUpdateReview = () =>
  usePlatformMutation(
    ({ reviewId, ...data }: { reviewId: string; isVisible?: boolean; reply?: string }) =>
      platformApi.updateReview(reviewId, data),
    [platformKeys.reviews()],
    'Review updated',
  );

export const useSuppliers = (params?: { page?: number; limit?: number; search?: string; tenantId?: string; status?: string }) =>
  usePlatformQuery(
    platformKeys.suppliers(params),
    () => platformApi.listSuppliers(params),
    { staleTime: 60_000 },
  );

export const useSupplier = (supplierId: string) =>
  usePlatformQuery(
    platformKeys.supplier(supplierId),
    () => platformApi.getSupplier(supplierId),
    { enabled: !!supplierId, staleTime: 60_000 },
  );

export const useAssignTicket = () =>
  usePlatformMutation(
    ({ ticketId, assignedTo }: { ticketId: string; assignedTo: string }) =>
      platformApi.assignTicket(ticketId, assignedTo),
    [platformKeys.tickets()],
    'Ticket assigned',
  );

export const useUpdateTicketStatus = () =>
  usePlatformMutation(
    ({ ticketId, status }: { ticketId: string; status: string }) =>
      platformApi.updateTicketStatus(ticketId, status),
    [platformKeys.tickets()],
    'Ticket updated',
  );

export const useTicketMessages = (ticketId: string) =>
  usePlatformQuery(
    [...platformKeys.ticket(ticketId), 'messages'],
    () => platformApi.getTicketMessages(ticketId),
    { enabled: !!ticketId, staleTime: 15_000 },
  );

export const useAddTicketMessage = () =>
  usePlatformMutation(
    ({ ticketId, body, isInternal }: { ticketId: string; body: string; isInternal?: boolean }) =>
      platformApi.addTicketMessage(ticketId, body, isInternal),
    [],
    'Message sent',
  );

// ── Announcements ─────────────────────────────────────────────────────────────

export const useAnnouncements = (params?: { status?: string; target?: string }) =>
  usePlatformQuery(
    ['announcements', params],
    () => platformApi.listAnnouncements(params),
    { staleTime: 30_000 },
  );

export const useCreateAnnouncement = () =>
  usePlatformMutation(
    (data: { title: string; body: string; status?: string; target?: string; publishAt?: string; expiresAt?: string }) =>
      platformApi.createAnnouncement(data),
    [['announcements']],
    'Announcement created',
  );

export const useUpdateAnnouncement = () =>
  usePlatformMutation(
    ({ announcementId, ...data }: { announcementId: string; title?: string; body?: string; status?: string; target?: string; publishAt?: string; expiresAt?: string }) =>
      platformApi.updateAnnouncement(announcementId, data),
    [['announcements']],
    'Announcement updated',
  );

export const useDeleteAnnouncement = () =>
  usePlatformMutation(
    (announcementId: string) => platformApi.deleteAnnouncement(announcementId),
    [['announcements']],
    'Announcement deleted',
  );

// ─── Receipts ─────────────────────────────────────────────────────

export const useReceipts = (params?: { page?: number; limit?: number; search?: string; tenantId?: string; status?: string }) =>
  usePlatformQuery(
    platformKeys.receipts(params),
    () => platformApi.listReceipts(params),
    { staleTime: 30_000 },
  );

export const useReceipt = (id: string | undefined | null) =>
  usePlatformQuery(
    platformKeys.receipt(id ?? ''),
    () => platformApi.getReceipt(id!),
    { enabled: Boolean(id), staleTime: 60_000 },
  );

export const useCategories = (params?: { page?: number; limit?: number; search?: string; tenantId?: string }) =>
  usePlatformQuery(
    platformKeys.categories(params),
    () => platformApi.listCategories(params),
    { staleTime: 60_000 },
  );

export const useCategory = (id: string | undefined | null) =>
  usePlatformQuery(
    platformKeys.category(id ?? ''),
    () => platformApi.getCategory(id!),
    { enabled: Boolean(id), staleTime: 60_000 },
  );

export const useIngredients = (params?: { page?: number; limit?: number; search?: string; tenantId?: string; supplierId?: string }) =>
  usePlatformQuery(
    platformKeys.ingredients(params),
    () => platformApi.listIngredients(params),
    { staleTime: 60_000 },
  );

export const useIngredient = (id: string | undefined | null) =>
  usePlatformQuery(
    platformKeys.ingredient(id ?? ''),
    () => platformApi.getIngredient(id!),
    { enabled: Boolean(id), staleTime: 60_000 },
  );
