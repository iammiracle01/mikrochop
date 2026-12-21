// lib/api/store-api.ts
import { api } from './client';

// ── Public types ──────────────────────────────────────────────────────────────

export interface PublicTenant {
  id:              string;
  name:            string;
  slug:            string;
  businessType:    string;
  description:     string | null;
  logo:            string | null;
  coverImage:      string | null;
  email:           string | null;
  phone:           string | null;
  website:         string | null;
  whatsapp:        string | null;
  street:          string | null;
  city:            string | null;
  state:           string | null;
  country:         string;
  currency:        string;
  timezone:        string;
  latitude:        number | null;
  longitude:       number | null;
  enableDineIn:    boolean;
  enableTakeaway:  boolean;
  avgRating:       number;
  totalReviews:    number;
  minOrderAmount:  number | null;
  avgPrepMinutes:  number | null;
  openingHours:    Record<string, { open: string; close: string }[]> | null;
  status:          string;
}

export interface PublicCategory {
  id:          string;
  name:        string;
  description: string | null;
  icon:        string | null;
  sortOrder:   number;
  isActive:    boolean;
  _count:      { products: number };
}

export interface PublicProductVariant {
  id:        string;
  name:      string;
  price:     number;
  isActive:  boolean;
  sortOrder: number;
  calories?: number | null;
  prepTime?: number | null;
}

export interface PublicProductIngredient {
  id:           string;
  ingredientId: string;
  quantity:     number;
  ingredient:   { id: string; name: string; unit: string };
}

export interface PublicProduct {
  id:              string;
  name:            string;
  description:     string | null;
  price:           number;
  compareAtPrice:  number | string | null;
  images:          string[];
  categoryId:      string | null;
  category:        { id: string; name: string } | null;
  isAvailable:     boolean;
  isFeatured:      boolean;
  status:          string;
  prepTime:        number | null;
  isVegan:         boolean;
  isVegetarian:    boolean;
  isGlutenFree:    boolean;
  isHalal:         boolean;
  isKosher:        boolean;
  calories:        number | null;
  sortOrder:       number;
  variants?:       PublicProductVariant[];
  ingredients?:    PublicProductIngredient[];
  _count?:         { orderItems: number };
}

export interface PublicReview {
  id:        string;
  rating:    number;
  comment:   string | null;
  createdAt: string;
  customer:  { fullName: string; avatar: string | null } | null;
  reply:     string | null;
}

export interface StoreMenuResponse {
  tenant:     PublicTenant;
  categories: PublicCategory[];
  products:   PublicProduct[];
}

export interface StoreListResponse {
  data: PublicTenant[];
  meta: {
    total:      number;
    page:       number;
    limit:      number;
    totalPages: number;
    hasNext:    boolean;
    hasPrev:    boolean;
  };
}

export interface PlaceOrderPayload {
  slug:           string;
  type:           'DINE_IN' | 'TAKEAWAY';
  tableId?:       string;
  customerId?:    string;
  customerNotes?: string;
  customerEmail?: string;
  guestCount?:    number;
  items: {
    productId: string;
    quantity:  number;
    notes?:    string;
  }[];
}

export interface PublicOrder {
  id:          string;
  orderNumber: string;
  status:      string; // PENDING | CONFIRMED | PREPARING | READY | COMPLETED | CANCELLED
  type:        string; // DINE_IN | TAKEAWAY
  total:       number;
  subtotal:    number;
  tax:         number;
  tip?:        number;
  notes:       string | null;
  createdAt:   string;
  updatedAt:   string;
  estimatedReady?: string | null;
  items: {
    id:          string;
    quantity:    number;
    unitPrice:   number;
    total:       number;
    notes:       string | null;
    productName?: string;
    product:     { id: string; name: string; images: string[] } | null;
  }[];
  table:    { id: string; name: string | null } | null;
  customer: { id: string; fullName: string } | null;
  receipt?: {
    id:            string;
    receiptNumber: string;
    status:        string;
    paidAt:        string | null;
    total:         number;
    subtotal:      number;
    tax:           number;
    currency:      string;
    items: {
      id:          string;
      description: string;
      quantity:    number;
      unitPrice:   number;
      total:       number;
    }[];
  } | null;
  /** Optional embedded tenant — backend may include for /orders/me */
  tenant?: {
    id:         string;
    name:       string;
    slug:       string;
    logo:       string | null;
    coverImage: string | null;
  };
  tenantId?: string;
}

/** A product returned by /marketplace/products — same as PublicProduct but with
 *  an embedded `store` field so the dish-card can link back to its tenant. */
export interface MarketplaceProduct extends PublicProduct {
  store: {
    id:       string;
    name:     string;
    slug:     string;
    logo:     string | null;
    city:     string | null;
    currency: string;
  };
}

export interface StoresParams {
  page?:         number;
  limit?:        number;
  search?:       string;
  city?:         string;
  businessType?: string;
}

// ── Store discovery ───────────────────────────────────────────────────────────

export const storeApi = {

  listStores: (params?: StoresParams) =>
    api
      .get<StoreListResponse>('/storefront', { params })
      .then(r => r.data),

  getStoreBySlug: (slug: string) =>
    api
      .get<PublicTenant>(`/storefront/${slug}`)
      .then(r => r.data),

  getStoreMenu: (slug: string) =>
    api
      .get<StoreMenuResponse>(`/storefront/${slug}/menu`)
      .then(r => r.data),

  getStoreReviews: (slug: string, params?: { page?: number; limit?: number }) =>
    api
      .get<{ data: PublicReview[]; meta: { total: number; totalPages: number } }>(
        `/storefront/${slug}/reviews`,
        { params },
      )
      .then(r => r.data),

  // ── Orders ──────────────────────────────────────────────────────────────────

  placeOrder: ({ slug, ...data }: PlaceOrderPayload) =>
    api
      .post<{ message: string; order: PublicOrder }>(`/storefront/${slug}/orders`, data)
      .then(r => r.data),

  getOrder: (orderId: string) =>
    api
      .get<PublicOrder>(`/orders/${orderId}`)
      .then(r => r.data),

  // ── Payments (Paystack) ─────────────────────────────────────────────────────

  /** Start a Paystack checkout for an order; returns the hosted authorization URL. */
  initOrderPayment: (
    slug: string,
    orderId: string,
    body: { email?: string; callbackUrl?: string },
  ) =>
    api
      .post<{
        authorizationUrl?: string;
        reference?: string;
        paymentId?: string;
        orderId?: string;
        alreadyPaid?: boolean;
      }>(`/storefront/${slug}/orders/${orderId}/pay`, body)
      .then(r => r.data),

  /** Settle/verify a Paystack payment by reference after returning from checkout. */
  verifyPayment: (slug: string, reference: string) =>
    api
      .post<{ settled: boolean; orderId?: string; reason?: string }>(
        `/storefront/${slug}/pay/verify`,
        { reference },
      )
      .then(r => r.data),

  getMyOrders: (params?: { page?: number; limit?: number; tenantId?: string }) =>
    api
      .get<{ data: PublicOrder[]; meta: { total: number; totalPages: number } }>(
        '/orders/me',
        { params },
      )
      .then(r => r.data),

  /** Featured products across all active stores — used by home page dish rails */
  listFeaturedProducts: (params?: { limit?: number; storeLimit?: number }) =>
    api
      .get<MarketplaceProduct[]>('/marketplace/products', { params })
      .then(r => r.data),

  // ── Reviews ─────────────────────────────────────────────────────────────────

  submitReview: (payload: {
    tenantId: string;
    orderId:  string;
    rating:   number;
    comment?: string;
  }) =>
    api
      .post<{ message: string }>(`/tenants/${payload.tenantId}/reviews`, {
        orderId:  payload.orderId,
        rating:   payload.rating,
        comment:  payload.comment,
      })
      .then(r => r.data),

  // ── Tenant Messages (customer → restaurant direct inbox) ────────────────────

  sendMessage: (slug: string, payload: {
    senderName:  string;
    senderEmail: string;
    senderPhone?: string;
    subject?:    string;
    message:     string;
  }) =>
    api
      .post<{ message: string }>(`/storefront/${slug}/messages`, payload)
      .then(r => r.data),
};