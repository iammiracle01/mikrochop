export const CACHE_KEYS = {
    USER: (id: string) => `user:${id}`,
    TENANT: (id: string) => `tenant:${id}`,
    PRODUCT: (id: string) => `product:${id}`,
    PRODUCT_LIST: (tenantId: string, page: number) => `products:${tenantId}:${page}`,
    SESSION: (id: string) => `session:${id}`,
} as const;

export const CACHE_TTL = {
    SHORT: 60,
    MEDIUM: 300,
    LONG: 3600,
    DAY: 86400,
} as const;