'use client';

import {
  useQuery,
  useQueryClient,
  useMutation,
}                                      from '@tanstack/react-query';
import { toast }                       from 'sonner';
import { AxiosError }                  from 'axios';
import type { UseFormSetError }        from 'react-hook-form';
import {
  AUTH_ERROR_CODES,
  AUTH_ERROR_MESSAGES,
  AUTH_SUCCESS_MESSAGES,
  ForgotPasswordInput,
  LoginInput,
  RegisterInput,
  ResetPasswordInput,
  SendVerificationEmailInput,
  VerifyEmailInput,
} from '@mikrochop/shared';
import { authApi }                     from '../api/auth-api';
import { refreshAccessToken }          from '../api/client';
import { useAuthStore, VALIDATION_TTL_MS } from '../stores/auth-store';
import { tenantApi }                   from '../api/tenant-api';
import {
  useEffect,
  useRef,
} from "react";
import { useRouter } from "next/navigation";

export function getAuthError(error: unknown): string {
  if (error instanceof AxiosError) {
    if (error.code === 'ECONNABORTED') {
      return 'Request timed out. Please try again.';
    }
    if (error.code === 'ERR_NETWORK' || !error.response) {
      return 'Cannot connect to server. Check your connection.';
    }

    const { data, status } = error.response;

    // Gateway returns { message: string } on errors
    if (typeof data?.message === 'string') return data.message;
    if (Array.isArray(data?.message))      return data.message[0];
    if (typeof data?.error === 'string')   return data.error;

    const STATUS_MAP: Record<number, string> = {
      400: 'Invalid request.',
      401: AUTH_ERROR_MESSAGES[AUTH_ERROR_CODES.INVALID_CREDENTIALS],
      403: 'Access denied.',
      404: 'Not found.',
      409: 'Already exists.',
      429: AUTH_ERROR_MESSAGES[AUTH_ERROR_CODES.RATE_LIMITED],
      500: 'Server error. Try again later.',
      503: 'Service unavailable.',
    };
    return STATUS_MAP[status] ?? 'Something went wrong.';
  }
  if (error instanceof Error) return error.message;
  return 'Something went wrong.';
}

// ─── useAuthCheck ─────────────────────────────────────────────────────────────
// Mounted by the dashboard layout. Validates the persisted session against
// /auth/me on first load (or skips when the cache is fresh) and flips
// authStatus from 'idle'/'loading' to 'ready'.

export function useAuthCheck() {
  const hasRun      = useRef(false);
  const queryClient = useQueryClient();

  // Use selectors so we always get the latest action references (safer than
  // destructuring `useAuthStore.getState()` at the top of the hook — Zustand
  // action identities ARE stable today, but selectors future-proof us
  // against internal changes and make the dependency story explicit).
  const setMe         = useAuthStore((s) => s.setMe);
  const setAuthStatus = useAuthStore((s) => s.setAuthStatus);
  const setTenants    = useAuthStore((s) => s.setTenants);
  const logout        = useAuthStore((s) => s.logout);

  const { refetch } = useQuery({
    queryKey: ['auth', 'me'],
    queryFn: async () => {
      const { accessToken } = useAuthStore.getState();

      if (!accessToken) {
        setAuthStatus('ready');
        return null;
      }

      try {
        const me = await authApi.getMe();
        setMe(me);
        queryClient.setQueryData(['auth', 'me'], me);
        return me;
      } catch (err: unknown) {
        if (err instanceof AxiosError) {
          const status = err.response?.status;
          if (status === 401 || status === 403) {
            logout();
            return null;
          }
        }

        const state = useAuthStore.getState();
        if (state.tenants.length > 0) {
          setTenants(state.tenants);
        }
        return null;
      } finally {
        setAuthStatus('ready');
      }
    },
    enabled:   false,
    retry:     false,
    staleTime: VALIDATION_TTL_MS,
  });

  useEffect(() => {
    if (hasRun.current) return;
    hasRun.current = true;

    const state = useAuthStore.getState();

    if (!state.accessToken || !state.isAuthenticated) {
      setAuthStatus('ready');
      return;
    }

    // If we already have tenants + user loaded and it's fresh — skip getMe entirely
    const age     = state.lastValidatedAt ? Date.now() - state.lastValidatedAt : Infinity;
    const isFresh = age < VALIDATION_TTL_MS;

    if (isFresh && state.hasLoadedMe && state.tenants.length > 0) {
      setAuthStatus('ready'); // ← instant, no network call
      return;
    }

    // About to revalidate — explicitly hold the dashboard layout in its
    // loading state instead of letting it briefly render with `tenants: []`
    // and `hasLoadedMe: true`, which the SetupPrompt branch keys off.
    setAuthStatus('loading');
    refetch();
  }, [refetch, setAuthStatus]);
}

// ─── useTokenRefreshTimer ────────────────────────────────────────────────────
// Mounted at root (inside the global Provider) so the timer keeps running
// regardless of which route the user is on. The axios interceptor handles
// 401s defensively; this hook just refreshes proactively about a minute
// before the token expires for smoother UX.

export function useTokenRefreshTimer() {
  const accessToken = useAuthStore((s) => s.accessToken);
  const logout      = useAuthStore((s) => s.logout);

  useEffect(() => {
    if (!accessToken) return;

    const msUntilRefresh = getMsUntilTokenRefresh(accessToken);
    if (msUntilRefresh === null) return;

    const timer = window.setTimeout(async () => {
      try {
        await refreshAccessToken();
      } catch (err) {
        const status = err instanceof AxiosError ? err.response?.status : undefined;
        if (status === 401 || status === 403) logout();
      }
    }, msUntilRefresh);

    return () => window.clearTimeout(timer);
  }, [accessToken, logout]);
}

/** Headless component that owns the proactive-refresh timer. Render once
 *  inside the root provider so it stays mounted across every route. */
export function TokenRefreshKeeper() {
  useTokenRefreshTimer();
  return null;
}

// ─── useRegister ──────────────────────────────────────────────────────────────

export function useRegister() {
  const router = useRouter();

  return useMutation({
    mutationFn: (data: RegisterInput) => authApi.register(data),

    onSuccess: (_, vars) => {
      // Message comes from the server — but we can use the constant too
      toast.success(AUTH_SUCCESS_MESSAGES.REGISTERED);
      router.push(
        `/auth/verify-email?email=${encodeURIComponent(vars.email)}`,
      );
    },

    onError: (err) => toast.error(getAuthError(err)),
  });
}

// ─── useVerifyEmail ───────────────────────────────────────────────────────────

export function useVerifyEmail() {
  const router = useRouter();

  return useMutation({
    mutationFn: (data: VerifyEmailInput) => authApi.verifyEmail(data),

    onSuccess: () => {
      toast.success(AUTH_SUCCESS_MESSAGES.EMAIL_VERIFIED);
      router.push('/auth/sign-in?verified=true');
    },

    onError: (err) => toast.error(getAuthError(err)),
  });
}

// ─── useSendVerificationEmail ─────────────────────────────────────────────────

export function useSendVerificationEmail() {
  return useMutation({
    mutationFn: (data: SendVerificationEmailInput) =>
      authApi.sendVerificationEmail(data),
    // message comes from the server, but constant is identical
    onSuccess: () => toast.success(AUTH_SUCCESS_MESSAGES.EMAIL_OTP_SENT),
    onError:   (err) => toast.error(getAuthError(err)),
  });
}

// ─── useCheckUsername ─────────────────────────────────────────────────────────

export function useCheckUsername() {
  return useMutation({
    mutationFn: (username: string) =>
      authApi.checkUsername({ username }),
  });
}

// ─── useLogin ─────────────────────────────────────────────────────────────────

export function useLogin(
  setError?: UseFormSetError<{
    identifier: string;
    password: string;
  }>,
  loginMethod?: 'email' | 'username' | 'phone',
) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { setToken, setMe } = useAuthStore.getState();

  return useMutation({
    mutationFn: async (data: LoginInput) => {
      return authApi.login(data);
    },

    onSuccess: async (data) => {
      // Store only the token now; the user gets populated from /me below.
      // This avoids a brief render of stale/partial user fields when the
      // login response shape doesn't match what /me returns.
      setToken(data.accessToken);

      toast.loading('Logging you in...', {
        id: 'login',
      });

      try {
        const me = await authApi.getMe();
        setMe(me);
        queryClient.setQueryData(['auth', 'me'], me);

        if (me.tenants.length === 0) {
          router.replace('/onboarding');
          toast.dismiss('login');
          return;
        }

        const tenantId = me.tenants[0]?.tenantId;
        if (tenantId) {
          await queryClient.prefetchQuery({
            queryKey: ['tenant', tenantId, 'bootstrap'],
            queryFn: () => tenantApi.getBootstrap(tenantId),
            staleTime: 10 * 60_000,
          });
        }

        await router.push('/dashboard');
        toast.success(`Welcome back, ${me.firstName}!`, { id: 'login' });
      } catch {
        toast.dismiss('login');
        // useAuthCheck will retry
      }
    },

    onError: (error) => {
      const message = getAuthError(error);
      const status =
        error instanceof AxiosError
          ? error.response?.status
          : undefined;

      toast.dismiss('login');

      // ── Email not verified → redirect ──────────────────────────────────────
      if (status === 401) {
        const serverCode =
          (error as AxiosError<any>).response?.data?.code;

        if (serverCode === AUTH_ERROR_CODES.EMAIL_NOT_VERIFIED) {
          toast.info(
            AUTH_ERROR_MESSAGES[
              AUTH_ERROR_CODES.EMAIL_NOT_VERIFIED
            ],
            {
              duration: 4_000,
            },
          );

          try {
            const raw = (error as AxiosError).config?.data;
            const body =
              typeof raw === 'string'
                ? JSON.parse(raw)
                : (raw ?? {});

            if (body.email) {
              setTimeout(() => {
                router.push(
                  `/auth/verify-email?email=${encodeURIComponent(
                    body.email,
                  )}`,
                );
              }, 1_500);
            }
          } catch {
            /* ignore */
          }

          return;
        }

        // Other 401 → credential error, inline only
        const inline =
          loginMethod === 'email'
            ? 'Incorrect email or password.'
            : loginMethod === 'username'
              ? 'Incorrect username or password.'
              : loginMethod === 'phone'
                ? 'Incorrect phone or password.'
                : message;

        setError?.('identifier', {
          type: 'server',
          message: inline,
        });

        setError?.('password', {
          type: 'server',
          message: inline,
        });

        return;
      }

      // Network / server errors → toast only
      toast.error(message, {
        duration: 4_000,
      });
    },
  });
}

// ─── useForgotPassword ────────────────────────────────────────────────────────

export function useForgotPassword() {
  const router = useRouter();

  return useMutation({
    mutationFn: (data: ForgotPasswordInput) => authApi.forgotPassword(data),

    onSuccess: (_, vars) => {
      toast.success(AUTH_SUCCESS_MESSAGES.PASSWORD_RESET_SENT);
      const identifier = vars.email ?? vars.phone ?? '';
      const param      = vars.email ? 'email' : 'phone';
      router.push(
        `/auth/reset-password?${param}=${encodeURIComponent(identifier)}`,
      );
    },

    onError: (err) => toast.error(getAuthError(err)),
  });
}

// ─── useResetPassword ─────────────────────────────────────────────────────────

export function useResetPassword() {
  const router = useRouter();

  return useMutation({
    mutationFn: (data: ResetPasswordInput) => authApi.resetPassword(data),

    onSuccess: () => {
      toast.success(AUTH_SUCCESS_MESSAGES.PASSWORD_RESET);
      router.push('/auth/sign-in');
    },

    onError: (err) => toast.error(getAuthError(err)),
  });
}

// ─── useLogout ────────────────────────────────────────────────────────────────

export function useLogout() {
  const router      = useRouter();
  const queryClient = useQueryClient();
  const { logout }  = useAuthStore.getState();

  return useMutation({
    mutationFn: () => authApi.logout(),

    onSettled: () => {
      logout();
      queryClient.clear();
      router.push('/auth/sign-in');
    },

    onSuccess: () => toast.success(AUTH_SUCCESS_MESSAGES.LOGGED_OUT),
  });
}

// ─── useLogoutAll ─────────────────────────────────────────────────────────────

export function useLogoutAll() {
  const router      = useRouter();
  const queryClient = useQueryClient();
  const { logout }  = useAuthStore.getState();

  return useMutation({
    mutationFn: () => authApi.logoutAll(),

    onSettled: () => {
      logout();
      queryClient.clear();
      router.push('/auth/sign-in');
    },

    onSuccess: () => toast.success(AUTH_SUCCESS_MESSAGES.LOGGED_OUT_ALL),
  });
}

// ─── useOAuthExchange ─────────────────────────────────────────────────────────

export function useOAuthExchange() {
  const router      = useRouter();
  const queryClient = useQueryClient();
  const { setToken, setMe } = useAuthStore.getState();

  return useMutation({
    mutationFn: ({ code }: { code: string; isNewUser: boolean }) =>
      authApi.exchangeOAuthCode(code),

    onSuccess: async (data, { isNewUser }) => {
      // Token only — no placeholder user. The brief loading state in the
      // dashboard layout will show until /me resolves below, instead of
      // any component reading a fake firstName="User" / id="".
      setToken(data.accessToken);

      try {
        const me = await authApi.getMe();
        setMe(me);
        queryClient.setQueryData(['auth', 'me'], me);

        const tenantId = me.tenants[0]?.tenantId;
        if (tenantId) {
          await queryClient.prefetchQuery({
            queryKey: ['tenant', tenantId, 'bootstrap'],
            queryFn:  () => tenantApi.getBootstrap(tenantId),
            staleTime: 10 * 60_000,
          });
        }

        toast.success(
          isNewUser
            ? `Welcome to MikroChop, ${me.firstName}!`
            : `Welcome back, ${me.firstName}!`,
        );

        router.push(isNewUser ? '/onboarding' : '/dashboard');
      } catch {
        toast.error(getAuthError(new Error('Failed to load user')));
        router.push('/auth/sign-in');
      }
    },

    onError: () => {
      toast.error('Google sign-in failed. Please try again.');
      router.push('/auth/sign-in?error=oauth_failed');
    },
  });
}

function getMsUntilTokenRefresh(token: string): number | null {
  try {
    const [, payload] = token.split('.');
    if (!payload) return null;

    const normalized = payload.replace(/-/g, '+').replace(/_/g, '/');
    const padded = normalized + '='.repeat((4 - (normalized.length % 4)) % 4);
    const decoded = JSON.parse(window.atob(padded)) as { exp?: number };

    if (!decoded.exp) return null;

    const refreshAt = decoded.exp * 1000 - Date.now() - 60_000;
    return Math.max(refreshAt, 5_000);
  } catch {
    return null;
  }
}
