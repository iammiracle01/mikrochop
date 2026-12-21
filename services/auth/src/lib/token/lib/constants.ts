export const TOKEN_CONFIG = {
  ACCESS_EXPIRY: '15m',
  REFRESH_EXPIRY: '7d',
  REFRESH_EXPIRY_MS: 7 * 24 * 60 * 60 * 1000,
  INVITE_EXPIRY_MS: 48 * 60 * 60 * 1000,
  REVIEW_WINDOW_DAYS: 14,
} as const;



export const RATE_LIMITS = {
  LOGIN: { windowSeconds: 300, max: 5 },
  API_GLOBAL: { windowSeconds: 60, max: 100 },
} as const;


