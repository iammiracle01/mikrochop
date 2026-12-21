// Type definition only — data comes from the API via useOrders()
export interface Order {
  id:             string;
  orderNumber:    string;
  tenantId:       string;
  tenantName:     string;
  tenantSlug:     string;
  customerId:     string;
  customerName:   string;
  customerEmail:  string;
  customerPhone:  string;
  type:           "dine_in" | "takeaway" | "delivery" | "pickup";
  status:         "pending" | "confirmed" | "preparing" | "ready" | "delivered" | "cancelled";
  paymentStatus:  "unpaid" | "paid" | "refunded" | "failed";
  paymentMethod:  "card" | "cash" | "transfer" | "wallet";
  subtotal:       string;
  subtotalNum:    number;
  deliveryFee:    string;
  deliveryFeeNum: number;
  total:          string;
  totalNum:       number;
  itemsCount:     number;
  tableNumber:    string | null;
  deliveryAddress:string | null;
  notes:          string | null;
  placedAt:       string;
  placedDate:     string;
  updatedAt:      string;
}
