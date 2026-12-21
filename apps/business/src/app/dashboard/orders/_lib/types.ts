// ═══════════════════════════════════════════════════════════════════════════════
// ORDER TYPES
// Aligned with Prisma Order model + API response shape
// ═══════════════════════════════════════════════════════════════════════════════

export type OrderStatus =
  | 'PENDING'
  | 'CONFIRMED'
  | 'PREPARING'
  | 'READY'
  | 'COMPLETED'
  | 'CANCELLED';

export type OrderType =
  | 'DINE_IN'
  | 'TAKEAWAY';

export type OrderSource =
  | 'ONLINE'
  | 'POS';

export type PaymentStatus =
  | 'PENDING'
  | 'PAID'
  | 'PARTIALLY_PAID'
  | 'REFUNDED'
  | 'FAILED';

export type PaymentMethod =
  | 'CASH'
  | 'CARD'
  | 'BANK_TRANSFER'
  | 'MOBILE_MONEY'
  | 'PAYSTACK';

/**
 * Shape returned by GET /tenants/:id/orders
 * Matches the Prisma Order model select + includes
 */
export interface OrderListItem {
  id:           string;
  orderNumber:  string;
  status:       OrderStatus;
  type:         OrderType;
  source:       OrderSource;

  // Customer snapshot (locked at order time)
  customerName:  string | null;
  customerEmail: string | null;
  customerPhone: string | null;

  // Linked customer record (if exists)
  customer: {
    id:       string;
    fullName: string;
    email:    string | null;
    phone:    string | null;
  } | null;

  // Financials
  subtotal:    number;
  tax:         number;
  discount:    number;
  tip:         number;
  total:       number;
  currency:    string;

  // Dine-in
  tableId:    string | null;
  table:      { id: string; name: string } | null;
  guestCount: number | null;

  // Items
  items: {
    id:          string;
    productName: string;
    variantName: string | null;
    unitPrice:   number;
    quantity:    number;
    subtotal:    number;
    status:      string;
    notes:       string | null;
  }[];

  // Payments
  payments: {
    id:       string;
    amount:   number;
    method:   string;
    status:   string;
    paidAt:   string | null;
  }[];

  // Staff who created it (POS orders)
  createdByMember: {
    id:   string;
    user: { firstName: string; lastName: string };
  } | null;

  // Notes
  customerNotes: string | null;
  internalNotes: string | null;

  // Timestamps
  scheduledAt:  string | null;
  confirmedAt:  string | null;
  preparingAt:  string | null;
  readyAt:      string | null;
  completedAt:  string | null;
  cancelledAt:  string | null;
  cancelReason: string | null;

  createdAt: string;
  updatedAt: string;
}