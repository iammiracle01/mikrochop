import type { OrderStatus, OrderType, OrderListItem } from './types';
import { STATUS_CONFIG, TYPE_CONFIG } from './constants';
import {
  LucideIcon,
  ShoppingCart,
} from "lucide-react";

// ═══════════════════════════════════════════════════════════════════════════════
// ORDER HELPERS
// ═══════════════════════════════════════════════════════════════════════════════

/** Validate and normalize a string into an OrderStatus */
export function normalizeStatus(raw: string | null | undefined): OrderStatus | null {
  if (!raw) return null;
  const upper = raw.toUpperCase();
  if (upper in STATUS_CONFIG) return upper as OrderStatus;
  return null;
}

/** Get display name for a customer — snapshot first, then linked record */
export function customerName(order: OrderListItem): string {
  return (
    order.customerName
    ?? order.customer?.fullName
    ?? 'Guest'
  );
}

/** Get customer contact info for secondary line */
export function customerContact(order: OrderListItem): string {
  return (
    order.customerPhone
    ?? order.customer?.phone
    ?? order.customerEmail
    ?? order.customer?.email
    ?? 'Walk-in'
  );
}

/** Get order total as number */
export function orderTotal(order: OrderListItem): number {
  return typeof order.total === 'number' ? order.total : Number(order.total) || 0;
}

/** Count total items in an order */
export function itemsCount(order: OrderListItem): number {
  if (!order.items || !Array.isArray(order.items)) return 0;
  return order.items.reduce((sum, item) => sum + (item.quantity ?? 1), 0);
}

/** Get the primary payment status */
export function paymentStatus(order: OrderListItem): string {
  if (!order.payments || order.payments.length === 0) return 'PENDING';

  const totalPaid = order.payments
    .filter(p => p.status === 'COMPLETED' || p.status === 'PAID')
    .reduce((sum, p) => sum + (p.amount ?? 0), 0);

  const total = orderTotal(order);
  if (totalPaid >= total) return 'PAID';
  if (totalPaid > 0) return 'PARTIAL';
  return 'PENDING';
}

/** Get the primary payment method */
export function paymentMethod(order: OrderListItem): string {
  if (!order.payments || order.payments.length === 0) return 'UNPAID';
  // Return the method of the latest payment
  return order.payments[order.payments.length - 1]?.method ?? 'UNKNOWN';
}

/** Get the icon for an order type */
export function typeIcon(type: string | null | undefined): LucideIcon {
  if (!type) return ShoppingCart;
  const config = TYPE_CONFIG[type as OrderType];
  return config?.icon ?? ShoppingCart;
}

/** Format enum values for display: DINE_IN → Dine-in */
export function formatLabel(value: string): string {
  return value
    .toLowerCase()
    .replace(/_/g, '-')
    .replace(/\b\w/g, c => c.toUpperCase());
}

/** Table display name */
export function tableName(order: OrderListItem): string {
  if (order.table?.name) return order.table.name;
  return order.source === 'ONLINE' ? 'Online' : 'POS';
}