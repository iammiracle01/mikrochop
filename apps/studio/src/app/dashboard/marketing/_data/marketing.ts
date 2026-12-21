export interface Campaign {
  id: string;
  name: string;
  description: string;
  type: "discount" | "coupon" | "banner" | "push_notification" | "email" | "referral";
  scope: "platform" | "tenant";
  tenantId: string | null;
  tenantName: string | null;
  status: "active" | "scheduled" | "ended" | "draft" | "paused";
  // Discount details
  discountType: "percentage" | "fixed" | "free_delivery" | "buy_x_get_y" | null;
  discountValue: string | null;
  code: string | null;
  // Performance
  impressions: number;
  clicks: number;
  conversions: number;
  revenue: string;
  revenueNum: number;
  // Dates
  startDate: string;
  startDateISO: string;
  endDate: string;
  endDateISO: string;
  createdAt: string;
  createdDate: string;
}

export const campaigns: Campaign[] = [
  {
    id: "camp_001", name: "Ramadan Special 20% Off",
    description: "Platform-wide 20% discount on all orders during Ramadan",
    type: "discount", scope: "platform", tenantId: null, tenantName: null,
    status: "active", discountType: "percentage", discountValue: "20%", code: "RAMADAN20",
    impressions: 45200, clicks: 8340, conversions: 2100, revenue: "₦3.2M", revenueNum: 3200000,
    startDate: "Apr 1, 2026", startDateISO: "2026-04-01",
    endDate: "Apr 30, 2026", endDateISO: "2026-04-30",
    createdAt: "Mar 25, 2026", createdDate: "2026-03-25",
  },
  {
    id: "camp_002", name: "New User Welcome Bonus",
    description: "₦500 off first order for new signups",
    type: "coupon", scope: "platform", tenantId: null, tenantName: null,
    status: "active", discountType: "fixed", discountValue: "₦500", code: "WELCOME500",
    impressions: 12800, clicks: 4200, conversions: 890, revenue: "₦1.8M", revenueNum: 1800000,
    startDate: "Jan 1, 2026", startDateISO: "2026-01-01",
    endDate: "Dec 31, 2026", endDateISO: "2026-12-31",
    createdAt: "Dec 20, 2025", createdDate: "2025-12-20",
  },
  {
    id: "camp_003", name: "Suya Republic - Weekend Special",
    description: "Buy 2 Suya Platters, get 1 free every weekend",
    type: "discount", scope: "tenant", tenantId: "2", tenantName: "Suya Republic",
    status: "active", discountType: "buy_x_get_y", discountValue: "Buy 2 Get 1", code: null,
    impressions: 8900, clicks: 2100, conversions: 560, revenue: "₦890K", revenueNum: 890000,
    startDate: "Apr 5, 2026", startDateISO: "2026-04-05",
    endDate: "May 31, 2026", endDateISO: "2026-05-31",
    createdAt: "Apr 3, 2026", createdDate: "2026-04-03",
  },
  {
    id: "camp_004", name: "Free Delivery Week",
    description: "Free delivery on all orders above ₦2,000 across the platform",
    type: "discount", scope: "platform", tenantId: null, tenantName: null,
    status: "scheduled", discountType: "free_delivery", discountValue: "Free Delivery", code: "FREEDELIVERY",
    impressions: 0, clicks: 0, conversions: 0, revenue: "₦0", revenueNum: 0,
    startDate: "May 1, 2026", startDateISO: "2026-05-01",
    endDate: "May 7, 2026", endDateISO: "2026-05-07",
    createdAt: "Apr 20, 2026", createdDate: "2026-04-20",
  },
  {
    id: "camp_005", name: "Easter Feast Banner",
    description: "Homepage banner promoting Easter menu specials",
    type: "banner", scope: "platform", tenantId: null, tenantName: null,
    status: "ended", discountType: null, discountValue: null, code: null,
    impressions: 67000, clicks: 12400, conversions: 3200, revenue: "₦5.6M", revenueNum: 5600000,
    startDate: "Mar 28, 2026", startDateISO: "2026-03-28",
    endDate: "Apr 5, 2026", endDateISO: "2026-04-05",
    createdAt: "Mar 20, 2026", createdDate: "2026-03-20",
  },
  {
    id: "camp_006", name: "Mama Put Express - Loyalty Push",
    description: "Push notification to returning customers with 15% off",
    type: "push_notification", scope: "tenant", tenantId: "1", tenantName: "Mama Put Express",
    status: "active", discountType: "percentage", discountValue: "15%", code: "MAMAPUTVIP",
    impressions: 3400, clicks: 890, conversions: 210, revenue: "₦420K", revenueNum: 420000,
    startDate: "Apr 15, 2026", startDateISO: "2026-04-15",
    endDate: "May 15, 2026", endDateISO: "2026-05-15",
    createdAt: "Apr 12, 2026", createdDate: "2026-04-12",
  },
  {
    id: "camp_007", name: "Refer a Friend Program",
    description: "Both referrer and referee get ₦300 off their next order",
    type: "referral", scope: "platform", tenantId: null, tenantName: null,
    status: "active", discountType: "fixed", discountValue: "₦300 each", code: null,
    impressions: 9200, clicks: 3100, conversions: 780, revenue: "₦1.2M", revenueNum: 1200000,
    startDate: "Feb 1, 2026", startDateISO: "2026-02-01",
    endDate: "Jul 31, 2026", endDateISO: "2026-07-31",
    createdAt: "Jan 28, 2026", createdDate: "2026-01-28",
  },
  {
    id: "camp_008", name: "Eko Street Food - Launch Email",
    description: "Email blast announcing new menu items and free delivery",
    type: "email", scope: "tenant", tenantId: "6", tenantName: "Eko Street Food",
    status: "ended", discountType: "free_delivery", discountValue: "Free Delivery", code: "EKOLAUNCH",
    impressions: 5600, clicks: 1800, conversions: 420, revenue: "₦680K", revenueNum: 680000,
    startDate: "Mar 1, 2026", startDateISO: "2026-03-01",
    endDate: "Mar 15, 2026", endDateISO: "2026-03-15",
    createdAt: "Feb 25, 2026", createdDate: "2026-02-25",
  },
  {
    id: "camp_009", name: "The Food Court - VIP Night",
    description: "Exclusive 25% off for premium members on Friday nights",
    type: "coupon", scope: "tenant", tenantId: "10", tenantName: "The Food Court",
    status: "paused", discountType: "percentage", discountValue: "25%", code: "VIPNIGHT25",
    impressions: 2200, clicks: 680, conversions: 145, revenue: "₦310K", revenueNum: 310000,
    startDate: "Apr 1, 2026", startDateISO: "2026-04-01",
    endDate: "Jun 30, 2026", endDateISO: "2026-06-30",
    createdAt: "Mar 28, 2026", createdDate: "2026-03-28",
  },
  {
    id: "camp_010", name: "Mother's Day Special",
    description: "Platform-wide 10% off + free dessert for orders on Mother's Day",
    type: "discount", scope: "platform", tenantId: null, tenantName: null,
    status: "draft", discountType: "percentage", discountValue: "10%", code: "MOM2026",
    impressions: 0, clicks: 0, conversions: 0, revenue: "₦0", revenueNum: 0,
    startDate: "May 11, 2026", startDateISO: "2026-05-11",
    endDate: "May 11, 2026", endDateISO: "2026-05-11",
    createdAt: "Apr 24, 2026", createdDate: "2026-04-24",
  },
  {
    id: "camp_011", name: "Pepper Dem Grill - Spice Challenge",
    description: "Complete the spice challenge and win a free meal",
    type: "banner", scope: "tenant", tenantId: "4", tenantName: "Pepper Dem Grill",
    status: "active", discountType: null, discountValue: null, code: null,
    impressions: 6700, clicks: 2300, conversions: 890, revenue: "₦1.4M", revenueNum: 1400000,
    startDate: "Apr 10, 2026", startDateISO: "2026-04-10",
    endDate: "May 10, 2026", endDateISO: "2026-05-10",
    createdAt: "Apr 8, 2026", createdDate: "2026-04-08",
  },
  {
    id: "camp_012", name: "Valentine's Day Dinner for Two",
    description: "Special dinner package at 30% off for couples",
    type: "discount", scope: "platform", tenantId: null, tenantName: null,
    status: "ended", discountType: "percentage", discountValue: "30%", code: "LOVE2026",
    impressions: 34000, clicks: 8900, conversions: 2400, revenue: "₦4.8M", revenueNum: 4800000,
    startDate: "Feb 12, 2026", startDateISO: "2026-02-12",
    endDate: "Feb 15, 2026", endDateISO: "2026-02-15",
    createdAt: "Feb 5, 2026", createdDate: "2026-02-05",
  },
];