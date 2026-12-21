/**
 * Typed wrappers over the gateway's `/auth` and `/user` endpoints.
 *
 * This module mirrors the authoritative pattern from `apps/business`:
 *   - Uses input types from `@mikrochop/shared` (LoginInput, RegisterInput, …)
 *   - `login` returns `LoginData` directly (no envelope) — gateway sets the
 *     refresh token as an httpOnly cookie
 *   - `register` returns `{ message, user }` — no token, user must verify email
 *   - `getMe` is `/auth/me` (returns `MeResponse` with tenants)
 *   - `checkUsername` is POST, `setUsername` is PUT
 */

import type {
  Address,
  AddressListData,
  CreateAddressInput,
  ForgotPasswordInput,
  LoginInput,
  LoginData,
  MeResponse,
  RegisterInput,
  ResetPasswordInput,
  SanitizedUser,
  Session,
  SessionListData,
  SetUsernameInput,
  TokenRefreshData,
  UpdateAvatarInput,
  UpdateProfileInput,
  UsernameCheckData,
  VerifyEmailInput,
  VerifyPhoneInput,
  ChangePasswordInput,
} from '@mikrochop/shared';
import { api } from './client';

export const authApi = {
  // ─── Core ────────────────────────────────────────────────────────────────────

  /** POST /auth/register — create account. Returns user only — caller must
   *  verify email and then call login to obtain a session. */
  register: (data: RegisterInput) =>
    api
      .post<{ message: string; user: SanitizedUser }>('/auth/register', data)
      .then((r) => r.data),

  /** POST /auth/login — flat response: { accessToken, user }. Refresh token
   *  is set as an httpOnly cookie by the gateway. */
  login: (data: LoginInput) =>
    api
      .post<LoginData>('/auth/login', data)
      .then((r) => r.data),

  logout: () =>
    api
      .post<{ message: string }>('/auth/logout')
      .then((r) => r.data),

  logoutAll: () =>
    api
      .post<{ message: string }>('/auth/logout-all')
      .then((r) => r.data),

  /** POST /auth/refresh — uses httpOnly refresh cookie. */
  refresh: () =>
    api
      .post<TokenRefreshData>('/auth/refresh')
      .then((r) => r.data),

  /** GET /auth/me — full user record + tenant memberships. */
  getMe: () =>
    api
      .get<MeResponse>('/auth/me')
      .then((r) => r.data),

  // ─── Phone-first passwordless auth ─────────────────────────────────────────
  // Marketplace customer flow. requestPhoneOtp is idempotent (always SUCCESS).
  // phoneOtpLogin returns the flat LoginData shape, same as /auth/login.

  requestPhoneOtp: (data: { phone: string }) =>
    api
      .post<{ message: string; isNewUser: boolean }>('/auth/phone/otp', data)
      .then((r) => r.data),

  phoneOtpLogin: (data: {
    phone:      string;
    code:       string;
    firstName?: string;
    lastName?:  string;
  }) =>
    api
      .post<LoginData>('/auth/phone/login', data)
      .then((r) => r.data),

  // ─── OAuth ─────────────────────────────────────────────────────────────────

  exchangeOAuthCode: (code: string) =>
    api
      .post<{ accessToken: string }>('/auth/oauth/exchange', { code })
      .then((r) => r.data),

  getGoogleAuthUrl: (): string =>
    `${process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api'}/auth/google`,

  // ─── Email verification ────────────────────────────────────────────────────

  verifyEmail: (data: VerifyEmailInput) =>
    api
      .post<{ message: string; user: SanitizedUser }>('/auth/verify-email', data)
      .then((r) => r.data),

  sendVerificationEmail: (data: { email: string }) =>
    api
      .post<{ message: string }>('/auth/send-email-otp', data)
      .then((r) => r.data),

  // ─── Phone verification (post-signup, separate from phone-first login) ─────

  verifyPhone: (data: VerifyPhoneInput) =>
    api
      .post<{ message: string; user: SanitizedUser }>('/auth/verify-phone', data)
      .then((r) => r.data),

  sendVerificationSms: (data: { phone: string }) =>
    api
      .post<{ message: string }>('/auth/send-phone-otp', data)
      .then((r) => r.data),

  // ─── Password recovery ────────────────────────────────────────────────────

  forgotPassword: (data: ForgotPasswordInput) =>
    api
      .post<{ message: string }>('/auth/forgot-password', data)
      .then((r) => r.data),

  resetPassword: (data: ResetPasswordInput) =>
    api
      .post<{ message: string }>('/auth/reset-password', data)
      .then((r) => r.data),

  // ─── Username ──────────────────────────────────────────────────────────────

  checkUsername: (data: { username: string }) =>
    api
      .post<UsernameCheckData>('/auth/check-username', data)
      .then((r) => r.data),

  setUsername: (data: SetUsernameInput) =>
    api
      .put<{ message: string; user: SanitizedUser }>('/auth/username', data)
      .then((r) => r.data),
};

// ─── Profile + sessions ─────────────────────────────────────────────────────
// `meApi` keeps the legacy name used by hooks/components. Internally just
// re-exposes `authApi.getMe` and the `/user/*` profile endpoints.

export const meApi = {
  me: authApi.getMe,

  updateProfile: (data: UpdateProfileInput) =>
    api
      .patch<{ message: string; user: SanitizedUser }>('/user/profile', data)
      .then((r) => r.data),

  updateAvatar: (data: UpdateAvatarInput) =>
    api
      .patch<{ message: string; user: SanitizedUser }>('/user/avatar', data)
      .then((r) => r.data),

  changePassword: (data: ChangePasswordInput) =>
    api
      .post<{ message: string }>('/user/change-password', data)
      .then((r) => r.data),

  listSessions: () =>
    api.get<SessionListData>('/user/sessions').then((r) => r.data),

  revokeSession: (sessionId: string) =>
    api
      .delete<{ message: string }>(`/user/sessions/${sessionId}`)
      .then((r) => r.data),

  // Addresses — exposed here for parity with the business app's auth-api.
  listAddresses: () =>
    api.get<AddressListData>('/user/addresses').then((r) => r.data),

  addAddress: (data: CreateAddressInput) =>
    api
      .post<{ message: string; address: Address }>('/user/addresses', data)
      .then((r) => r.data),

  updateAddress: (addressId: string, data: Partial<CreateAddressInput>) =>
    api
      .patch<{ message: string; address: Address }>(
        `/user/addresses/${addressId}`,
        data,
      )
      .then((r) => r.data),

  deleteAddress: (addressId: string) =>
    api
      .delete<{ message: string }>(`/user/addresses/${addressId}`)
      .then((r) => r.data),
};

// Re-exports for convenience
export type { Session, MeResponse, SanitizedUser, LoginData, LoginInput, RegisterInput };
