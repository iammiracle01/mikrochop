
export const OTP_CONFIG = {
  /** Time in seconds before OTP expires */
  EXPIRY_SECONDS: 600,
  /** Max wrong attempts before OTP is invalidated */
  MAX_ATTEMPTS: 5,
  /** Number of digits in the OTP code */
  CODE_LENGTH: 6,
} as const;


export const RATE_LIMITS = {
  OTP_SEND: { windowSeconds: 600, max: 3 },
  OTP_VERIFY: { windowSeconds: 600, max: 5 },
  API_GLOBAL: { windowSeconds: 60, max: 100 },
} as const;

// Cooldown between OTP requests (seconds)
export const OTP_COOLDOWN_SECONDS = 60;