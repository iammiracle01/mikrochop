'use client';

import {
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { toast }     from 'sonner';
import { AxiosError } from 'axios';
import { useEffect, useRef } from 'react';
import { useRouter }  from 'next/navigation';
import {
  AUTH_ERROR_CODES,
  AUTH_ERROR_MESSAGES,
  AUTH_SUCCESS_MESSAGES,
} from '@mikrochop/shared';
import { api, refreshAccessToken }      from '../api/client';
import { useAuthStore, VALIDATION_TTL_MS } from '../stores/auth-store';

// ── Error helper ──────────────────────────────────────────────────

export function getAuthError(error: unknown): string {
  if (error instanceof AxiosError) {
    if (error.code === 'ECONNABORTED') return 'Request timed out. Please try again.';
    if (error.code === 'ERR_NETWORK' || !error.response)
      return 'Cannot connect to server. Check your connection.';

    const { data, status } = error.response;
    if (typeof data?.message === 'string') return data.message;
    if (Array.isArray(data?.message))      return data.message[0];
    if (typeof data?.error === 'string')   return data.error;

    const STATUS_MAP: Record<number, string> = {
      400: 'Invalid request.',
      401: AUTH_ERROR_MESSAGES[AUTH_ERROR_CODES.INVALID_CREDENTIALS],
      403: 'Access denied. Platform admin role required.',
      429: AUTH_ERROR_MESSAGES[AUTH_ERROR_CODES.RATE_LIMITED],
      500: 'Server error. Try again later.',
      503: 'Service unavailable.',
    };
    return STATUS_MAP[status] ?? 'Something went wrong.';
  }
  if (error instanceof Error) return error.message;
  return 'Something went wrong.';
}

// ── Shared API helpers ────────────────────────────────────────────

const authApi = {
  login: (data: { email: string; password: string }) =>
    api.post<{ accessToken: string; user: any }>('/auth/login', data).then((r) => r.data),

  getMe: () =>
    api.get<any>('/auth/me').then((r) => r.data),

  logout: () =>
    api.post<{ message: string }>('/auth/logout').then((r) => r.data),

  refresh: () =>
    api.post<{ accessToken: string }>('/auth/refresh').then((r) => r.data),
};

// ── useAuthCheck ──────────────────────────────────────────────────
// Mounted by the dashboard layout. Validates the persisted session
// against /auth/me on first load and flips authStatus to 'ready'.

export function useAuthCheck() {
  const hasRun        = useRef(false);
  const queryClient   = useQueryClient();
  const setMe         = useAuthStore((s) => s.setMe);
  const setAuthStatus = useAuthStore((s) => s.setAuthStatus);
  const logout        = useAuthStore((s) => s.logout);

  const { refetch } = useQuery({
    queryKey: ['studio', 'auth', 'me'],
    queryFn:  async () => {
      const { accessToken } = useAuthStore.getState();
      if (!accessToken) { setAuthStatus('ready'); return null; }

      try {
        const me = await authApi.getMe();
        setMe(me);
        queryClient.setQueryData(['studio', 'auth', 'me'], me);
        return me;
      } catch (err) {
        if (err instanceof AxiosError) {
          const status = err.response?.status;
          if (status === 401 || status === 403) { logout(); return null; }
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

    const age     = state.lastValidatedAt ? Date.now() - state.lastValidatedAt : Infinity;
    const isFresh = age < VALIDATION_TTL_MS && !!state.user;

    if (isFresh) { setAuthStatus('ready'); return; }

    setAuthStatus('loading');
    refetch();
  }, [refetch, setAuthStatus]);
}

// ── useTokenRefreshTimer ──────────────────────────────────────────

export function useTokenRefreshTimer() {
  const accessToken = useAuthStore((s) => s.accessToken);
  const logout      = useAuthStore((s) => s.logout);

  useEffect(() => {
    if (!accessToken) return;
    const ms = getMsUntilRefresh(accessToken);
    if (ms === null) return;

    const timer = window.setTimeout(async () => {
      try {
        await refreshAccessToken();
      } catch (err) {
        const status = err instanceof AxiosError ? err.response?.status : undefined;
        if (status === 401 || status === 403) logout();
      }
    }, ms);

    return () => window.clearTimeout(timer);
  }, [accessToken, logout]);
}

export function TokenRefreshKeeper() {
  useTokenRefreshTimer();
  return null;
}

// ── useLogin ──────────────────────────────────────────────────────

export function useLogin() {
  const router      = useRouter();
  const queryClient = useQueryClient();
  const setToken    = useAuthStore((s) => s.setToken);
  const setMe       = useAuthStore((s) => s.setMe);
  const logout      = useAuthStore((s) => s.logout);

  return useMutation({
    mutationFn: (data: { email: string; password: string }) =>
      authApi.login({ email: data.email, password: data.password }),

    onSuccess: async (data) => {
      setToken(data.accessToken);
      toast.loading('Signing in…', { id: 'login' });

      try {
        const me = await authApi.getMe();

        // Platform admin guard — must have role: ADMIN
        if (me.role !== 'ADMIN') {
          logout();
          toast.error('Access denied. Platform admin account required.', { id: 'login' });
          return;
        }

        setMe(me);
        queryClient.setQueryData(['studio', 'auth', 'me'], me);
        await router.push('/dashboard');
        toast.success(`Welcome back, ${me.firstName}!`, { id: 'login' });
      } catch {
        toast.dismiss('login');
      }
    },

    onError: (error) => {
      toast.dismiss('login');
      toast.error(getAuthError(error), { duration: 4_000 });
    },
  });
}

// ── useLogout ─────────────────────────────────────────────────────

export function useLogout() {
  const router      = useRouter();
  const queryClient = useQueryClient();
  const logout      = useAuthStore((s) => s.logout);

  return useMutation({
    mutationFn: () => authApi.logout(),

    onSettled: () => {
      logout();
      queryClient.clear();
      router.push('/');
    },

    onSuccess: () => toast.success(AUTH_SUCCESS_MESSAGES.LOGGED_OUT),
  });
}

// ── Helpers ───────────────────────────────────────────────────────

function getMsUntilRefresh(token: string): number | null {
  try {
    const [, payload] = token.split('.');
    if (!payload) return null;
    const normalized = payload.replace(/-/g, '+').replace(/_/g, '/');
    const padded     = normalized + '='.repeat((4 - (normalized.length % 4)) % 4);
    const decoded    = JSON.parse(window.atob(padded)) as { exp?: number };
    if (!decoded.exp) return null;
    return Math.max(decoded.exp * 1000 - Date.now() - 60_000, 5_000);
  } catch {
    return null;
  }
}
