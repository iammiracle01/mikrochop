"use client";

import {
  useQuery,
  useMutation,
  useQueryClient,
  keepPreviousData,
  type QueryClient,
} from "@tanstack/react-query";
import { useActiveTenant, useAuthStatus } from "../stores/auth-store";
import { tenantApi } from "../api/tenant-api";
import type { BootstrapResponse } from "../api/tenant-api";
import { toast } from "sonner";
import { getAuthError } from "./use-auth";

// ─── Internal helpers ─────────────────────────────────────────────

export function useTenantId(): string | null {
  const tenant = useActiveTenant();
  const authStatus = useAuthStatus();
  if (authStatus !== "ready") return null;
  return tenant?.tenantId ?? null;
}

// ─── Query keys ───────────────────────────────────────────────────

export const tenantKeys = {
  bootstrap: (tenantId: string) => ["tenant", tenantId, "bootstrap"] as const,

  list: (tenantId: string, key: string, params?: unknown) =>
    ["tenant", tenantId, key, params] as const,

  detail: (tenantId: string, key: string, id: string) =>
    ["tenant", tenantId, key, id] as const,
};

// ─── Prefetch bootstrap ───────────────────────────────────────────

export function prefetchDashboardData(
  queryClient: QueryClient,
  tenantId: string,
) {
  return queryClient.prefetchQuery({
    queryKey: tenantKeys.bootstrap(tenantId),
    queryFn: () => tenantApi.getBootstrap(tenantId),
    staleTime: 10 * 60_000,
  });
}

// ─── Bootstrap query ─────────────────────────────────────────────

export function useBootstrap() {
  const tenantId = useTenantId();

  return useQuery<BootstrapResponse>({
    queryKey: tenantId ? tenantKeys.bootstrap(tenantId) : ["bootstrap", "none"],
    queryFn: () => tenantApi.getBootstrap(tenantId!),
    enabled: !!tenantId,
    staleTime: 10 * 60_000,
    gcTime: 60 * 60_000,
    refetchOnWindowFocus: false,
    placeholderData: keepPreviousData,
  });
}

// ─── Derived selectors ────────────────────────────────────────────

export function useBootstrapDashboard() {
  const { data } = useBootstrap();
  return data?.dashboard;
}

export function useBootstrapProfile() {
  const { data } = useBootstrap();
  return data?.profile;
}

export function useBootstrapSettings() {
  const { data } = useBootstrap();
  return data?.settings;
}

export function useBootstrapCategories() {
  const { data } = useBootstrap();
  return data?.categories;
}

export function useBootstrapTables() {
  const { data } = useBootstrap();
  return data?.tables;
}

// ─── Dashboard stats ─────────────────────────────────────────────

export function useDashboardStats() {
  const { data, isLoading, error } = useBootstrap();
  return { data: data?.dashboard, isLoading, error };
}

// ─── Generic query factory ────────────────────────────────────────

function useTenantQuery<T>(
  key: readonly unknown[],
  fetcher: (id: string) => Promise<T>,
  options?: {
    staleTime?: number;
    gcTime?: number;
    refetchInterval?: number;
    enabled?: boolean;
  },
) {
  const tenantId = useTenantId();

  return useQuery<T>({
    queryKey: ["tenant", tenantId, ...key],
    queryFn: () => fetcher(tenantId!),
    enabled: !!tenantId && (options?.enabled ?? true),
    staleTime: options?.staleTime ?? 5 * 60_000,
    gcTime: options?.gcTime ?? 30 * 60_000,
    refetchInterval: options?.refetchInterval,
    placeholderData: keepPreviousData,
    refetchOnWindowFocus: false,
  });
}

// ─── Generic mutation factory ─────────────────────────────────────

function useTenantMutation<TVariables, TData = unknown>(
  mutationFn: (id: string, variables: TVariables) => Promise<TData>,
  invalidate: readonly (readonly unknown[])[],
  successMsg?: string,
) {
  const tenantId = useTenantId();
  const queryClient = useQueryClient();

  return useMutation<TData, unknown, TVariables>({
    mutationFn: (variables) => mutationFn(tenantId!, variables),

    onSuccess: () => {
      invalidate.forEach((key) =>
        queryClient.invalidateQueries({
          queryKey: ["tenant", tenantId, ...key],
        }),
      );
      if (successMsg) toast.success(successMsg);
    },

    onError: (e) => toast.error(getAuthError(e)),
  });
}

// ═══════════════════════════════════════════════════════════════════
// DATA QUERIES
// ═══════════════════════════════════════════════════════════════════

import type {
  OrdersParams,
  ProductsParams,
  CustomersParams,
  ReviewsParams,
  IngredientsParams,
  StockMovementsParams,
  ShiftsParams,
  ExpensesParams,
  ReservationsParams,
  PaginationParams,
  TicketsParams,
} from "../api/tenant-api";

export const useTenantProfile = () =>
  useTenantQuery(["profile"], (id) => tenantApi.getProfile(id), {
    staleTime: 10 * 60_000,
  });

export const useActivity = (limit = 25) =>
  useTenantQuery(["activity", limit], (id) => tenantApi.listActivity(id, limit), {
    staleTime: 30_000,
  });

export const useAnalytics = (period = 'last30') =>
  useTenantQuery(["analytics", period], (id) => tenantApi.getAnalytics(id, period), {
    staleTime: 60_000,
  });

export const useTenantSettings = () =>
  useTenantQuery(["settings"], (id) => tenantApi.getSettings(id), {
    staleTime: 5 * 60_000,
  });

export const useOrders = (p?: OrdersParams) =>
  useTenantQuery(["orders", p], (id) => tenantApi.listOrders(id, p), {
    staleTime: 30_000,
  });

export const useOrder = (orderId: string) =>
  useTenantQuery(["orders", orderId], (id) => tenantApi.getOrder(id, orderId), {
    staleTime: 30_000,
    enabled: !!orderId,
  });

export const useProducts = (p?: ProductsParams) =>
  useTenantQuery(["products", p], (id) => tenantApi.listProducts(id, p), {
    staleTime: 5 * 60_000,
  });

export const useProduct = (productId: string) =>
  useTenantQuery(
    ["products", productId],
    (id) => tenantApi.getProduct(id, productId),
    { enabled: !!productId },
  );

export const useCategories = () =>
  useTenantQuery(["categories"], (id) => tenantApi.listCategories(id), {
    staleTime: 5 * 60_000,
  });

export const useCategory = (categoryId: string) =>
  useTenantQuery(
    ["categories", categoryId],
    (id) => tenantApi.getCategory(id, categoryId),
    { enabled: !!categoryId },
  );

export const useCustomers = (p?: CustomersParams) =>
  useTenantQuery(["customers", p], (id) => tenantApi.listCustomers(id, p));

export const useCustomer = (customerId: string) =>
  useTenantQuery(
    ["customers", customerId],
    (id) => tenantApi.getCustomer(id, customerId),
    { enabled: !!customerId },
  );

export const useTables = () =>
  useTenantQuery(["tables"], (id) => tenantApi.listTables(id), {
    staleTime: 5 * 60_000,
  });

export const useTable = (tableId: string) =>
  useTenantQuery(
    ["tables", tableId],
    (id) => tenantApi.getTable(id, tableId),
    { enabled: !!tableId },
  );

export const useReservations = (p?: ReservationsParams) =>
  useTenantQuery(
    ["reservations", p],
    (id) => tenantApi.listReservations(id, p),
    { staleTime: 30_000 },
  );

export const useReservation = (reservationId: string) =>
  useTenantQuery(
    ["reservations", reservationId],
    (id) => tenantApi.getReservation(id, reservationId),
    { enabled: !!reservationId },
  );

export const useIngredients = (p?: IngredientsParams) =>
  useTenantQuery(["ingredients", p], (id) => tenantApi.listIngredients(id, p));

export const useLowStock = () =>
  useTenantQuery(["ingredients", "low-stock"], (id) =>
    tenantApi.getLowStock(id),
  );

export const useIngredient = (ingredientId: string) =>
  useTenantQuery(
    ["ingredients", ingredientId],
    (id) => tenantApi.getIngredient(id, ingredientId),
    { enabled: !!ingredientId },
  );

export const useIngredientRecipe = (ingredientId: string) =>
  useTenantQuery(
    ["ingredients", ingredientId, "recipe"],
    (id) => tenantApi.getIngredientRecipe(id, ingredientId),
    { enabled: !!ingredientId },
  );

export const useStockMovements = (p?: StockMovementsParams) =>
  useTenantQuery(
    ["stock-movements", p],
    (id) => tenantApi.listStockMovements(id, p),
    { staleTime: 30_000 },
  );

export const useSuppliers = () =>
  useTenantQuery(["suppliers"], (id) => tenantApi.listSuppliers(id), {
    staleTime: 5 * 60_000,
  });

export const useSupplier = (supplierId: string) =>
  useTenantQuery(
    ["suppliers", supplierId],
    (id) => tenantApi.getSupplier(id, supplierId),
    { enabled: !!supplierId },
  );

export const useMembers = (p?: PaginationParams) =>
  useTenantQuery(["members", p], (id) => tenantApi.listMembers(id, p), {
    staleTime: 5 * 60_000,
  });

export const useMember = (memberId: string) =>
  useTenantQuery(
    ["members", memberId],
    (id) => tenantApi.getMember(id, memberId),
    { enabled: !!memberId },
  );

export const useMemberInvites = () =>
  useTenantQuery(
    ["members", "invites"],
    (id) => tenantApi.listMemberInvites(id),
    { staleTime: 60_000 },
  );

export const useShifts = (p?: ShiftsParams) =>
  useTenantQuery(["shifts", p], (id) => tenantApi.listShifts(id, p), {
    staleTime: 30_000,
  });

export const useShift = (shiftId: string) =>
  useTenantQuery(
    ["shifts", shiftId],
    (id) => tenantApi.getShift(id, shiftId),
    { enabled: !!shiftId },
  );

export const useReviews = (p?: ReviewsParams) =>
  useTenantQuery(["reviews", p], (id) => tenantApi.listReviews(id, p));

export const useReview = (reviewId: string) =>
  useTenantQuery(
    ["reviews", reviewId],
    (id) => tenantApi.getReview(id, reviewId),
    { enabled: !!reviewId },
  );

export const useExpenses = (p?: ExpensesParams) =>
  useTenantQuery(["expenses", p], (id) => tenantApi.listExpenses(id, p));

export const useExpense = (expenseId: string) =>
  useTenantQuery(
    ["expenses", expenseId],
    (id) => tenantApi.getExpense(id, expenseId),
    { enabled: !!expenseId },
  );

export const useReceipts = (p?: PaginationParams) =>
  useTenantQuery(["receipts", p], (id) => tenantApi.listReceipts(id, p));

export const useReceipt = (receiptId: string) =>
  useTenantQuery(["receipts", receiptId], (id) => tenantApi.getReceipt(id, receiptId), {
    enabled: !!receiptId,
  });

export const usePayments = (p?: PaginationParams) =>
  useTenantQuery(["payments", p], (id) => tenantApi.listPayments(id, p), {
    staleTime: 30_000,
  });

export const usePayment = (paymentId: string) =>
  useTenantQuery(
    ["payments", paymentId],
    (id) => tenantApi.getPayment(id, paymentId),
    { enabled: !!paymentId },
  );

export const useBanks = (provider?: string) =>
  useTenantQuery(
    ["banks", provider],
    (id) => tenantApi.listBanks(id, provider),
    { staleTime: 1000 * 60 * 60 },
  );

export const useTickets = (p?: TicketsParams) =>
  useTenantQuery(["tickets", p], (id) => tenantApi.listTickets(id, p), {
    staleTime: 30_000,
  });

export const useTicket = (ticketId: string) =>
  useTenantQuery(
    ["tickets", ticketId],
    (id) => tenantApi.getTicket(id, ticketId),
    { enabled: !!ticketId },
  );

export const useTicketMessages = (ticketId: string) =>
  useTenantQuery(
    ["tickets", ticketId, "messages"],
    (id) => tenantApi.getTicketMessages(id, ticketId),
    { enabled: !!ticketId, staleTime: 15_000 },
  );

export const useTenantMessages = (params?: { unreadOnly?: boolean }) =>
  useTenantQuery(["tenant-messages", params], (id) => tenantApi.listMessages(id, params), {
    staleTime: 15_000,
  });

// ═══════════════════════════════════════════════════════════════════
// MUTATIONS
// ═══════════════════════════════════════════════════════════════════

import type {
  CreateCategoryInput,
  CreateProductInput,
  InviteMemberInput,
  CreateMemberInput,
  UpdateMemberInput,
  CreateShiftInput,
  UpdateShiftInput,
  CreateCustomerInput,
  UpdateCustomerInput,
  CreateSupplierInput,
  UpdateSupplierInput,
  CreateIngredientInput,
  UpdateIngredientInput,
  CreateStockMovementInput,
  CreateTableInput,
  UpdateTableInput,
  CreateReservationInput,
  UpdateReservationInput,
  CreateOrderInput,
  CreatePaymentInput,
  RefundPaymentInput,
  CreateTenantExpenseInput,
  UpdateTenantExpenseInput,
  CreateTicketInput,
  AddTicketMessageInput,
  UpdateTenantProfileInput,
  UpdateTenantBrandingInput,
  UpdateTenantSettingsInput,
  UpdateProductInput,
} from "@mikrochop/shared";

export function useCreateOrder() {
  const tenantId = useTenantId();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateOrderInput) => tenantApi.createOrder(tenantId!, data),

    onSuccess: (result: any) => {
      const order = result?.order ?? result;

      // Immediately inject the new order at the top of every cached orders page
      // so it's visible on the KDS / orders list without waiting for a socket event.
      queryClient.setQueriesData(
        { queryKey: ["tenant", tenantId, "orders"] },
        (old: any) => {
          if (!old) return old;
          const existing = Array.isArray(old?.data) ? old.data : [];
          // Don't double-insert if the order is already there.
          if (existing.some((o: any) => o.id === order?.id)) return old;
          return {
            ...old,
            data: [order, ...existing],
            meta: old.meta ? { ...old.meta, total: (old.meta.total ?? 0) + 1 } : old.meta,
          };
        },
      );

      // Then do a full invalidation so stale data gets replaced on next focus.
      queryClient.invalidateQueries({ queryKey: ["tenant", tenantId, "orders"] });
      queryClient.invalidateQueries({ queryKey: ["tenant", tenantId, "bootstrap"] });

      toast.success("Order created");
    },

    onError: (e) => toast.error(getAuthError(e)),
  });
}

export const useUpdateOrderStatus = () =>
  useTenantMutation(
    (id, { orderId, status }: { orderId: string; status: string }) =>
      tenantApi.updateOrderStatus(id, orderId, status),
    [["orders"], ["bootstrap"]],
    "Order updated",
  );

export const useCancelOrder = () =>
  useTenantMutation(
    (id, { orderId, reason }: { orderId: string; reason?: string }) =>
      tenantApi.cancelOrder(id, orderId, reason),
    [["orders"], ["bootstrap"]],
    "Order cancelled",
  );

// ─── Product mutations ────────────────────────────────────────────
// useCreateProduct and useUpdateProduct need custom invalidation
// because they must also clear the media cache for the product's images.

export function useCreateProduct() {
  const tenantId = useTenantId();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateProductInput) =>
      tenantApi.createProduct(tenantId!, data),

    onSuccess: (result: any) => {
      // Invalidate product list and bootstrap
      queryClient.invalidateQueries({
        queryKey: ["tenant", tenantId, "products"],
      });
      queryClient.invalidateQueries({
        queryKey: ["tenant", tenantId, "bootstrap"],
      });

      const productId = result?.product?.id ?? result?.id;
      if (productId) {
        queryClient.invalidateQueries({
          queryKey: ["media", "PRODUCT", productId],
        });
      }

      toast.success("Product created");
    },

    onError: (e) => toast.error(getAuthError(e)),
  });
}

export function useUpdateProduct() {
  const tenantId = useTenantId();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      productId,
      data,
    }: {
      productId: string;
      data: UpdateProductInput;
    }) => tenantApi.updateProduct(tenantId!, productId, data),

    onSuccess: (_result, variables) => {
      // Invalidate product list and specific product detail
      queryClient.invalidateQueries({
        queryKey: ["tenant", tenantId, "products"],
      });

      // Invalidate media cache so reordered/removed images refresh
      queryClient.invalidateQueries({
        queryKey: ["media", "PRODUCT", variables.productId],
      });

      toast.success("Product updated");
    },

    onError: (e) => toast.error(getAuthError(e)),
  });
}

export const useDeleteProduct = () =>
  useTenantMutation(
    (id, { productId }: { productId: string }) =>
      tenantApi.deleteProduct(id, productId),
    [["products"], ["bootstrap"]],
    "Product moved to trash",
  );

  export const useRestoreProduct = () =>
  useTenantMutation(
    (id, { productId }: { productId: string }) =>
      tenantApi.restoreProduct(id, productId),
    [["products"], ["bootstrap"]],
    "Product restored",
  );

  export const useUpdateProductStatus = () =>
  useTenantMutation(
    (
      id,
      { productId, status }: { productId: string; status: string }
    ) => tenantApi.updateProductStatus(id, productId, status),
    [["products"], ["bootstrap"]],
    "Status updated",
  );

export const useToggleAvailability = () =>
  useTenantMutation(
    (
      id,
      { productId, isAvailable }: { productId: string; isAvailable: boolean },
    ) => tenantApi.toggleAvailability(id, productId, isAvailable),
    [["products"]],
  );

export const useToggleFeatured = () =>
  useTenantMutation(
    (
      id,
      { productId, isFeatured }: { productId: string; isFeatured: boolean },
    ) => tenantApi.toggleFeatured(id, productId, isFeatured),
    [["products"]],
  );

export const useReorderProducts = () =>
  useTenantMutation(
    (id, items: { id: string; sortOrder: number }[]) =>
      tenantApi.reorderProducts(id, items),
    [["products"]],
  );

export const useCreateCategory = () =>
  useTenantMutation(
    (id, data: CreateCategoryInput) => tenantApi.createCategory(id, data),
    [["categories"], ["bootstrap"]],
    "Category created",
  );

export const useUpdateCategory = () =>
  useTenantMutation(
    (
      id,
      {
        categoryId,
        data,
      }: { categoryId: string; data: Partial<CreateCategoryInput> },
    ) => tenantApi.updateCategory(id, categoryId, data),
    [["categories"]],
    "Category updated",
  );

export const useDeleteCategory = () =>
  useTenantMutation(
    (id, categoryId: string) => tenantApi.deleteCategory(id, categoryId),
    [["categories"], ["bootstrap"]],
    "Category deleted",
  );

export const useReorderCategories = () =>
  useTenantMutation(
    (id, items: { id: string; sortOrder: number }[]) =>
      tenantApi.reorderCategories(id, items),
    [["categories"]],
  );

export const useCreateCustomer = () =>
  useTenantMutation(
    (id, data: CreateCustomerInput) => tenantApi.createCustomer(id, data),
    [["customers"], ["bootstrap"]],
    "Customer created",
  );

export const useUpdateCustomer = () =>
  useTenantMutation(
    (
      id,
      { customerId, data }: { customerId: string; data: UpdateCustomerInput },
    ) => tenantApi.updateCustomer(id, customerId, data),
    [["customers"]],
    "Customer updated",
  );

export const useDeleteCustomer = () =>
  useTenantMutation(
    (id, { customerId }: { customerId: string }) =>
      tenantApi.deleteCustomer(id, customerId),
    [["customers"]],
    "Customer deleted",
  );

export const useCreateTable = () =>
  useTenantMutation(
    (id, data: CreateTableInput) => tenantApi.createTable(id, data),
    [["tables"], ["bootstrap"]],
    "Table created",
  );

export const useUpdateTable = () =>
  useTenantMutation(
    (
      id,
      { tableId, data }: { tableId: string; data: UpdateTableInput },
    ) => tenantApi.updateTable(id, tableId, data),
    [["tables"]],
    "Table updated",
  );

export const useUpdateTableStatus = () =>
  useTenantMutation(
    (id, { tableId, status }: { tableId: string; status: string }) =>
      tenantApi.updateTableStatus(id, tableId, status),
    [["tables"]],
  );

export const useDeleteTable = () =>
  useTenantMutation(
    (id, { tableId }: { tableId: string }) =>
      tenantApi.deleteTable(id, tableId),
    [["tables"]],
    "Table deleted",
  );

export const useCreateReservation = () =>
  useTenantMutation(
    (id, data: CreateReservationInput) => tenantApi.createReservation(id, data),
    [["reservations"], ["tables"]],
    "Reservation created",
  );

export const useUpdateReservation = () =>
  useTenantMutation(
    (
      id,
      { reservationId, data }: { reservationId: string; data: UpdateReservationInput },
    ) => tenantApi.updateReservation(id, reservationId, data),
    [["reservations"]],
    "Reservation updated",
  );

export const useCancelReservation = () =>
  useTenantMutation(
    (
      id,
      { reservationId, reason }: { reservationId: string; reason?: string },
    ) => tenantApi.cancelReservation(id, reservationId, reason),
    [["reservations"]],
    "Reservation cancelled",
  );

export const useCreateSupplier = () =>
  useTenantMutation(
    (id, data: CreateSupplierInput) => tenantApi.createSupplier(id, data),
    [["suppliers"]],
    "Supplier created",
  );

export const useUpdateSupplier = () =>
  useTenantMutation(
    (
      id,
      { supplierId, data }: { supplierId: string; data: UpdateSupplierInput },
    ) => tenantApi.updateSupplier(id, supplierId, data),
    [["suppliers"]],
    "Supplier updated",
  );

export const useDeleteSupplier = () =>
  useTenantMutation(
    (id, { supplierId }: { supplierId: string }) =>
      tenantApi.deleteSupplier(id, supplierId),
    [["suppliers"]],
    "Supplier deleted",
  );

export const useCreateIngredient = () =>
  useTenantMutation(
    (id, data: CreateIngredientInput) => tenantApi.createIngredient(id, data),
    [["ingredients"]],
    "Ingredient created",
  );

export const useUpdateIngredient = () =>
  useTenantMutation(
    (
      id,
      {
        ingredientId,
        data,
      }: { ingredientId: string; data: UpdateIngredientInput },
    ) => tenantApi.updateIngredient(id, ingredientId, data),
    [["ingredients"]],
    "Ingredient updated",
  );

export const useDeleteIngredient = () =>
  useTenantMutation(
    (id, { ingredientId }: { ingredientId: string }) =>
      tenantApi.deleteIngredient(id, ingredientId),
    [["ingredients"]],
    "Ingredient deleted",
  );

export const useCreateStockMovement = () =>
  useTenantMutation(
    (id, data: CreateStockMovementInput) =>
      tenantApi.createStockMovement(id, data),
    [["ingredients"], ["stock-movements"]],
    "Stock movement recorded",
  );

export const useInviteMember = () =>
  useTenantMutation(
    (id, data: InviteMemberInput) => tenantApi.inviteMember(id, data),
    [["members"]],
    "Invitation sent",
  );

export const useCreateMember = () =>
  useTenantMutation(
    (id, data: CreateMemberInput) => tenantApi.createMember(id, data),
    [["members"]],
    "Teammate added",
  );

export const useUpdateMember = () =>
  useTenantMutation(
    (id, { memberId, data }: { memberId: string; data: UpdateMemberInput }) =>
      tenantApi.updateMember(id, memberId, data),
    [["members"]],
    "Member updated",
  );

export const useRemoveMember = () =>
  useTenantMutation(
    (id, { memberId }: { memberId: string }) =>
      tenantApi.removeMember(id, memberId),
    [["members"]],
    "Member removed",
  );

export const useRevokeMemberInvite = () =>
  useTenantMutation(
    (id, { inviteId }: { inviteId: string }) =>
      tenantApi.revokeMemberInvite(id, inviteId),
    [["members", "invites"]],
    "Invitation revoked",
  );

export const useCreateShift = () =>
  useTenantMutation(
    (id, data: CreateShiftInput) => tenantApi.createShift(id, data),
    [["shifts"]],
    "Shift created",
  );

export const useUpdateShift = () =>
  useTenantMutation(
    (id, { shiftId, data }: { shiftId: string; data: UpdateShiftInput }) =>
      tenantApi.updateShift(id, shiftId, data),
    [["shifts"]],
    "Shift updated",
  );

export const useDeleteShift = () =>
  useTenantMutation(
    (id, { shiftId }: { shiftId: string }) =>
      tenantApi.deleteShift(id, shiftId),
    [["shifts"]],
    "Shift deleted",
  );

export const useClockIn = () =>
  useTenantMutation(
    (id, shiftId: string) => tenantApi.clockIn(id, shiftId),
    [["shifts"]],
    "Clocked in",
  );

export const useClockOut = () =>
  useTenantMutation(
    (
      id,
      { shiftId, breakMinutes }: { shiftId: string; breakMinutes?: number },
    ) => tenantApi.clockOut(id, shiftId, breakMinutes),
    [["shifts"]],
    "Clocked out",
  );

export const useReplyReview = () =>
  useTenantMutation(
    (id, { reviewId, reply }: { reviewId: string; reply: string }) =>
      tenantApi.replyReview(id, reviewId, reply),
    [["reviews"]],
    "Reply posted",
  );

export const useToggleReviewVisibility = () =>
  useTenantMutation(
    (id, { reviewId, isVisible }: { reviewId: string; isVisible: boolean }) =>
      tenantApi.toggleReviewVisibility(id, reviewId, isVisible),
    [["reviews"]],
    "Visibility updated",
  );

export const useReportReview = () =>
  useTenantMutation(
    (id, { reviewId, reason }: { reviewId: string; reason?: string }) =>
      tenantApi.reportReview(id, reviewId, reason),
    [["reviews"]],
    "Review reported",
  );

export const useCreateExpense = () =>
  useTenantMutation(
    (id, data: CreateTenantExpenseInput) => tenantApi.createExpense(id, data),
    [["expenses"]],
    "Expense recorded",
  );

export const useUpdateExpense = () =>
  useTenantMutation(
    (
      id,
      { expenseId, data }: { expenseId: string; data: UpdateTenantExpenseInput },
    ) => tenantApi.updateExpense(id, expenseId, data),
    [["expenses"]],
    "Expense updated",
  );

export const useDeleteExpense = () =>
  useTenantMutation(
    (id, { expenseId }: { expenseId: string }) =>
      tenantApi.deleteExpense(id, expenseId),
    [["expenses"]],
    "Expense deleted",
  );

export const useGenerateReceipt = () =>
  useTenantMutation(
    (id, orderId: string) => tenantApi.generateReceipt(id, orderId),
    [["receipts"]],
    "Receipt generated",
  );

export const useUpdateReceipt = () =>
  useTenantMutation(
    (id, { receiptId, data }: { receiptId: string; data: { status?: string; notes?: string } }) =>
      tenantApi.updateReceipt(id, receiptId, data),
    [["receipts"]],
    "Receipt updated",
  );

export const useCreatePayment = () =>
  useTenantMutation(
    (id, data: CreatePaymentInput) => tenantApi.createPayment(id, data),
    [["orders"]],
    "Payment recorded",
  );

export const useVerifyPayment = () =>
  useTenantMutation(
    (id, paymentId: string) => tenantApi.verifyPayment(id, paymentId),
    [["orders"], ["payments"]],
    "Payment verified",
  );

export const useRefundPayment = () =>
  useTenantMutation(
    (
      id,
      { paymentId, data }: { paymentId: string; data: RefundPaymentInput },
    ) => tenantApi.refundPayment(id, paymentId, data),
    [["orders"], ["payments"]],
    "Refund processed",
  );

export const useRegisterPayout = () =>
  useTenantMutation(
    (id, data: { provider?: string; bankCode: string; accountNumber: string }) =>
      tenantApi.registerPayout(id, data),
    [["bootstrap"], ["profile"]],
    "Payout account connected",
  );

export const useCreateTicket = () =>
  useTenantMutation(
    (id, data: CreateTicketInput) => tenantApi.createTicket(id, data),
    [["tickets"]],
    "Ticket submitted",
  );

export const useAddTicketMessage = () =>
  useTenantMutation(
    (
      id,
      { ticketId, data }: { ticketId: string; data: AddTicketMessageInput },
    ) => tenantApi.addTicketMessage(id, ticketId, data),
    [["tickets"]],
  );

export const useMarkMessageRead = () =>
  useTenantMutation(
    (id, messageId: string) => tenantApi.markMessageRead(id, messageId),
    [["tenant-messages"]],
  );

export const useDeleteTenantMessage = () =>
  useTenantMutation(
    (id, messageId: string) => tenantApi.deleteMessage(id, messageId),
    [["tenant-messages"]],
    "Message deleted",
  );

export const useAnnouncements = () =>
  useTenantQuery(["announcements"], (id) => tenantApi.listAnnouncements(id), {
    staleTime: 60_000,
  });

export const useMarkAnnouncementRead = () =>
  useTenantMutation(
    (id, announcementId: string) => tenantApi.markAnnouncementRead(id, announcementId),
    [["announcements"]],
  );

export const useUpdateTenantProfile = () =>
  useTenantMutation(
    (id, data: UpdateTenantProfileInput) => tenantApi.updateProfile(id, data),
    [["profile"], ["bootstrap"]],
    "Profile updated",
  );

export const useUpdateTenantBranding = () =>
  useTenantMutation(
    (id, data: UpdateTenantBrandingInput) => tenantApi.updateBranding(id, data),
    [["profile"], ["bootstrap"]],
    "Branding updated",
  );

export const useUpdateTenantSettings = () =>
  useTenantMutation(
    (id, data: UpdateTenantSettingsInput) => tenantApi.updateSettings(id, data),
    [["settings"], ["bootstrap"]],
    "Settings updated",
  );