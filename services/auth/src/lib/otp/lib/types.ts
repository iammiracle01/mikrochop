export type OtpType =
  | 'email-verification'
  | 'phone-verification'
  | 'password-reset'
  | 'info-update'
  | 'phone-login';


export interface StoredOtp {
  hashedCode: string;
  attempts: number;
  createdAt: number;
}

export interface RateLimitResult {
  allowed: boolean;
  retryAfter?: number;
}

export interface OtpVerifyResult {
  valid: boolean;
  expired:  boolean;
  error?: string;
}

export interface OtpCooldownResult {
  allowed: boolean;
  waitSeconds?: number;
}