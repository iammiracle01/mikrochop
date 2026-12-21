import type { FulfillmentMode } from "../place-card"

export type OrderStatus = "active" | "completed" | "cancelled"

export interface OrderLite {
  id: string
  orderNumber?: string
  placeId: string
  placeName: string
  placeImage: string
  mode: FulfillmentMode
  status: OrderStatus
  /** Human-readable date/time, e.g. "Today · 12:30 PM" or "May 24 · 7:15 PM" */
  placedAt: string
  /** Compact item summary text, e.g. "Jollof Rice & 2 more" */
  itemSummary: string
  itemCount: number
  total: number
  /** Current status step (for active orders) */
  statusLabel?: string
  /** When the order is expected to be ready/delivered (active only) */
  eta?: string
}

// Sample data — replace with real API in production
export const allOrders: OrderLite[] = [
  {
    id: "MKR-AB12CD",
    placeId: "mama-put",
    placeName: "Mama Put Kitchen",
    placeImage: "https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=400&h=300&fit=crop",
    mode: "takeaway",
    status: "active",
    placedAt: "Today · 12:30 PM",
    itemSummary: "Jollof Rice with Chicken · Grilled Fish & Plantain",
    itemCount: 2,
    total: 9000,
    statusLabel: "Almost ready",
    eta: "12:45 PM",
  },
  {
    id: "MKR-9KZ4M2",
    placeId: "brew-haven",
    placeName: "Brew Haven",
    placeImage: "https://images.unsplash.com/photo-1453614512568-c4024d13c247?w=400&h=300&fit=crop",
    mode: "takeaway",
    status: "active",
    placedAt: "Today · 11:50 AM",
    itemSummary: "Flat white · Almond croissant",
    itemCount: 2,
    total: 4800,
    statusLabel: "Waiting for you",
    eta: "12:15 PM",
  },
  {
    id: "MKR-7XY1RQ",
    placeId: "skyline-bar",
    placeName: "Skyline Bar & Lounge",
    placeImage: "https://images.unsplash.com/photo-1543007630-9710e4a00a20?w=400&h=300&fit=crop",
    mode: "dine-in",
    status: "completed",
    placedAt: "Yesterday · 8:15 PM",
    itemSummary: "Negroni × 2 · Truffle fries · Burrata",
    itemCount: 4,
    total: 18500,
  },
  {
    id: "MKR-3PJ8DV",
    placeId: "suya-express",
    placeName: "Suya Express",
    placeImage: "https://images.unsplash.com/photo-1544025162-d76978e5de16?w=400&h=300&fit=crop",
    mode: "takeaway",
    status: "completed",
    placedAt: "May 28 · 7:45 PM",
    itemSummary: "Suya Platter · Asun · 2 soft drinks",
    itemCount: 4,
    total: 12300,
  },
  {
    id: "MKR-6QM5LE",
    placeId: "pizzeria-roma",
    placeName: "Pizzeria Roma",
    placeImage: "https://images.unsplash.com/photo-1513104890138-7c749659a591?w=400&h=300&fit=crop",
    mode: "takeaway",
    status: "completed",
    placedAt: "May 25 · 1:00 PM",
    itemSummary: "Margherita · Carbonara · Tiramisu",
    itemCount: 3,
    total: 15750,
  },
  {
    id: "MKR-2WN9TK",
    placeId: "green-table",
    placeName: "The Green Table",
    placeImage: "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400&h=300&fit=crop",
    mode: "dine-in",
    status: "completed",
    placedAt: "May 22 · 12:30 PM",
    itemSummary: "Power Salad Bowl · Smoothie",
    itemCount: 2,
    total: 5500,
  },
  {
    id: "MKR-0HF4XB",
    placeId: "burger-bros",
    placeName: "Burger Bros",
    placeImage: "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=400&h=300&fit=crop",
    mode: "takeaway",
    status: "cancelled",
    placedAt: "May 18 · 9:20 PM",
    itemSummary: "Double cheeseburger · Fries",
    itemCount: 2,
    total: 6800,
  },
]
