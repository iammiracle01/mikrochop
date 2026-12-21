import { MeResponse, SanitizedUser } from '@mikrochop/shared';
import { create }                     from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

export type { SanitizedUser };

type AuthStatus = 'idle' | 'loading' | 'ready';

export const VALIDATION_TTL_MS = 5 * 60 * 1_000;

interface AuthState {
  accessToken:     string | null;
  user:            SanitizedUser | null;
  isAuthenticated: boolean;
  authStatus:      AuthStatus;
  lastValidatedAt: number | null;

  setToken:      (token: string)    => void;
  setMe:         (me: MeResponse)   => void;
  setAuthStatus: (s: AuthStatus)    => void;
  updateToken:   (token: string)    => void;
  logout:        ()                 => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      accessToken:     null,
      user:            null,
      isAuthenticated: false,
      authStatus:      'idle',
      lastValidatedAt: null,

      setToken: (token) =>
        set({
          accessToken:     token,
          isAuthenticated: true,
          authStatus:      'loading',
          lastValidatedAt: Date.now(),
        }),

      setMe: (me) => {
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const { tenants: _tenants, ...userFields } = me;
        set({
          user:            userFields,
          isAuthenticated: true,
          authStatus:      'ready',
          lastValidatedAt: Date.now(),
        });
      },

      setAuthStatus: (authStatus) => set({ authStatus }),

      updateToken: (accessToken) =>
        set({ accessToken, lastValidatedAt: Date.now() }),

      logout: () =>
        set({
          accessToken:     null,
          user:            null,
          isAuthenticated: false,
          authStatus:      'ready',
          lastValidatedAt: null,
        }),
    }),
    {
      name:    'mikrochop-studio-auth',
      storage: createJSONStorage(() => localStorage),

      partialize: (state) => ({
        accessToken:     state.accessToken,
        user:            state.user,
        isAuthenticated: state.isAuthenticated,
        lastValidatedAt: state.lastValidatedAt,
      }),

      onRehydrateStorage: () => (state) => {
        if (!state) return;

        if (!state.accessToken || !state.isAuthenticated) {
          state.authStatus = 'ready';
          return;
        }

        const age   = state.lastValidatedAt
          ? Date.now() - state.lastValidatedAt
          : Infinity;
        const fresh = age < VALIDATION_TTL_MS && !!state.user;

        state.authStatus = fresh ? 'ready' : 'loading';
      },
    },
  ),
);

// ── Selectors ─────────────────────────────────────────────────────

export const useUser            = () => useAuthStore((s) => s.user);
export const useAccessToken     = () => useAuthStore((s) => s.accessToken);
export const useIsAuthenticated = () => useAuthStore((s) => s.isAuthenticated);
export const useAuthStatus      = () => useAuthStore((s) => s.authStatus);
