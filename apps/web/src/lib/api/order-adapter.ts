/**
 * Maps the backend `PublicOrder` shape into the `OrderLite` used by the
 * marketplace orders page.
 *
 * Backend → UI translation:
 *   - OrderType enum (DINE_IN | TAKEAWAY) → FulfillmentMode
 *   - OrderStatus enum (~8 states) → 3-state (active | completed | cancelled)
 *   - timestamps → human "Today · 2:30 PM" style strings
 *   - items array → "Jollof Rice & 2 more" summary
 */

import type { PublicOrder } from "./tenant-api"

/**
 * Convert a stored orderNumber ("20260620-0050") to the short callout form ("#0050").
 * Falls back to the raw string if it doesn't match the expected format.
 */
export function formatOrderNumber(raw: string | undefined | null): string {
  if (!raw) return "—"
  const m = raw.match(/^\d{8}-(\d+)$/)
  if (m) return `#${m[1]}`
  return raw
}
import type {
  OrderLite,
  OrderStatus,
} from "@/app/(marketplace)/components/marketplace/_data/orders"
import type { FulfillmentMode } from "@/app/(marketplace)/components/marketplace/place-card"

const PLACEHOLDER_IMAGE =
  "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=300&h=200&fit=crop"

export function publicOrderToLite(o: PublicOrder): OrderLite {
  const status = mapStatus(o.status)
  const mode = mapType(o.type)

  // Place identity — prefer embedded tenant, fall back to id only
  const tenant = o.tenant
  const placeId   = tenant?.slug ?? tenant?.id ?? o.tenantId ?? "unknown"
  const placeName = tenant?.name ?? "Vendor"
  const placeImage =
    tenant?.coverImage ??
    tenant?.logo ??
    o.items[0]?.product?.images?.[0] ??
    PLACEHOLDER_IMAGE

  // Item summary
  const firstItem = o.items[0]
  const firstName = firstItem?.productName ?? firstItem?.product?.name ?? "Item"
  const others = o.items.length - 1
  const itemSummary =
    o.items.length === 0
      ? "No items"
      : others > 0
        ? `${firstName} & ${others} more`
        : firstName
  const itemCount = o.items.reduce((sum, it) => sum + it.quantity, 0)

  // ETA — only for active orders, formatted as "12 min"
  let eta: string | undefined
  let statusLabel: string | undefined
  if (status === "active") {
    statusLabel = friendlyStatus(o.status)
    if (o.estimatedReady) {
      const minutes = Math.max(
        0,
        Math.round(
          (new Date(o.estimatedReady).getTime() - Date.now()) / 60000,
        ),
      )
      if (minutes > 0) eta = `${minutes} min`
    }
  }

  return {
    id: o.id,
    orderNumber: o.orderNumber,
    placeId,
    placeName,
    placeImage,
    mode,
    status,
    placedAt: formatPlacedAt(o.createdAt),
    itemSummary,
    itemCount,
    total: Number(o.total) || 0,
    statusLabel,
    eta,
  }
}

function mapType(type: string): FulfillmentMode {
  switch (type) {
    case "DINE_IN":
      return "dine-in"
    case "TAKEAWAY":
    default:
      return "takeaway"
  }
}

function mapStatus(status: string): OrderStatus {
  if (status === "CANCELLED") return "cancelled"
  if (status === "COMPLETED") return "completed"
  return "active"
}

function friendlyStatus(raw: string): string {
  switch (raw) {
    case "PENDING":
      return "Placed"
    case "CONFIRMED":
      return "Confirmed"
    case "PREPARING":
      return "Cooking"
    case "READY":
      return "Ready"
    default:
      return "In progress"
  }
}

function formatPlacedAt(iso: string): string {
  const d = new Date(iso)
  const now = new Date()
  const sameDay = d.toDateString() === now.toDateString()
  const yesterday = new Date(now)
  yesterday.setDate(now.getDate() - 1)
  const isYesterday = d.toDateString() === yesterday.toDateString()

  const time = d.toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit",
  })

  if (sameDay) return `Today · ${time}`
  if (isYesterday) return `Yesterday · ${time}`

  const dateStr = d.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  })
  return `${dateStr} · ${time}`
}
