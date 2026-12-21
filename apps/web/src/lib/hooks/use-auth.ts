/**
 * Auth orchestration hooks.
 *
 * - `useBootstrapAuth()` — call once near the app root. If a token is in the
 *   store (rehydrated from localStorage) we silently re-validate via /user/profile
 *   so tenant memberships + role get refreshed. No effect when signed out.
 *
 * - `useSignIn()` / `useSignUp()` — async actions that hit the gateway, update
 *   the store on success, and surface a normalized error so UI can toast.
 *
 * - `useSignOut()` — hits /auth/logout (best-effort) and clears local state.
 */

"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { authApi, meApi } from "../api/auth-api";
import {
  VALIDATION_TTL_MS,
  useAuthStore,
} from "../stores/auth-store";

// ─── Bootstrap on first paint ─────────────────────────────────────────────────

export function useBootstrapAuth() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const lastValidatedAt = useAuthStore((s) => s.lastValidatedAt);
  const hasLoadedMe     = useAuthStore((s) => s.hasLoadedMe);
  const setMe           = useAuthStore((s) => s.setMe);
  const setAuthStatus   = useAuthStore((s) => s.setAuthStatus);
  const logout          = useAuthStore((s) => s.logout);
  const ranRef = useRef(false);

  useEffect(() => {
    if (ranRef.current) return;
    ranRef.current = true;

    // Not signed in — nothing to fetch
    if (!isAuthenticated) {
      setAuthStatus("ready");
      return;
    }

    const age = lastValidatedAt ? Date.now() - lastValidatedAt : Infinity;
    if (hasLoadedMe && age < VALIDATION_TTL_MS) {
      // Fresh — just mark ready
      setAuthStatus("ready");
      return;
    }

    // Stale or missing — silently re-validate
    meApi
      .me()
      .then(setMe)
      .catch(() => {
        // 401 → axios interceptor already attempts refresh; if it still
        // failed, treat as signed out.
        logout();
      });
  }, [isAuthenticated, lastValidatedAt, hasLoadedMe, setMe, setAuthStatus, logout]);
}

// ─── Imperative actions ───────────────────────────────────────────────────────

type AsyncState = { loading: boolean; error: string | null };

export function useSignIn() {
  const [state, setState] = useState<AsyncState>({ loading: false, error: null });
  const setAuth = useAuthStore((s) => s.setAuth);
  const setMe   = useAuthStore((s) => s.setMe);

  const signIn = useCallback(
    async (payload: Parameters<typeof authApi.login>[0]) => {
      setState({ loading: true, error: null });
      try {
        const data = await authApi.login(payload);
        setAuth(data.accessToken, data.user);

        // Pull /me so tenant memberships are loaded
        try {
          const me = await meApi.me();
          setMe(me);
        } catch {
          /* bootstrap effect will retry */
        }

        setState({ loading: false, error: null });
        return data;
      } catch (err: any) {
        const msg =
          err?.response?.data?.message ??
          err?.message ??
          "Sign in failed. Please try again.";
        setState({ loading: false, error: msg });
        throw err;
      }
    },
    [setAuth, setMe],
  );

  return { signIn, ...state };
}

export function useSignUp() {
  const [state, setState] = useState<AsyncState>({ loading: false, error: null });
  const setAuth = useAuthStore((s) => s.setAuth);
  const setMe   = useAuthStore((s) => s.setMe);

  const signUp = useCallback(
    async (payload: Parameters<typeof authApi.register>[0]) => {
      setState({ loading: true, error: null });
      try {
        // Register doesn't auto-sign-in — backend returns { message, user }.
        const reg = await authApi.register(payload);

        // Try to log in with the same credentials. May fail with
        // EMAIL_NOT_VERIFIED if the backend enforces verification.
        try {
          const data = await authApi.login({
            email:    payload.email,
            password: payload.password,
          });
          setAuth(data.accessToken, data.user);

          try {
            const me = await meApi.me();
            setMe(me);
          } catch {
            /* swallow */
          }

          setState({ loading: false, error: null });
          return data;
        } catch {
          // Login failed but registration succeeded — surface a friendlier
          // message and let the UI prompt for email verification.
          setState({ loading: false, error: null });
          return reg;
        }
      } catch (err: any) {
        const msg =
          err?.response?.data?.message ??
          err?.message ??
          "Sign up failed. Please try again.";
        setState({ loading: false, error: msg });
        throw err;
      }
    },
    [setAuth, setMe],
  );

  return { signUp, ...state };
}

export function useSignOut() {
  const logoutLocal = useAuthStore((s) => s.logout);
  const [loading, setLoading] = useState(false);

  const signOut = useCallback(async () => {
    setLoading(true);
    try {
      await authApi.logout();
    } catch {
      // Best-effort — backend logout failing shouldn't prevent local sign-out
    } finally {
      logoutLocal();
      setLoading(false);
    }
  }, [logoutLocal]);

  return { signOut, loading };
}

// ─── Read-only convenience ────────────────────────────────────────────────────

export function useCurrentUser() {
  return useAuthStore((s) => s.user);
}

export function useIsSignedIn() {
  return useAuthStore((s) => s.isAuthenticated);
}
