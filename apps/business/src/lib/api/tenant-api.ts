import { api } from './client';
import type {
  CreateTenantInput,
  UpdateTenantProfileInput,
  UpdateTenantBrandingInput,
  UpdateTenantSettingsInput,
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
  InitPaymentInput,
  RefundPaymentInput,
  CreateTenantExpenseInput,
  UpdateTenantExpenseInput,
  CreateTicketInput,
  AddTicketMessageInput,
  UpdateProductInput,
} from '@mikrochop/shared';

// ── Response types ────────────────────────────────────────────────

export interface TenantResponse {
  id:           string;
  name:         string;
  slug:         string;
  businessType: string;
  description:  string | null;
  status:       string;
  currency:     string;
  country:      string;
  timezone:     string;
  email:        string | null;
  phone:        string | null;
  website:      string | null;
  street:       string | null;
  city:         string | null;
  state:        string | null;
  logo:         string | null;
  coverImage:   string | null;
  enableDineIn:   boolean;
  enableTakeaway: boolean;
  avgRating:    number;
  totalReviews: number;
  createdAt:    string;
  updatedAt:    string;
}

// ✅ Backend now returns { message, tenant } from onboarding create
export interface CreateTenantResponse {
  message: string;
  tenant:  TenantResponse;
}

export interface SlugCheckResponse {
  available: boolean;
}

export interface BootstrapProfileCount {
  members:   number;
  products:  number;
  orders:    number;
  customers: number;
  reviews:   number;
}

export interface BootstrapProfile extends TenantResponse {
  _count: BootstrapProfileCount;
}

export interface BootstrapCategory {
  id:          string;
  name:        string;
  description: string | null;
  icon:        string | null; // ✅ was 'image' — backend returns 'icon'
  sortOrder:   number;
  isActive:    boolean;
  /** Backend selects parentId for the category tree — declared here so
   *  TypeScript sees what's actually arriving. Null for top-level categories. */
  parentId:    string | null;
  _count:      { products: number };
}

export interface BootstrapTable {
  id:       string;
  // ✅ removed 'number' field — not in backend select
  name:     string | null;
  capacity: number;
  status:   string;
  isActive: boolean;
}

export interface BootstrapSettings {
  currency:       string;
  timezone:       string;
  enableDineIn:   boolean;
  enableTakeaway: boolean;
}

export interface BootstrapResponse {
  profile:    BootstrapProfile;
  settings:   BootstrapSettings;
  dashboard:  DashboardStats;
  categories: BootstrapCategory[];
  tables:     BootstrapTable[];
}

export interface DashboardStats {
  today:  { orders: number; revenue: number };
  month:  { orders: number; revenue: number };
  pendingOrders:       number;
  totalProducts:       number;
  totalCustomers:      number;
  lowStockIngredients: number;
  recentOrders: {
    id:          string;
    orderNumber: string;
    status:      string;
    type:        string;
    total:       number;
    createdAt:   string;
    customer:    { fullName: string } | null;
  }[];
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: {
    total:      number;
    page:       number;
    limit:      number;
    totalPages: number;
    hasNext:    boolean;
    hasPrev:    boolean;
  };
}

// ── Query params ──────────────────────────────────────────────────

export interface PaginationParams {
  page?:  number | string;
  limit?: number | string;
}

export interface OrdersParams extends PaginationParams {
  status?:     string;
  type?:       string;
  source?:     string;
  tableId?:    string;
  customerId?: string;
  from?:       string;
  to?:         string;
  search?:     string;
}

export interface ProductsParams extends PaginationParams {
  categoryId?: string;
  search?:     string;
  status?:     string;
  featured?:   boolean;
}

export interface CustomersParams extends PaginationParams {
  search?: string;
}

export interface ReviewsParams extends PaginationParams {
  rating?:    number;
  isVisible?: boolean;
}

export interface IngredientsParams extends PaginationParams {
  search?:     string;
  supplierId?: string;
}

export interface StockMovementsParams extends PaginationParams {
  ingredientId?: string;
  type?:         string;
  from?:         string;
  to?:           string;
}

export interface ShiftsParams {
  memberId?: string;
  status?:   string;
  from?:     string;
  to?:       string;
}

export interface ExpensesParams extends PaginationParams {
  category?: string;
  from?:     string;
  to?:       string;
}

export interface ReservationsParams {
  status?:  string;
  tableId?: string;
  from?:    string;
  to?:      string;
}

export interface TicketsParams extends PaginationParams {
  status?: string;
}

// ── API ───────────────────────────────────────────────────────────

export const tenantApi = {

  // ── Invites (public + accept) ─────────────────────────────────────────────

  previewInvite: (token: string) =>
    api.get(`/invites/preview`, { params: { token } }).then(r => r.data),

  acceptInvite: (token: string) =>
    api.post(`/invites/accept`, { token }).then(r => r.data),

  // ── Onboarding ────────────────────────────────────────────────────────────

  checkSlug: (slug: string) =>
    api.get<SlugCheckResponse>('/tenants/check-slug', { params: { slug } })
      .then(r => r.data),

  // ✅ Backend returns { message, tenant } — not raw TenantResponse
  create: (data: CreateTenantInput) =>
    api.post<CreateTenantResponse>('/tenants', data).then(r => r.data),

  // ── Profile & Settings ────────────────────────────────────────────────────

  getBootstrap: (tenantId: string) =>
    api.get<BootstrapResponse>(`/tenants/${tenantId}/bootstrap`).then(r => r.data),

  getProfile: (tenantId: string) =>
    api.get<TenantResponse>(`/tenants/${tenantId}`).then(r => r.data),

  getDashboard: (tenantId: string) =>
    api.get<DashboardStats>(`/tenants/${tenantId}/dashboard`).then(r => r.data),

  listActivity: (tenantId: string, limit = 25) =>
    api.get(`/tenants/${tenantId}/activity`, { params: { limit } }).then(r => r.data),

  getAnalytics: (tenantId: string, period: string) =>
    api.get(`/tenants/${tenantId}/analytics`, { params: { period } }).then(r => r.data),

  getSettings: (tenantId: string) =>
    api.get(`/tenants/${tenantId}/settings`).then(r => r.data),

  updateProfile: (tenantId: string, data: UpdateTenantProfileInput) =>
    api.patch(`/tenants/${tenantId}/profile`, data).then(r => r.data),

  updateBranding: (tenantId: string, data: UpdateTenantBrandingInput) =>
    api.patch(`/tenants/${tenantId}/branding`, data).then(r => r.data),

  updateSettings: (tenantId: string, data: UpdateTenantSettingsInput) =>
    api.patch(`/tenants/${tenantId}/settings`, data).then(r => r.data),

  // ── Orders ────────────────────────────────────────────────────────────────

  listOrders: (tenantId: string, params?: OrdersParams) =>
    api.get<PaginatedResponse<any>>(`/tenants/${tenantId}/orders`, { params })
      .then(r => r.data),

  getOrder: (tenantId: string, orderId: string) =>
    api.get(`/tenants/${tenantId}/orders/${orderId}`).then(r => r.data),

  createOrder: (tenantId: string, data: CreateOrderInput) =>
    api.post(`/tenants/${tenantId}/orders`, data).then(r => r.data),

  updateOrderStatus: (tenantId: string, orderId: string, status: string) =>
    api.patch(`/tenants/${tenantId}/orders/${orderId}/status`, { status })
      .then(r => r.data),

  cancelOrder: (tenantId: string, orderId: string, reason?: string) =>
    api.patch(`/tenants/${tenantId}/orders/${orderId}/cancel`, { reason })
      .then(r => r.data),

  // ── Products ──────────────────────────────────────────────────────────────

  listProducts: (tenantId: string, params?: ProductsParams) =>
    api.get<PaginatedResponse<any>>(`/tenants/${tenantId}/products`, { params })
      .then(r => r.data),

  getProduct: (tenantId: string, productId: string) =>
    api.get(`/tenants/${tenantId}/products/${productId}`).then(r => r.data),

  createProduct: (tenantId: string, data: CreateProductInput) =>
    api.post(`/tenants/${tenantId}/products`, data).then(r => r.data),

  updateProduct: (tenantId: string, productId: string, data: UpdateProductInput) =>
    api.patch(`/tenants/${tenantId}/products/${productId}`, data).then(r => r.data),

  deleteProduct: (tenantId: string, productId: string) =>
    api.delete(`/tenants/${tenantId}/products/${productId}`).then(r => r.data),
    restoreProduct: (tenantId: string, productId: string) =>
    api.patch(`/tenants/${tenantId}/products/${productId}/restore`).then(r => r.data),

  updateProductStatus: (tenantId: string, productId: string, status: string) =>
    api.patch(`/tenants/${tenantId}/products/${productId}/status`, { status })
      .then(r => r.data),

  toggleAvailability: (tenantId: string, productId: string, isAvailable: boolean) =>
    api.patch(`/tenants/${tenantId}/products/${productId}/availability`, { isAvailable })
      .then(r => r.data),

  toggleFeatured: (tenantId: string, productId: string, isFeatured: boolean) =>
    api.patch(`/tenants/${tenantId}/products/${productId}/featured`, { isFeatured })
      .then(r => r.data),

  reorderProducts: (tenantId: string, items: { id: string; sortOrder: number }[]) =>
    api.patch(`/tenants/${tenantId}/products/reorder`, { items }).then(r => r.data),

  // ── Categories ────────────────────────────────────────────────────────────

  listCategories: (tenantId: string) =>
    api.get(`/tenants/${tenantId}/categories`).then(r => r.data),

  getCategory: (tenantId: string, categoryId: string) =>
    api.get(`/tenants/${tenantId}/categories/${categoryId}`).then(r => r.data),

  createCategory: (tenantId: string, data: CreateCategoryInput) =>
    api.post(`/tenants/${tenantId}/categories`, data).then(r => r.data),

  updateCategory: (tenantId: string, categoryId: string, data: Partial<CreateCategoryInput>) =>
    api.patch(`/tenants/${tenantId}/categories/${categoryId}`, data).then(r => r.data),

  deleteCategory: (tenantId: string, categoryId: string) =>
    api.delete(`/tenants/${tenantId}/categories/${categoryId}`).then(r => r.data),

  reorderCategories: (tenantId: string, items: { id: string; sortOrder: number }[]) =>
    api.patch(`/tenants/${tenantId}/categories/reorder`, { items }).then(r => r.data),

  // ── Customers ─────────────────────────────────────────────────────────────

  listCustomers: (tenantId: string, params?: CustomersParams) =>
    api.get<PaginatedResponse<any>>(`/tenants/${tenantId}/customers`, { params })
      .then(r => r.data),

  getCustomer: (tenantId: string, customerId: string) =>
    api.get(`/tenants/${tenantId}/customers/${customerId}`).then(r => r.data),

  createCustomer: (tenantId: string, data: CreateCustomerInput) =>
    api.post(`/tenants/${tenantId}/customers`, data).then(r => r.data),

  updateCustomer: (tenantId: string, customerId: string, data: UpdateCustomerInput) =>
    api.patch(`/tenants/${tenantId}/customers/${customerId}`, data).then(r => r.data),

  deleteCustomer: (tenantId: string, customerId: string) =>
    api.delete(`/tenants/${tenantId}/customers/${customerId}`).then(r => r.data),

  // ── Tables ────────────────────────────────────────────────────────────────

  listTables: (tenantId: string) =>
    api.get(`/tenants/${tenantId}/tables`).then(r => r.data),

  getTable: (tenantId: string, tableId: string) =>
    api.get(`/tenants/${tenantId}/tables/${tableId}`).then(r => r.data),

  createTable: (tenantId: string, data: CreateTableInput) =>
    api.post(`/tenants/${tenantId}/tables`, data).then(r => r.data),

  updateTable: (tenantId: string, tableId: string, data: UpdateTableInput) =>
    api.patch(`/tenants/${tenantId}/tables/${tableId}`, data).then(r => r.data),

  updateTableStatus: (tenantId: string, tableId: string, status: string) =>
    api.patch(`/tenants/${tenantId}/tables/${tableId}/status`, { status })
      .then(r => r.data),

  deleteTable: (tenantId: string, tableId: string) =>
    api.delete(`/tenants/${tenantId}/tables/${tableId}`).then(r => r.data),

  // ── Reservations ──────────────────────────────────────────────────────────

  listReservations: (tenantId: string, params?: ReservationsParams) =>
    api.get(`/tenants/${tenantId}/reservations`, { params }).then(r => r.data),

  getReservation: (tenantId: string, reservationId: string) =>
    api.get(`/tenants/${tenantId}/reservations/${reservationId}`).then(r => r.data),

  createReservation: (tenantId: string, data: CreateReservationInput) =>
    api.post(`/tenants/${tenantId}/reservations`, data).then(r => r.data),

  updateReservation: (tenantId: string, reservationId: string, data: UpdateReservationInput) =>
    api.patch(`/tenants/${tenantId}/reservations/${reservationId}`, data).then(r => r.data),

  cancelReservation: (tenantId: string, reservationId: string, reason?: string) =>
    api.patch(`/tenants/${tenantId}/reservations/${reservationId}/cancel`, { reason })
      .then(r => r.data),

  // ── Inventory — Suppliers ─────────────────────────────────────────────────

  listSuppliers: (tenantId: string) =>
    api.get(`/tenants/${tenantId}/suppliers`).then(r => r.data),

  getSupplier: (tenantId: string, supplierId: string) =>
    api.get(`/tenants/${tenantId}/suppliers/${supplierId}`).then(r => r.data),

  createSupplier: (tenantId: string, data: CreateSupplierInput) =>
    api.post(`/tenants/${tenantId}/suppliers`, data).then(r => r.data),

  updateSupplier: (tenantId: string, supplierId: string, data: UpdateSupplierInput) =>
    api.patch(`/tenants/${tenantId}/suppliers/${supplierId}`, data).then(r => r.data),

  deleteSupplier: (tenantId: string, supplierId: string) =>
    api.delete(`/tenants/${tenantId}/suppliers/${supplierId}`).then(r => r.data),

  // ── Inventory — Ingredients ───────────────────────────────────────────────

  listIngredients: (tenantId: string, params?: IngredientsParams) =>
    api.get(`/tenants/${tenantId}/ingredients`, { params }).then(r => r.data),

  getLowStock: (tenantId: string) =>
    api.get(`/tenants/${tenantId}/ingredients/low-stock`).then(r => r.data),

  getIngredient: (tenantId: string, ingredientId: string) =>
    api.get(`/tenants/${tenantId}/ingredients/${ingredientId}`).then(r => r.data),

  getIngredientRecipe: (tenantId: string, ingredientId: string) =>
    api.get(`/tenants/${tenantId}/ingredients/${ingredientId}/recipe`).then(r => r.data),

  createIngredient: (tenantId: string, data: CreateIngredientInput) =>
    api.post(`/tenants/${tenantId}/ingredients`, data).then(r => r.data),

  updateIngredient: (tenantId: string, ingredientId: string, data: UpdateIngredientInput) =>
    api.patch(`/tenants/${tenantId}/ingredients/${ingredientId}`, data).then(r => r.data),

  deleteIngredient: (tenantId: string, ingredientId: string) =>
    api.delete(`/tenants/${tenantId}/ingredients/${ingredientId}`).then(r => r.data),

  // ── Inventory — Stock Movements ───────────────────────────────────────────

  listStockMovements: (tenantId: string, params?: StockMovementsParams) =>
    api.get(`/tenants/${tenantId}/stock-movements`, { params }).then(r => r.data),

  createStockMovement: (tenantId: string, data: CreateStockMovementInput) =>
    api.post(`/tenants/${tenantId}/stock-movements`, data).then(r => r.data),

  // ── Staff — Members ───────────────────────────────────────────────────────

  listMembers: (tenantId: string, params?: PaginationParams) =>
    api.get(`/tenants/${tenantId}/members`, { params }).then(r => r.data),

  getMember: (tenantId: string, memberId: string) =>
    api.get(`/tenants/${tenantId}/members/${memberId}`).then(r => r.data),

  inviteMember: (tenantId: string, data: InviteMemberInput) =>
    api.post(`/tenants/${tenantId}/members/invites`, data).then(r => r.data),

  createMember: (tenantId: string, data: CreateMemberInput) =>
    api.post(`/tenants/${tenantId}/members`, data).then(r => r.data),

  listMemberInvites: (tenantId: string) =>
    api.get(`/tenants/${tenantId}/members/invites`).then(r => r.data),

  revokeMemberInvite: (tenantId: string, inviteId: string) =>
    api.delete(`/tenants/${tenantId}/members/invites/${inviteId}`).then(r => r.data),

  updateMember: (tenantId: string, memberId: string, data: UpdateMemberInput) =>
    api.patch(`/tenants/${tenantId}/members/${memberId}`, data).then(r => r.data),

  removeMember: (tenantId: string, memberId: string) =>
    api.delete(`/tenants/${tenantId}/members/${memberId}`).then(r => r.data),

  // ── Schedule (shifts) ─────────────────────────────────────────────────────

  listShifts: (tenantId: string, params?: ShiftsParams) =>
    api.get(`/tenants/${tenantId}/shifts`, { params }).then(r => r.data),

  getShift: (tenantId: string, shiftId: string) =>
    api.get(`/tenants/${tenantId}/shifts/${shiftId}`).then(r => r.data),

  createShift: (tenantId: string, data: CreateShiftInput) =>
    api.post(`/tenants/${tenantId}/shifts`, data).then(r => r.data),

  updateShift: (tenantId: string, shiftId: string, data: UpdateShiftInput) =>
    api.patch(`/tenants/${tenantId}/shifts/${shiftId}`, data).then(r => r.data),

  deleteShift: (tenantId: string, shiftId: string) =>
    api.delete(`/tenants/${tenantId}/shifts/${shiftId}`).then(r => r.data),

  clockIn: (tenantId: string, shiftId: string) =>
    api.post(`/tenants/${tenantId}/shifts/${shiftId}/clock-in`).then(r => r.data),

  clockOut: (tenantId: string, shiftId: string, breakMinutes?: number) =>
    api.post(`/tenants/${tenantId}/shifts/${shiftId}/clock-out`, { breakMinutes })
      .then(r => r.data),

  // ── Reviews ───────────────────────────────────────────────────────────────

  listReviews: (tenantId: string, params?: ReviewsParams) =>
    api.get<PaginatedResponse<any>>(`/tenants/${tenantId}/reviews`, { params })
      .then(r => r.data),

  getReview: (tenantId: string, reviewId: string) =>
    api.get(`/tenants/${tenantId}/reviews/${reviewId}`).then(r => r.data),

  replyReview: (tenantId: string, reviewId: string, reply: string) =>
    api.post(`/tenants/${tenantId}/reviews/${reviewId}/reply`, { reply }).then(r => r.data),

  toggleReviewVisibility: (tenantId: string, reviewId: string, isVisible: boolean) =>
    api.patch(`/tenants/${tenantId}/reviews/${reviewId}/visibility`, { isVisible })
      .then(r => r.data),

  reportReview: (tenantId: string, reviewId: string, reason?: string) =>
    api.post(`/tenants/${tenantId}/reviews/${reviewId}/report`, { reason })
      .then(r => r.data),

  // ── Expenses ──────────────────────────────────────────────────────────────

  listExpenses: (tenantId: string, params?: ExpensesParams) =>
    api.get(`/tenants/${tenantId}/expenses`, { params }).then(r => r.data),

  getExpense: (tenantId: string, expenseId: string) =>
    api.get(`/tenants/${tenantId}/expenses/${expenseId}`).then(r => r.data),

  createExpense: (tenantId: string, data: CreateTenantExpenseInput) =>
    api.post(`/tenants/${tenantId}/expenses`, data).then(r => r.data),

  updateExpense: (tenantId: string, expenseId: string, data: UpdateTenantExpenseInput) =>
    api.patch(`/tenants/${tenantId}/expenses/${expenseId}`, data).then(r => r.data),

  deleteExpense: (tenantId: string, expenseId: string) =>
    api.delete(`/tenants/${tenantId}/expenses/${expenseId}`).then(r => r.data),

  // ── Receipts ──────────────────────────────────────────────────────────────

  listReceipts: (tenantId: string, params?: PaginationParams) =>
    api.get<PaginatedResponse<any>>(`/tenants/${tenantId}/receipts`, { params })
      .then(r => r.data),

  getReceipt: (tenantId: string, receiptId: string) =>
    api.get(`/tenants/${tenantId}/receipts/${receiptId}`).then(r => r.data),

  generateReceipt: (tenantId: string, orderId: string) =>
    api.post(`/tenants/${tenantId}/receipts/generate`, { orderId }).then(r => r.data),

  updateReceipt: (tenantId: string, receiptId: string, data: { status?: string; notes?: string }) =>
    api.patch(`/tenants/${tenantId}/receipts/${receiptId}`, data).then(r => r.data),

  // ── Payments ──────────────────────────────────────────────────────────────

  listPayments: (tenantId: string, params?: PaginationParams) =>
    api.get<PaginatedResponse<any>>(`/tenants/${tenantId}/payments`, { params })
      .then(r => r.data),

  getPayment: (tenantId: string, paymentId: string) =>
    api.get(`/tenants/${tenantId}/payments/${paymentId}`).then(r => r.data),

  createPayment: (tenantId: string, data: CreatePaymentInput) =>
    api.post(`/tenants/${tenantId}/payments`, data).then(r => r.data),

  verifyPayment: (tenantId: string, paymentId: string) =>
    api.post(`/tenants/${tenantId}/payments/${paymentId}/verify`).then(r => r.data),

  refundPayment: (tenantId: string, paymentId: string, data: RefundPaymentInput) =>
    api.post(`/tenants/${tenantId}/payments/${paymentId}/refund`, data).then(r => r.data),

  initPayment: (tenantId: string, data: InitPaymentInput) =>
    api.post<{
      authorizationUrl: string;
      reference:        string;
      paymentId:        string;
      orderId:          string;
      provider:         string;
    }>(`/tenants/${tenantId}/payments/init`, data).then(r => r.data),

  settlePayment: (tenantId: string, reference: string) =>
    api.post<{ settled: boolean; orderId?: string; orderNumber?: string; tenantId?: string }>(
      `/tenants/${tenantId}/payments/settle`,
      { reference },
    ).then(r => r.data),

  // ── Payouts (split settlement subaccounts) ────────────────────────────────
  listBanks: (tenantId: string, provider?: string) =>
    api.get<{ name: string; code: string }[]>(
      `/tenants/${tenantId}/payments/banks`,
      { params: provider ? { provider } : undefined },
    ).then(r => r.data),

  registerPayout: (
    tenantId: string,
    data: { provider?: string; bankCode: string; accountNumber: string },
  ) =>
    api.post<{ provider: string; subaccountCode: string; feePercent: number }>(
      `/tenants/${tenantId}/payments/subaccount`,
      data,
    ).then(r => r.data),

  // ── Tickets (support) ───────────────────────────────────────────────────────

  listTickets: (tenantId: string, params?: TicketsParams) =>
    api.get(`/tenants/${tenantId}/tickets`, { params }).then(r => r.data),

  getTicket: (tenantId: string, ticketId: string) =>
    api.get(`/tenants/${tenantId}/tickets/${ticketId}`).then(r => r.data),

  getTicketMessages: (tenantId: string, ticketId: string) =>
    api.get(`/tenants/${tenantId}/tickets/${ticketId}/messages`).then(r => r.data),

  createTicket: (tenantId: string, data: CreateTicketInput) =>
    api.post(`/tenants/${tenantId}/tickets`, data).then(r => r.data),

  addTicketMessage: (tenantId: string, ticketId: string, data: AddTicketMessageInput) =>
    api.post(`/tenants/${tenantId}/tickets/${ticketId}/messages`, data).then(r => r.data),

  // ── Customer messages (storefront contact form) ─────────────────────────────

  listMessages: (tenantId: string, params?: { page?: number; limit?: number; unreadOnly?: boolean }) =>
    api.get(`/tenants/${tenantId}/messages`, { params }).then(r => r.data),

  getMessage: (tenantId: string, messageId: string) =>
    api.get(`/tenants/${tenantId}/messages/${messageId}`).then(r => r.data),

  markMessageRead: (tenantId: string, messageId: string) =>
    api.patch(`/tenants/${tenantId}/messages/${messageId}/read`).then(r => r.data),

  deleteMessage: (tenantId: string, messageId: string) =>
    api.delete(`/tenants/${tenantId}/messages/${messageId}`).then(r => r.data),

  // ── Announcements ───────────────────────────────────────────────────────────

  listAnnouncements: (tenantId: string) =>
    api.get(`/tenants/${tenantId}/announcements`).then(r => r.data),

  markAnnouncementRead: (tenantId: string, announcementId: string) =>
    api.post(`/tenants/${tenantId}/announcements/${announcementId}/read`).then(r => r.data),
};
