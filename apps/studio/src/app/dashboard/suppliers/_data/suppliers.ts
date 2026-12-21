export interface Supplier {
  id: string;
  name: string;
  contactPerson: string;
  email: string;
  phone: string;
  address: string;
  // Tenants served
  tenantIds: string[];
  tenantNames: string[];
  // Products
  productsSupplied: string[];
  totalProducts: number;
  // Financial
  totalOrders: number;
  totalSpent: string;
  totalSpentNum: number;
  avgLeadTime: string;
  // Status
  status: "active" | "inactive" | "pending";
  rating: number;
  city?: string;
  state?: string;
  // Dates
  lastOrder: string;
  createdAt: string;
  createdDate: string;
}

export const suppliers: Supplier[] = [
  {
    id: "sup_001", name: "Olam Nigeria", contactPerson: "Ahmed Bello", email: "ahmed@olam.ng", phone: "+234 801 100 1001",
    address: "12 Industrial Avenue", city: "Lagos", state: "Lagos",
    tenantIds: ["1", "10"], tenantNames: ["Mama Put Express", "The Food Court"],
    productsSupplied: ["Long Grain Rice", "Basmati Rice", "Spaghetti"], totalProducts: 3,
    totalOrders: 48, totalSpent: "₦2.8M", totalSpentNum: 2800000, avgLeadTime: "2 days",
    status: "active", rating: 4.8,
    lastOrder: "Today", createdAt: "Jun 2025", createdDate: "2025-06-20",
  },
  {
    id: "sup_002", name: "Abuja Meat Market", contactPerson: "Musa Abdullahi", email: "musa@abujameat.com", phone: "+234 802 200 2002",
    address: "Block 4, Wuse Market", city: "Abuja", state: "FCT",
    tenantIds: ["2"], tenantNames: ["Suya Republic"],
    productsSupplied: ["Beef", "Ram Meat", "Chicken"], totalProducts: 3,
    totalOrders: 92, totalSpent: "₦4.5M", totalSpentNum: 4500000, avgLeadTime: "1 day",
    status: "active", rating: 4.6,
    lastOrder: "Today", createdAt: "Nov 2023", createdDate: "2023-11-10",
  },
  {
    id: "sup_003", name: "Eastern Palm Co.", contactPerson: "Chukwu Eze", email: "chukwu@easternpalm.ng", phone: "+234 803 300 3003",
    address: "5 Market Road", city: "Enugu", state: "Enugu",
    tenantIds: ["7", "5"], tenantNames: ["Buka Central", "Amala Zone"],
    productsSupplied: ["Palm Oil", "Groundnut Oil"], totalProducts: 2,
    totalOrders: 24, totalSpent: "₦680K", totalSpentNum: 680000, avgLeadTime: "3 days",
    status: "active", rating: 4.2,
    lastOrder: "1 week ago", createdAt: "Apr 2026", createdDate: "2026-04-15",
  },
  {
    id: "sup_004", name: "Mile 12 Market", contactPerson: "Kunle Ogun", email: "kunle@mile12.ng", phone: "+234 804 400 4004",
    address: "Stall 234, Mile 12", city: "Lagos", state: "Lagos",
    tenantIds: ["6", "4", "1"], tenantNames: ["Eko Street Food", "Pepper Dem Grill", "Mama Put Express"],
    productsSupplied: ["Plantain", "Scotch Bonnet Pepper", "Tomatoes", "Onions"], totalProducts: 4,
    totalOrders: 156, totalSpent: "₦3.2M", totalSpentNum: 3200000, avgLeadTime: "Same day",
    status: "active", rating: 4.4,
    lastOrder: "Yesterday", createdAt: "Sep 2023", createdDate: "2023-09-10",
  },
  {
    id: "sup_005", name: "Lagos Fish Market", contactPerson: "Bade Akinwale", email: "bade@lagosfish.ng", phone: "+234 805 500 5005",
    address: "Makoko Waterfront", city: "Lagos", state: "Lagos",
    tenantIds: ["6", "10"], tenantNames: ["Eko Street Food", "The Food Court"],
    productsSupplied: ["Catfish", "Tilapia", "Shrimp", "Crab"], totalProducts: 4,
    totalOrders: 67, totalSpent: "₦1.9M", totalSpentNum: 1900000, avgLeadTime: "Same day",
    status: "active", rating: 4.0,
    lastOrder: "3 days ago", createdAt: "Jan 2024", createdDate: "2024-01-15",
  },
  {
    id: "sup_006", name: "Obasanjo Farms", contactPerson: "Femi Adeyinka", email: "femi@obasanjofarms.ng", phone: "+234 806 600 6006",
    address: "Otta Farm Estate", city: "Otta", state: "Ogun",
    tenantIds: ["1", "4", "7"], tenantNames: ["Mama Put Express", "Pepper Dem Grill", "Buka Central"],
    productsSupplied: ["Chicken", "Eggs", "Turkey"], totalProducts: 3,
    totalOrders: 84, totalSpent: "₦3.8M", totalSpentNum: 3800000, avgLeadTime: "1 day",
    status: "active", rating: 4.7,
    lastOrder: "5 days ago", createdAt: "Jun 2025", createdDate: "2025-06-25",
  },
  {
    id: "sup_007", name: "Kano Spice Traders", contactPerson: "Sani Garba", email: "sani@kanospice.ng", phone: "+234 807 700 7007",
    address: "Kurmi Market", city: "Kano", state: "Kano",
    tenantIds: ["2", "9"], tenantNames: ["Suya Republic", "Naija Bites"],
    productsSupplied: ["Suya Spice", "Curry Powder", "Thyme", "Cameroon Pepper"], totalProducts: 4,
    totalOrders: 36, totalSpent: "₦890K", totalSpentNum: 890000, avgLeadTime: "4 days",
    status: "active", rating: 4.5,
    lastOrder: "Today", createdAt: "Nov 2023", createdDate: "2023-11-12",
  },
  {
    id: "sup_008", name: "Dangote Foods", contactPerson: "Hauwa Ibrahim", email: "hauwa@dangotefoods.ng", phone: "+234 808 800 8008",
    address: "Dangote Complex, Ikoyi", city: "Lagos", state: "Lagos",
    tenantIds: ["4", "1", "10", "6"], tenantNames: ["Pepper Dem Grill", "Mama Put Express", "The Food Court", "Eko Street Food"],
    productsSupplied: ["Tomato Paste", "Sugar", "Flour", "Salt"], totalProducts: 4,
    totalOrders: 120, totalSpent: "₦5.1M", totalSpentNum: 5100000, avgLeadTime: "2 days",
    status: "active", rating: 4.9,
    lastOrder: "Yesterday", createdAt: "Aug 2023", createdDate: "2023-08-20",
  },
  {
    id: "sup_009", name: "Oyo Farms", contactPerson: "Adewale Oyo", email: "adewale@oyofarms.ng", phone: "+234 809 900 9009",
    address: "Farm Settlement, Iseyin", city: "Iseyin", state: "Oyo",
    tenantIds: ["5"], tenantNames: ["Amala Zone"],
    productsSupplied: ["Yam Flour", "Cassava Flour"], totalProducts: 2,
    totalOrders: 18, totalSpent: "₦320K", totalSpentNum: 320000, avgLeadTime: "3 days",
    status: "inactive", rating: 3.5,
    lastOrder: "1 week ago", createdAt: "Dec 2025", createdDate: "2025-12-10",
  },
];