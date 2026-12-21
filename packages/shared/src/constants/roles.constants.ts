// Platform-level roles
export const PLATFORM_ROLES = {
    USER: 'USER',
    ADMIN: 'ADMIN',
} as const;

// Tenant-level roles
export const TENANT_ROLES = {
    OWNER: 'OWNER',
    ADMIN: 'ADMIN',
    MANAGER: 'MANAGER',
    STAFF: 'STAFF',
} as const;

// What each tenant role can do
export const TENANT_PERMISSIONS = {
    OWNER: [
        'manage_billing',
        'delete_tenant',
        'transfer_ownership',
        'invite_admin',
        'invite_manager',
        'invite_staff',
        'manage_settings',
        'manage_products',
        'manage_orders',
        'manage_inventory',
        'manage_staff',
        'view_analytics',
        'manage_tables',
        'manage_reservations',
    ],
    ADMIN: [
        'invite_manager',
        'invite_staff',
        'manage_settings',
        'manage_products',
        'manage_orders',
        'manage_inventory',
        'manage_staff',
        'view_analytics',
        'manage_tables',
        'manage_reservations',
    ],
    MANAGER: [
        'invite_staff',
        'manage_products',
        'manage_orders',
        'manage_inventory',
        'manage_staff',
        'view_analytics',
        'manage_tables',
        'manage_reservations',
    ],
    STAFF: [
        'view_orders',
        'update_order_status',
        'view_products',
    ],
} as const;

export type TenantRole = keyof typeof TENANT_ROLES;
export type TenantPermission = (typeof TENANT_PERMISSIONS)[TenantRole][number];

export function hasPermission(role: TenantRole, permission: string): boolean {
    return (TENANT_PERMISSIONS[role] as readonly string[]).includes(permission);
}

export function canInviteRole(inviterRole: TenantRole, targetRole: TenantRole): boolean {
    const hierarchy: Record<TenantRole, number> = {
        OWNER: 4,
        ADMIN: 3,
        MANAGER: 2,
        STAFF: 1,
    };
    return hierarchy[inviterRole] > hierarchy[targetRole];
}