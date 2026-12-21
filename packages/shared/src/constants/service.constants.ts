export const AUTH_SERVICE         = 'AUTH_SERVICE';
export const PLATFORM_SERVICE     = 'PLATFORM_SERVICE';
export const TENANT_SERVICE       = 'TENANT_SERVICE';
export const MEDIA_SERVICE        = 'MEDIA_SERVICE';

export const SERVICE_PORTS = {
    GATEWAY: parseInt(process.env['GATEWAY_PORT'] || '4000', 10),
    AUTH: parseInt(process.env['AUTH_SERVICE_PORT'] || '4001', 10),
    USER: parseInt(process.env['USER_SERVICE_PORT'] || '4002', 10),
    TENANT: parseInt(process.env['TENANT_SERVICE_PORT'] || '4003', 10),
    PRODUCT: parseInt(process.env['PRODUCT_SERVICE_PORT'] || '4004', 10),
  } as const;