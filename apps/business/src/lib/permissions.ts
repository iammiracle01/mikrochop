/**
 * Role-based permission matrix for the business dashboard.
 *
 * Roles ranked highest → lowest:
 *   OWNER > ADMIN > MANAGER > CASHIER > KITCHEN > STAFF
 *
 * Each permission key maps to the minimum role required to perform it.
 * Use `usePermission(key)` in components, `canDo(role, key)` in utilities.
 */

export type TenantRole =
  | 'OWNER'
  | 'ADMIN'
  | 'MANAGER'
  | 'CASHIER'
  | 'KITCHEN'
  | 'STAFF';

// Ordered from most to least privileged
const ROLE_RANK: Record<TenantRole, number> = {
  OWNER:   6,
  ADMIN:   5,
  MANAGER: 4,
  CASHIER: 3,
  KITCHEN: 2,
  STAFF:   1,
};

/**
 * For each permission key, the minimum role rank required.
 * Any role at or above the rank can perform the action.
 */
const PERMISSION_FLOOR: Record<string, number> = {
  // ── Analytics ──────────────────────────────────────────────────────────────
  'analytics.view':           ROLE_RANK.MANAGER,  // managers+

  // ── Orders ─────────────────────────────────────────────────────────────────
  'orders.view':              ROLE_RANK.STAFF,     // everyone
  'orders.update_status':     ROLE_RANK.CASHIER,   // cashiers+
  'orders.cancel':            ROLE_RANK.MANAGER,   // managers+
  'orders.refund':            ROLE_RANK.ADMIN,     // admins+

  // ── Menu & Catalog ─────────────────────────────────────────────────────────
  'menu.view':                ROLE_RANK.STAFF,
  'products.view':            ROLE_RANK.STAFF,
  'products.create':          ROLE_RANK.MANAGER,
  'products.edit':            ROLE_RANK.MANAGER,
  'products.delete':          ROLE_RANK.ADMIN,
  'products.toggle_status':   ROLE_RANK.MANAGER,
  'categories.view':          ROLE_RANK.STAFF,
  'categories.manage':        ROLE_RANK.MANAGER,

  // ── Inventory ──────────────────────────────────────────────────────────────
  'inventory.view':           ROLE_RANK.STAFF,
  'ingredients.view':         ROLE_RANK.STAFF,
  'ingredients.manage':       ROLE_RANK.MANAGER,
  'suppliers.view':           ROLE_RANK.MANAGER,
  'suppliers.manage':         ROLE_RANK.MANAGER,
  'movements.view':           ROLE_RANK.MANAGER,
  'movements.create':         ROLE_RANK.MANAGER,

  // ── Hospitality ────────────────────────────────────────────────────────────
  'tables.view':              ROLE_RANK.CASHIER,
  'tables.manage':            ROLE_RANK.MANAGER,
  'reservations.view':        ROLE_RANK.CASHIER,
  'reservations.manage':      ROLE_RANK.CASHIER,

  // ── Kitchen ────────────────────────────────────────────────────────────────
  'kitchen.view':             ROLE_RANK.KITCHEN,  // kitchen+

  // ── People ─────────────────────────────────────────────────────────────────
  'customers.view':           ROLE_RANK.CASHIER,
  'customers.export':         ROLE_RANK.MANAGER,
  'team.view':                ROLE_RANK.MANAGER,
  'team.invite':              ROLE_RANK.ADMIN,
  'team.edit_role':           ROLE_RANK.ADMIN,
  'team.remove':              ROLE_RANK.ADMIN,
  'schedule.view':            ROLE_RANK.MANAGER,
  'schedule.manage':          ROLE_RANK.MANAGER,

  // ── Finance ────────────────────────────────────────────────────────────────
  'receipts.view':            ROLE_RANK.CASHIER,
  'expenses.view':            ROLE_RANK.MANAGER,
  'expenses.manage':          ROLE_RANK.MANAGER,
  'payments.view':            ROLE_RANK.MANAGER,

  // ── Feedback ───────────────────────────────────────────────────────────────
  'reviews.view':             ROLE_RANK.MANAGER,
  'reviews.reply':            ROLE_RANK.MANAGER,
  'messages.view':            ROLE_RANK.MANAGER,
  'messages.delete':          ROLE_RANK.ADMIN,

  // ── Settings ───────────────────────────────────────────────────────────────
  'settings.view':            ROLE_RANK.ADMIN,
  'settings.edit':            ROLE_RANK.ADMIN,
  'settings.billing':         ROLE_RANK.OWNER,
  'settings.danger':          ROLE_RANK.OWNER,   // delete business etc.
};

export type PermissionKey = keyof typeof PERMISSION_FLOOR;

/** Pure function — safe to use outside React */
export function canDo(role: TenantRole | string | null | undefined, key: string): boolean {
  if (!role) return false;
  const rank = ROLE_RANK[role as TenantRole] ?? 0;
  const floor = PERMISSION_FLOOR[key] ?? Infinity;
  return rank >= floor;
}

/**
 * Which sidebar sections / nav hrefs are visible for each role.
 * Keyed by the `key` field in `buildNavSections`.
 */
export const NAV_SECTION_PERMISSION: Record<string, string> = {
  // section key  →  permission key (any item in that section requires this)
  main:           'orders.view',       // dashboard — everyone
  terminals:      'orders.view',       // POS/kitchen/queue — everyone
  orders:         'orders.view',
  menu:           'menu.view',
  inventory:      'ingredients.view',
  hospitality:    'tables.view',
  people:         'team.view',
  finance:        'expenses.view',
  feedback:       'reviews.view',
  workspace:      'orders.view',       // settings page itself has an inner guard
};

/**
 * Per-item href overrides — for nav items that need a tighter rule
 * than the section default.
 */
export const NAV_ITEM_PERMISSION: Record<string, string> = {
  '/dashboard/analytics':   'analytics.view',
  '/dashboard/team':        'team.view',
  '/dashboard/schedule':    'schedule.view',
  '/dashboard/expenses':    'expenses.view',
  '/dashboard/payments':    'payments.view',
  '/dashboard/reviews':     'reviews.view',
  '/dashboard/messages':    'messages.view',
  '/dashboard/settings':    'settings.view',
  '/dashboard/movements':   'movements.view',
  '/dashboard/suppliers':   'suppliers.view',
  '/dashboard/customers':   'customers.view',
  '/dashboard/receipts':    'receipts.view',
};
