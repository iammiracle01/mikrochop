// ─── Base response shapes ─────────────────────────────────────────────────────

export type ApiSuccess<T = void> = T extends void
  ? { status: 'SUCCESS' }
  : { status: 'SUCCESS'; data: T };

export type ApiError = {
  status: 'ERROR';
  code:   string;
  error:  string;
};

export type ApiResult<T = void> = ApiSuccess<T> | ApiError;

// ─── Error codes ──────────────────────────────────────────────────────────────
// Centralised so frontend can switch on them without string matching

export const AUTH_ERROR_CODES = {
  // Registration
  EMAIL_EXISTS:          'EMAIL_EXISTS',
  USERNAME_TAKEN:        'USERNAME_TAKEN',
  PHONE_EXISTS:          'PHONE_EXISTS',
  REGISTRATION_FAILED:   'REGISTRATION_FAILED',

  // Login
  INVALID_CREDENTIALS:   'INVALID_CREDENTIALS',
  ACCOUNT_BANNED:        'ACCOUNT_BANNED',
  ACCOUNT_SUSPENDED:     'ACCOUNT_SUSPENDED',
  EMAIL_NOT_VERIFIED:    'EMAIL_NOT_VERIFIED',
  RATE_LIMITED:          'RATE_LIMITED',

  // OTP / Verification
  OTP_INVALID:           'OTP_INVALID',
  OTP_EXPIRED:           'OTP_EXPIRED',
  TOO_MANY_ATTEMPTS:     'TOO_MANY_ATTEMPTS',
  COOLDOWN_ACTIVE:       'COOLDOWN_ACTIVE',
  PHONE_INVALID:         'PHONE_INVALID',

  // Password
  SAME_PASSWORD:         'SAME_PASSWORD',
  WRONG_PASSWORD:        'WRONG_PASSWORD',
  USER_NOT_FOUND:        'USER_NOT_FOUND',

  // OAuth
  PROVIDER_CONFLICT:     'PROVIDER_CONFLICT',
  OAUTH_CODE_INVALID:    'OAUTH_CODE_INVALID',

  // Token
  TOKEN_INVALID:         'TOKEN_INVALID',
  TOKEN_EXPIRED:         'TOKEN_EXPIRED',
  SESSION_NOT_FOUND:     'SESSION_NOT_FOUND',

  // Profile
  PHONE_IN_USE:          'PHONE_IN_USE',
  EMAIL_IN_USE:          'EMAIL_IN_USE',
  UPDATE_FAILED:         'UPDATE_FAILED',

  // Address
  ADDRESS_NOT_FOUND:     'ADDRESS_NOT_FOUND',

  // Favorites
  FAVORITE_NOT_FOUND:    'FAVORITE_NOT_FOUND',
  FAVORITE_EXISTS:       'FAVORITE_EXISTS',
  FAVORITE_INVALID:      'FAVORITE_INVALID',

  // Payment methods
  PAYMENT_METHOD_NOT_FOUND: 'PAYMENT_METHOD_NOT_FOUND',
  PAYMENT_METHOD_EXISTS:    'PAYMENT_METHOD_EXISTS',
  PAYMENT_METHOD_INVALID:   'PAYMENT_METHOD_INVALID',

  // Generic
  VALIDATION_ERROR:      'VALIDATION_ERROR',
  INTERNAL_ERROR:        'INTERNAL_ERROR',
} as const;

export type AuthErrorCode = typeof AUTH_ERROR_CODES[keyof typeof AUTH_ERROR_CODES];

// ─── Human-readable messages (used by gateway + frontend) ─────────────────────
// ONE place — no duplication between toast and server response

export const AUTH_ERROR_MESSAGES: Record<AuthErrorCode, string> = {
  EMAIL_EXISTS:        'This email is already registered.',
  USERNAME_TAKEN:      'This username is already taken.',
  PHONE_EXISTS:        'This phone number is already registered.',
  REGISTRATION_FAILED: 'Registration failed. Please try again.',

  INVALID_CREDENTIALS: 'Invalid email/username/phone or password.',
  ACCOUNT_BANNED:      'Your account has been banned. Contact support.',
  ACCOUNT_SUSPENDED:   'Your account is suspended. Contact support.',
  EMAIL_NOT_VERIFIED:  'Please verify your email before logging in.',
  RATE_LIMITED:        'Too many attempts. Please wait before trying again.',

  OTP_INVALID:         'Invalid verification code.',
  OTP_EXPIRED:         'Verification code has expired. Request a new one.',
  TOO_MANY_ATTEMPTS:   'Too many attempts. Please try again later.',
  COOLDOWN_ACTIVE:     'Please wait before requesting another code.',
  PHONE_INVALID:       'Please enter a valid phone number.',

  SAME_PASSWORD:       'New password must be different from your current password.',
  WRONG_PASSWORD:      'Current password is incorrect.',
  USER_NOT_FOUND:      'No account found with those details.',

  PROVIDER_CONFLICT:   'This email is linked to a different sign-in method.',
  OAUTH_CODE_INVALID:  'Sign-in session expired. Please try again.',

  TOKEN_INVALID:       'Your session is invalid. Please sign in again.',
  TOKEN_EXPIRED:       'Your session has expired. Please sign in again.',
  SESSION_NOT_FOUND:   'Session not found.',

  PHONE_IN_USE:        'This phone number is already in use.',
  EMAIL_IN_USE:        'This email is already in use.',
  UPDATE_FAILED:       'Update failed. Please try again.',

  ADDRESS_NOT_FOUND:   'Address not found.',

  FAVORITE_NOT_FOUND:  'Favorite not found.',
  FAVORITE_EXISTS:     'This is already in your favorites.',
  FAVORITE_INVALID:    'Invalid favorite — provide either a place or a dish.',

  PAYMENT_METHOD_NOT_FOUND: 'Payment method not found.',
  PAYMENT_METHOD_EXISTS:    'This payment method is already saved.',
  PAYMENT_METHOD_INVALID:   'Invalid payment method details.',

  VALIDATION_ERROR:    'Please check your input and try again.',
  INTERNAL_ERROR:      'Something went wrong. Please try again later.',
};

export const AUTH_SUCCESS_MESSAGES = {
  REGISTERED:              'Account created! Please check your email for a verification code.',
  EMAIL_VERIFIED:          'Email verified! You can now sign in.',
  PHONE_VERIFIED:          'Phone number verified successfully.',
  EMAIL_OTP_SENT:          'If this email is registered, a verification code has been sent.',
  PHONE_OTP_SENT:          'If this phone is registered, a verification code has been sent.',
  PHONE_OTP_DELIVERED:     'A verification code has been sent to your phone.',
  PHONE_LOGIN_SUCCESS:     'Signed in.',
  PASSWORD_RESET_SENT:     'If this account exists, a reset code has been sent.',
  PASSWORD_RESET:          'Password reset successfully. Please sign in with your new password.',
  PASSWORD_CHANGED:        'Password changed successfully. You have been signed out of all devices.',
  LOGGED_OUT:              'Signed out successfully.',
  LOGGED_OUT_ALL:          'Signed out from all devices.',
  PROFILE_UPDATED:         'Profile updated successfully.',
  AVATAR_UPDATED:          'Avatar updated successfully.',
  USERNAME_SET:            'Username updated successfully.',
  ADDRESS_ADDED:           'Address added successfully.',
  ADDRESS_UPDATED:         'Address updated successfully.',
  ADDRESS_DELETED:         'Address deleted successfully.',
  SESSION_REVOKED:         'Session revoked successfully.',
  FAVORITE_ADDED:          'Added to your favorites.',
  FAVORITE_REMOVED:        'Removed from your favorites.',
  PAYMENT_METHOD_ADDED:    'Payment method saved.',
  PAYMENT_METHOD_UPDATED:  'Payment method updated.',
  PAYMENT_METHOD_DELETED:  'Payment method removed.',
  PAYMENT_METHOD_DEFAULTED:'Default payment method updated.',
  NOTIF_PREF_UPDATED:      'Notification preferences updated.',
} as const;

// ─── Domain-specific data shapes ──────────────────────────────────────────────

export interface SanitizedUser {
  id:            string;
  email:         string | null;
  username:      string | null;
  firstName:     string;
  lastName:      string | null;
  phone:         string | null;
  avatar:        string | null;
  role:          string;
  emailVerified: boolean;
  phoneVerified: boolean;
  status:        string;
  provider:      string;
  // Always strings over the wire — Prisma Date → JSON → string
  createdAt:     string;
  updatedAt:     string;
}

export interface TenantMembership {
  tenantId:     string;
  name:         string;
  slug:         string;
  logo:         string | null;
  businessType: string;
  role:         string;
  position:     string | null;
}

export interface MeResponse extends SanitizedUser {
  tenants: TenantMembership[];
}

export interface Session {
  id:        string;
  device:    string;
  ipAddress: string | null;
  createdAt: string;
  expiresAt: string;
}

export interface Address {
  id:            string;
  label?:        string;
  street:        string;
  city:          string;
  state?:        string;
  country:       string;
  postalCode?:   string;
  latitude?:     number;
  longitude?:    number;
  instructions?: string;
  isDefault:     boolean;
  createdAt:     string;
  updatedAt:     string;
}

// ─── Favorites ────────────────────────────────────────────────────────────────

export type FavoriteType = 'PLACE' | 'DISH';

export interface Favorite {
  id:            string;
  type:          FavoriteType;
  tenantId:      string | null;
  productId:     string | null;
  snapshotName:  string | null;
  snapshotImage: string | null;
  createdAt:     string;
}

export interface FavoriteListData {
  favorites: Favorite[];
}

// ─── Payment methods ──────────────────────────────────────────────────────────

export type PaymentMethodType = 'CARD' | 'BANK' | 'WALLET' | 'MOBILE_MONEY';

export interface PaymentMethod {
  id:               string;
  provider:         string;
  type:             PaymentMethodType;
  brand:            string | null;
  last4:            string | null;
  expMonth:         number | null;
  expYear:          number | null;
  walletLabel:      string | null;
  bankName:         string | null;
  bankAccountLast4: string | null;
  holderName:       string | null;
  nickname:         string | null;
  isDefault:        boolean;
  isActive:         boolean;
  createdAt:        string;
  updatedAt:        string;
}

export interface PaymentMethodListData {
  paymentMethods: PaymentMethod[];
}

// ─── Notification preferences ─────────────────────────────────────────────────

export interface NotificationTopicChannels {
  push:  boolean;
  email: boolean;
  sms:   boolean;
}

export type NotificationTopics = Record<string, NotificationTopicChannels>;

export interface NotificationPreference {
  topics:            NotificationTopics;
  quietHoursEnabled: boolean;
  quietHoursStart:   string | null;
  quietHoursEnd:     string | null;
  quietHoursTz:      string | null;
}

// ─── Endpoint-specific response data shapes ───────────────────────────────────

export interface LoginData {
  accessToken:  string;
  refreshToken: string;
  user:         SanitizedUser;
}

export interface OAuthCallbackData {
  code:        string;
  refreshToken: string;
  isNewUser:   boolean;
  user:        SanitizedUser;
}

export interface TokenRefreshData {
  accessToken:  string;
  refreshToken: string;
  user:         SanitizedUser;
}

export interface RegisterData {
  user: SanitizedUser;
}

export interface VerifyData {
  user: SanitizedUser;
}

export interface UsernameCheckData {
  available: boolean;
}

export interface SessionListData {
  sessions: Session[];
}

export interface AddressListData {
  addresses: Address[];
}