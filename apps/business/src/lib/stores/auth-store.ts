import { MeResponse, SanitizedUser, TenantMembership } from '@mikrochop/shared';
import { create }                     from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { canDo }                      from '@/lib/permissions';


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
  /** Store only the access token after a successful login/OAuth. Use this
   *  + setMe() instead of setAuth() to avoid a placeholder user being
   *  observed by components in the gap between login response and /me. */
  setToken:        (token: string)                      => void;
  /** Legacy combined token+user setter — prefer setToken + setMe. Kept for
   *  backwards compatibility with code that still expects this signature. */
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

      // ── setToken: token-only, used right after login/OAuth
      //              before /me has resolved. user stays whatever the
      //              persisted state had (usually null on first login).
      setToken: (token) =>
        set({
          accessToken:     token,
          isAuthenticated: true,
          authStatus:      'loading',
          // We just got fresh credentials — record the time so a refresh
          // mid-login doesn't force a re-validation loading screen.
          lastValidatedAt: Date.now(),
          hasLoadedMe:     false,
        }),

      // ── setAuth: legacy combined setter
      setAuth: (token, user) =>
        set({
          accessToken:     token,
          user,
          isAuthenticated: true,
          authStatus:      'loading',
          lastValidatedAt: Date.now(),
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
      name:    'mikrochop-auth',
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
        // re-validate silently in background.
        // Stale auth → block render until re-validated.
        //
        // CRITICAL: require *both* hasLoadedMe AND a non-empty tenants list
        // to consider the cache fresh. The old `hasLoadedMe || tenants > 0`
        // let a stale state (hasLoadedMe=true with tenants=[] from a prior
        // bug) rehydrate as 'ready', which caused the dashboard layout to
        // flash SetupPrompt before the silent refetch could repopulate the
        // tenants.
        const hasFreshTenantList =
          age < VALIDATION_TTL_MS &&
          state.hasLoadedMe &&
          state.tenants.length > 0;

        state.hasLoadedMe = hasFreshTenantList;
        state.authStatus = hasFreshTenantList ? 'ready' : 'loading';
      },
    },
  ),
);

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

export const usePermission = (key: string): boolean => {
  const role = useTenantRole();
  return canDo(role, key);
};
