export interface Product {
  id: string;
  name: string;
  category: string;
  tenantId: string;
  tenantName: string;
  price: string;
  priceNum: number;
  currency: string;
  status: "available" | "out_of_stock" | "hidden" | "draft";
  stockType: "unlimited" | "tracked";
  stock: number | null;
  lowStockThreshold: number | null;
  totalOrders: number;
  rating: number;
  reviewCount: number;
  createdAt: string;
  createdDate: string;
  updatedAt: string;
}

export interface Category {
  id: string;
  name: string;
  description: string;
  status: "active" | "hidden";
  tenantId: string;
  tenantName: string;
  productCount: number;
  sortOrder: number;
  createdAt: string;
}

export interface Ingredient {
  id: string;
  name: string;
  unit: string;
  tenantId: string;
  tenantName: string;
  currentStock: number;
  minStock: number;
  costPerUnit: string;
  costPerUnitNum: number;
  currency: string;
  supplier: string;
  status: "in_stock" | "low_stock" | "out_of_stock";
  lastRestocked: string;
  lastRestockedDate: string;
}

