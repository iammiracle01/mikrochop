import {
  Address,
  AddressListData,
  CreateAddressInput,
  LoginInput,
  LoginData,
  MeResponse,
  RegisterInput,
  SanitizedUser,
  SessionListData,
  TokenRefreshData,
  UpdateAvatarInput,
  UpdateProfileInput,
  UsernameCheckData,
  VerifyEmailInput,
  VerifyPhoneInput,
  ChangePasswordInput,
  SetUsernameInput,
} from '@mikrochop/shared';
import { api } from './client';


export const authApi = {

  // ─── Core ────────────────────────────────────────────────────────────────────

  register: (data: RegisterInput) =>
    api
      .post<{ message: string; user: SanitizedUser }>('/auth/register', data)
      .then((r) => r.data),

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

  refresh: () =>
    api
      .post<TokenRefreshData>('/auth/refresh')
      .then((r) => r.data),

  getMe: () =>
    api
      .get<MeResponse>('/auth/me')
      .then((r) => r.data),

  // ─── OAuth ───────────────────────────────────────────────────────────────────

  exchangeOAuthCode: (code: string) =>
    api
      .post<{ accessToken: string }>('/auth/oauth/exchange', { code })
      .then((r) => r.data),

  getGoogleAuthUrl: (): string =>
    `${process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api'}/auth/google?client=business`,

  // ─── Email verification ───────────────────────────────────────────────────────

  verifyEmail: (data: VerifyEmailInput) =>
    api
      .post<{ message: string; user: SanitizedUser }>('/auth/verify-email', data)
      .then((r) => r.data),

  sendVerificationEmail: (data: { email: string }) =>
    api
      .post<{ message: string }>('/auth/send-email-otp', data)
      .then((r) => r.data),

  // ─── Phone verification ───────────────────────────────────────────────────────

  verifyPhone: (data: VerifyPhoneInput) =>
    api
      .post<{ message: string; user: SanitizedUser }>('/auth/verify-phone', data)
      .then((r) => r.data),

  sendVerificationSms: (data: { phone: string }) =>
    api
      .post<{ message: string }>('/auth/send-phone-otp', data)
      .then((r) => r.data),

  // ─── Password ────────────────────────────────────────────────────────────────

  forgotPassword: (data: { email?: string; phone?: string }) =>
    api
      .post<{ message: string }>('/auth/forgot-password', data)
      .then((r) => r.data),

  resetPassword: (data: {
    email?:       string;
    phone?:       string;
    code:         string;
    newPassword:  string;
  }) =>
    api
      .post<{ message: string }>('/auth/reset-password', data)
      .then((r) => r.data),

  // ─── Username ────────────────────────────────────────────────────────────────

  checkUsername: (data: { username: string }) =>
    api
      .post<UsernameCheckData>('/auth/check-username', data)
      .then((r) => r.data),

  setUsername: (data: SetUsernameInput) =>
    api
      .put<{ message: string; user: SanitizedUser }>('/auth/username', data)
      .then((r) => r.data),

  // ─── Profile ─────────────────────────────────────────────────────────────────

  getProfile: () =>
    api
      .get<MeResponse>('/user/profile')
      .then((r) => r.data),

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

  // ─── Addresses ───────────────────────────────────────────────────────────────

  listAddresses: () =>
    api
      .get<AddressListData>('/user/addresses')
      .then((r) => r.data),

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

  // ─── Sessions ────────────────────────────────────────────────────────────────

  listSessions: () =>
    api
      .get<SessionListData>('/user/sessions')
      .then((r) => r.data),

  revokeSession: (sessionId: string) =>
    api
      .delete<{ message: string }>(`/user/sessions/${sessionId}`)
      .then((r) => r.data),
};