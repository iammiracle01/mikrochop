import { MeResponse, SanitizedUser, TenantMembership } from '@mikrochop/shared';
import { create }                     from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';


export type { SanitizedUser, TenantMembership };

type AuthStatus = 'idle' | 'loading' | 'ready';


export const VALIDATION_TTL_MS = 5 * 60 * 1_000;

interface AuthState {
  // ── State ──────────────────────────────────────────────────────
  accessToken:     string | null;
  user:            SanitizedUser | null;
  tenants:         TenantMembership[];
  activeTenantId:  string | null;
  isAuthenticated: boolean;
  authStatus:      AuthStatus;
  lastValidatedAt: number | null;
  hasLoadedMe:     boolean;

  // ── Actions ────────────────────────────────────────────────────
  setAuth:         (token: string, user: SanitizedUser) => void;
  setMe:           (me: MeResponse)                     => void;
  setTenants:      (tenants: TenantMembership[])        => void;
  setActiveTenant: (tenantId: string)                   => void;
  setAuthStatus:   (status: AuthStatus)                 => void;
  updateToken:     (token: string)                      => void;
  logout:          ()                                   => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      // ── Initial state ─────────────────────────────────────────
      accessToken:     null,
      user:            null,
      tenants:         [],
      activeTenantId:  null,
      isAuthenticated: false,
      authStatus:      'idle',
      lastValidatedAt: null,
      hasLoadedMe:     false,

      // ── setAuth: called on login / OAuth ─────────────────────
      setAuth: (token, user) =>
        set({
          accessToken:     token,
          user,
          isAuthenticated: true,
          authStatus:      'loading',
          lastValidatedAt: null,
          hasLoadedMe:     false,
        }),

      // ── setMe: called after getMe() — sets user + tenants ────
      setMe: (me) => {
        const { activeTenantId } = get();

        // Keep active tenant if it still exists in the new list,
        // otherwise fall back to first tenant
        const stillExists = me.tenants.find(
          (t) => t.tenantId === activeTenantId,
        );
        const nextActiveTenantId = stillExists
          ? activeTenantId
          : (me.tenants[0]?.tenantId ?? null);

        const { tenants: _t, ...userFields } = me;

        set({
          user:            userFields,
          tenants:         me.tenants,
          activeTenantId:  nextActiveTenantId,
          isAuthenticated: true,
          authStatus:      'ready',
          lastValidatedAt: Date.now(),
          hasLoadedMe:     true,
        });
      },

      // ── setTenants: update tenants after creating a store ─────
      setTenants: (tenants) => {
        const { activeTenantId } = get();
        const stillExists = tenants.find((t) => t.tenantId === activeTenantId);
        set({
          tenants,
          activeTenantId: stillExists
            ? activeTenantId
            : (tenants[0]?.tenantId ?? null),
          lastValidatedAt: Date.now(),
          hasLoadedMe:     true,
        });
      },

      setActiveTenant: (tenantId) =>
        set({ activeTenantId: tenantId }),

      setAuthStatus: (authStatus) =>
        set({ authStatus }),

      // ── updateToken: called by axios interceptor on refresh ───
      updateToken: (accessToken) =>
        set({ accessToken, lastValidatedAt: Date.now() }),

      // ── logout: full state reset ──────────────────────────────
      logout: () =>
        set({
          accessToken:     null,
          user:            null,
          tenants:         [],
          activeTenantId:  null,
          isAuthenticated: false,
          authStatus:      'ready',
          lastValidatedAt: null,
          hasLoadedMe:     false,
        }),
    }),

    {
      name:    'mikrochop-web-auth',
      storage: createJSONStorage(() => localStorage),

      // Never persist authStatus — it is always computed on rehydration
      partialize: (state) => ({
        accessToken:     state.accessToken,
        user:            state.user,
        tenants:         state.tenants,
        activeTenantId:  state.activeTenantId,
        isAuthenticated: state.isAuthenticated,
        lastValidatedAt: state.lastValidatedAt,
        hasLoadedMe:     state.hasLoadedMe,
      }),

      onRehydrateStorage: () => (state) => {
        if (!state) return;

        // No token → not authenticated, ready immediately
        if (!state.accessToken || !state.isAuthenticated) {
          state.authStatus = 'ready';
          state.hasLoadedMe = false;
          return;
        }

        const age = state.lastValidatedAt
          ? Date.now() - state.lastValidatedAt
          : Infinity;

        // Fresh auth → trust localStorage, show UI immediately,
        // re-validate silently in background
        // Stale auth → block render until re-validated
        const hasFreshTenantList =
          age < VALIDATION_TTL_MS &&
          (state.hasLoadedMe || state.tenants.length > 0);

        state.hasLoadedMe = hasFreshTenantList;
        state.authStatus = hasFreshTenantList ? 'ready' : 'loading';
      },
    },
  ),
);

// ── Hydration tracker ─────────────────────────────────────────────
// Tells components whether Zustand's persist middleware has finished
// rehydrating from localStorage. Uses `useSyncExternalStore` with a separate
// server snapshot so:
//   - SSR + first client render → false (matches → no hydration mismatch)
//   - Immediately after hydration → React re-reads the client snapshot and
//     flips to `true` synchronously, no useEffect delay.
// This makes ProfileMenu, /profile, etc. render their real content as soon
// as Zustand has the persisted state, rather than waiting a paint.

import { useSyncExternalStore } from 'react';

const subscribeToHydration = (cb: () => void) =>
  useAuthStore.persist.onFinishHydration(cb);

const getHydrationSnapshot = () => useAuthStore.persist.hasHydrated();
const getServerHydrationSnapshot = () => false;

export function useAuthHasHydrated(): boolean {
  return useSyncExternalStore(
    subscribeToHydration,
    getHydrationSnapshot,
    getServerHydrationSnapshot,
  );
}

// ── Signed-in selector with stable SSR snapshot ───────────────────
// Lets components render their final UI shape (Sign in button vs Avatar)
// on the very first paint with no skeleton. The server snapshot is always
// `false` so SSR matches the first client render; React re-reads the live
// snapshot during the next commit and swaps to the avatar if the user is
// actually signed in. No useState, no useEffect, no flicker for signed-out
// users (the vast majority of fresh visits).

const subscribeAuthStore = (cb: () => void) => useAuthStore.subscribe(cb);
const getIsSignedInSnapshot = () => useAuthStore.getState().isAuthenticated;
const getIsSignedInServerSnapshot = () => false;

export function useIsSignedIn(): boolean {
  return useSyncExternalStore(
    subscribeAuthStore,
    getIsSignedInSnapshot,
    getIsSignedInServerSnapshot,
  );
}

// ── Selectors ─────────────────────────────────────────────────────

export const useUser            = () => useAuthStore((s) => s.user);
export const useAccessToken     = () => useAuthStore((s) => s.accessToken);
export const useIsAuthenticated = () => useAuthStore((s) => s.isAuthenticated);
export const useAuthStatus      = () => useAuthStore((s) => s.authStatus);
export const useTenants         = () => useAuthStore((s) => s.tenants);

export const useActiveTenant = (): TenantMembership | null => {
  const tenants        = useAuthStore((s) => s.tenants);
  const activeTenantId = useAuthStore((s) => s.activeTenantId);
  return tenants.find((t) => t.tenantId === activeTenantId) ?? tenants[0] ?? null;
};

export const useTenantRole = (): string | null =>
  useActiveTenant()?.role ?? null;
