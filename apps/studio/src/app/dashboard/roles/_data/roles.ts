export interface Permission {
  id: string;
  label: string;
  description: string;
  category: "tenants" | "users" | "orders" | "products" | "subscriptions" | "transactions" | "marketing" | "system";
}

export interface Role {
  id: string;
  name: string;
  slug: string;
  description: string;
  type: "platform" | "tenant";
  level: number;
  memberCount: number;
  permissions: string[];
  isSystem: boolean;
  createdAt: string;
  updatedAt: string;
}

export const permissions: Permission[] = [
  // Tenants
  { id: "tenants.view", label: "View Tenants", description: "View tenant list and details", category: "tenants" },
  { id: "tenants.create", label: "Create Tenants", description: "Create new tenant accounts", category: "tenants" },
  { id: "tenants.edit", label: "Edit Tenants", description: "Modify tenant settings and details", category: "tenants" },
  { id: "tenants.delete", label: "Delete Tenants", description: "Permanently delete tenant accounts", category: "tenants" },
  { id: "tenants.suspend", label: "Suspend Tenants", description: "Suspend or activate tenant accounts", category: "tenants" },
  { id: "tenants.impersonate", label: "Impersonate", description: "Log in as a tenant owner", category: "tenants" },
  // Users
  { id: "users.view", label: "View Users", description: "View user list and profiles", category: "users" },
  { id: "users.create", label: "Invite Users", description: "Invite new users to the platform", category: "users" },
  { id: "users.edit", label: "Edit Users", description: "Modify user profiles and roles", category: "users" },
  { id: "users.delete", label: "Delete Users", description: "Permanently delete user accounts", category: "users" },
  { id: "users.suspend", label: "Suspend Users", description: "Suspend or activate user accounts", category: "users" },
  // Orders
  { id: "orders.view", label: "View Orders", description: "View all orders across tenants", category: "orders" },
  { id: "orders.manage", label: "Manage Orders", description: "Update order status and details", category: "orders" },
  { id: "orders.cancel", label: "Cancel Orders", description: "Cancel orders and process refunds", category: "orders" },
  // Products
  { id: "products.view", label: "View Products", description: "View products and ingredients", category: "products" },
  { id: "products.manage", label: "Manage Products", description: "Create, edit, delete products", category: "products" },
  // Subscriptions
  { id: "subscriptions.view", label: "View Subscriptions", description: "View subscription details", category: "subscriptions" },
  { id: "subscriptions.manage", label: "Manage Subscriptions", description: "Change plans, cancel subscriptions", category: "subscriptions" },
  // Transactions
  { id: "transactions.view", label: "View Transactions", description: "View all financial transactions", category: "transactions" },
  { id: "transactions.refund", label: "Process Refunds", description: "Initiate and process refunds", category: "transactions" },
  { id: "transactions.export", label: "Export Transactions", description: "Export transaction data", category: "transactions" },
  // Marketing
  { id: "marketing.view", label: "View Campaigns", description: "View marketing campaigns", category: "marketing" },
  { id: "marketing.manage", label: "Manage Campaigns", description: "Create, edit, delete campaigns", category: "marketing" },
  // System
  { id: "system.audit_logs", label: "View Audit Logs", description: "Access audit trail", category: "system" },
  { id: "system.analytics", label: "View Analytics", description: "Access platform analytics", category: "system" },
  { id: "system.settings", label: "Manage Settings", description: "Modify platform settings", category: "system" },
  { id: "system.roles", label: "Manage Roles", description: "Create and modify roles", category: "system" },
  { id: "system.notifications", label: "Manage Notifications", description: "Configure notification settings", category: "system" },
];

export const roles: Role[] = [
  {
    id: "role_001",
    name: "Super Admin",
    slug: "super_admin",
    description: "Full access to all platform features. Can manage roles, settings, and all system-level operations.",
    type: "platform",
    level: 0,
    memberCount: 2,
    permissions: permissions.map((p) => p.id),
    isSystem: true,
    createdAt: "Aug 2023",
    updatedAt: "Apr 2026",
  },
  {
    id: "role_002",
    name: "Admin",
    slug: "admin",
    description: "Manage tenants, users, orders, and view analytics. Cannot modify system settings or roles.",
    type: "platform",
    level: 1,
    memberCount: 5,
    permissions: [
      "tenants.view", "tenants.create", "tenants.edit", "tenants.suspend",
      "users.view", "users.create", "users.edit", "users.suspend",
      "orders.view", "orders.manage", "orders.cancel",
      "products.view", "products.manage",
      "subscriptions.view", "subscriptions.manage",
      "transactions.view", "transactions.refund", "transactions.export",
      "marketing.view", "marketing.manage",
      "system.audit_logs", "system.analytics", "system.notifications",
    ],
    isSystem: true,
    createdAt: "Aug 2023",
    updatedAt: "Mar 2026",
  },
  {
    id: "role_003",
    name: "Support Agent",
    slug: "support_agent",
    description: "Handle support tickets, view tenant and user details, manage orders. No access to financial data or settings.",
    type: "platform",
    level: 2,
    memberCount: 8,
    permissions: [
      "tenants.view",
      "users.view",
      "orders.view", "orders.manage",
      "products.view",
      "subscriptions.view",
      "system.audit_logs",
    ],
    isSystem: true,
    createdAt: "Jan 2024",
    updatedAt: "Feb 2026",
  },
  {
    id: "role_004",
    name: "Finance Manager",
    slug: "finance_manager",
    description: "Full access to financial data including transactions, subscriptions, and billing. Limited access to other features.",
    type: "platform",
    level: 2,
    memberCount: 3,
    permissions: [
      "tenants.view",
      "users.view",
      "subscriptions.view", "subscriptions.manage",
      "transactions.view", "transactions.refund", "transactions.export",
      "system.analytics",
    ],
    isSystem: false,
    createdAt: "Jun 2025",
    updatedAt: "Apr 2026",
  },
  {
    id: "role_005",
    name: "Marketing Manager",
    slug: "marketing_manager",
    description: "Manage marketing campaigns, view analytics and tenant information. No access to user management or financial operations.",
    type: "platform",
    level: 2,
    memberCount: 2,
    permissions: [
      "tenants.view",
      "marketing.view", "marketing.manage",
      "system.analytics",
    ],
    isSystem: false,
    createdAt: "Sep 2025",
    updatedAt: "Mar 2026",
  },
  {
    id: "role_006",
    name: "Viewer",
    slug: "viewer",
    description: "Read-only access to all platform data. Cannot create, edit, or delete anything.",
    type: "platform",
    level: 3,
    memberCount: 4,
    permissions: [
      "tenants.view",
      "users.view",
      "orders.view",
      "products.view",
      "subscriptions.view",
      "transactions.view",
      "marketing.view",
      "system.audit_logs", "system.analytics",
    ],
    isSystem: true,
    createdAt: "Aug 2023",
    updatedAt: "Jan 2026",
  },
];

export const categoryLabels: Record<string, string> = {
  tenants: "Tenants",
  users: "Users",
  orders: "Orders",
  products: "Products",
  subscriptions: "Subscriptions",
  transactions: "Transactions",
  marketing: "Marketing",
  system: "System",
};

export const categoryIcons: Record<string, string> = {
  tenants: "Building2",
  users: "Users",
  orders: "ShoppingCart",
  products: "Package",
  subscriptions: "CreditCard",
  transactions: "ArrowLeftRight",
  marketing: "Megaphone",
  system: "Settings",
};