// Type definition only — data comes from the API via useTransactions()
export interface Transaction {
  id:            string;
  reference:     string;
  tenantId:      string;
  tenantName:    string;
  tenantSlug:    string;
  customerId:    string;
  customerName:  string;
  customerEmail: string;
  orderId:       string | null;
  orderNumber:   string | null;
  type:          "payment" | "refund" | "payout" | "fee" | "adjustment";
  direction:     "inflow" | "outflow";
  amount:        string;
  amountNum:     number;
  currency:      string;
  method:        "card" | "transfer" | "cash" | "wallet" | "platform";
  provider:      string;
  providerRef:   string;
  status:        "completed" | "pending" | "failed" | "reversed";
  date:          string;
  dateISO:       string;
  time:          string;
}
