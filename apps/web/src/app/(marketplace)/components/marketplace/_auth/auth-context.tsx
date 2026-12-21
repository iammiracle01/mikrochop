"use client"

/**
 * Marketplace auth hook — adapter over the production `useAuthStore`.
 *
 * The store holds full SanitizedUser + access token + tenant memberships.
 * The marketplace UI only needs name + email + a sign-in dialog, so this
 * adapter:
 *  - reshapes SanitizedUser → AuthUser for display
 *  - calls the real gateway `/auth/sign-in` and `/auth/sign-up` endpoints
 *  - keeps the sign-in dialog's open/close state in a tiny React Context
 *    so navbar + dialog can share it
 */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react"
import {
  useAuthHasHydrated,
  useAuthStore,
  VALIDATION_TTL_MS,
  type SanitizedUser,
} from "@/lib/stores/auth-store"
import { authApi, meApi } from "@/lib/api/auth-api"

// ── Display shape used by marketplace UI ─────────────────────────────
// Projected from the backend's SanitizedUser. Keeps the marketplace from
// having to know about tenant memberships / admin profiles / internal
// fields, while still exposing what consumer UI actually needs:
// identity, contact, verification state.

export interface AuthUser {
  id: string
  firstName: string
  lastName: string
  /** Combined display name — convenience for chat-style "Welcome, X" UI. */
  name: string
  /** Null for phone-first users until they add an email. */
  email: string | null
  phone: string | null
  avatarUrl?: string
  emailVerified: boolean
  phoneVerified: boolean
}

// ── Credentials shapes (match the gateway DTOs) ──────────────────────

export interface SignInPayload {
  email:    string
  password: string
}

export interface SignUpPayload {
  email:     string
  password:  string
  firstName: string
  lastName:  string
  phone?:    string
}

// ── UI-only context: dialog open/close ───────────────────────────────

interface AuthUIContextValue {
  signInDialogOpen: boolean
  setSignInDialogOpen: (open: boolean) => void
}

const AuthUIContext = createContext<AuthUIContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [signInDialogOpen, setSignInDialogOpen] = useState(false)

  // ── Bootstrap: re-validate /me on app load if a token is rehydrated ──
  // CRITICAL: this effect must NOT run before Zustand has rehydrated from
  // localStorage, otherwise it reads stale initial values (isAuthenticated=false)
  // and prematurely flips authStatus to "ready" — causing a "Sign in" → avatar
  // flash on refresh for already-signed-in users.
  const hasHydrated     = useAuthHasHydrated()
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  const lastValidatedAt = useAuthStore((s) => s.lastValidatedAt)
  const hasLoadedMe     = useAuthStore((s) => s.hasLoadedMe)
  const setMe           = useAuthStore((s) => s.setMe)
  const setAuthStatus   = useAuthStore((s) => s.setAuthStatus)
  const logout          = useAuthStore((s) => s.logout)
  const ranRef = useRef(false)

  useEffect(() => {
    if (!hasHydrated) return
    if (ranRef.current) return
    ranRef.current = true

    if (!isAuthenticated) {
      setAuthStatus("ready")
      return
    }

    const age = lastValidatedAt ? Date.now() - lastValidatedAt : Infinity
    if (hasLoadedMe && age < VALIDATION_TTL_MS) {
      setAuthStatus("ready")
      return
    }

    meApi
      .me()
      .then((me) => setMe(me))
      .catch(() => {
        // 401 → interceptor handles refresh; failure here means session is gone
        logout()
      })
  }, [hasHydrated, isAuthenticated, lastValidatedAt, hasLoadedMe, setMe, setAuthStatus, logout])

  return (
    <AuthUIContext.Provider value={{ signInDialogOpen, setSignInDialogOpen }}>
      {children}
    </AuthUIContext.Provider>
  )
}

// ── Module-level resolvers for promptSignIn() promises ──────────────
const pendingSignInResolvers: Array<() => void> = []

// ── Helpers ──────────────────────────────────────────────────────────

function sanitizedUserToAuthUser(u: SanitizedUser): AuthUser {
  const fullName = [u.firstName, u.lastName].filter(Boolean).join(" ").trim()
  // Legacy users still carry the old phone+xxx@mikrochop.user placeholder. Treat
  // those as null so the UI prompts the user to add a real email.
  const realEmail =
    u.email && !u.email.endsWith("@mikrochop.user") ? u.email : null
  const fallbackName =
    u.username ?? (realEmail ? realEmail.split("@")[0] : u.phone ?? "Customer")
  return {
    id: u.id,
    firstName: u.firstName ?? "",
    lastName: u.lastName ?? "",
    name: fullName || fallbackName,
    email: realEmail,
    phone: u.phone,
    avatarUrl: u.avatar ?? undefined,
    emailVerified: u.emailVerified,
    phoneVerified: u.phoneVerified,
  }
}

function extractErrorMessage(err: any, fallback: string): string {
  return (
    err?.response?.data?.message ??
    err?.message ??
    fallback
  )
}

// ── Hook ─────────────────────────────────────────────────────────────

export function useAuth() {
  const ui = useContext(AuthUIContext)
  if (!ui) throw new Error("useAuth must be used within an AuthProvider")

  // Subscribe to relevant slices of the store
  const storeUser = useAuthStore((s) => s.user)
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  const setAuth = useAuthStore((s) => s.setAuth)
  const setMe   = useAuthStore((s) => s.setMe)
  const logout  = useAuthStore((s) => s.logout)

  const user: AuthUser | null = storeUser
    ? sanitizedUserToAuthUser(storeUser)
    : null

  /**
   * Sign in with email + password. The gateway returns a flat
   * `{ accessToken, user }` shape; the refresh token is set as a cookie.
   * Throws an Error with a human-readable message on failure.
   */
  const signIn = useCallback(
    async (payload: SignInPayload): Promise<AuthUser> => {
      try {
        const data = await authApi.login(payload)
        setAuth(data.accessToken, data.user)

        // Pull /me so tenants etc. are hydrated; non-fatal if it fails
        try {
          const me = await meApi.me()
          setMe(me)
        } catch {
          /* bootstrap will retry later */
        }

        ui.setSignInDialogOpen(false)
        pendingSignInResolvers.splice(0).forEach((resolve) => resolve())
        return sanitizedUserToAuthUser(data.user)
      } catch (err) {
        throw new Error(extractErrorMessage(err, "Sign in failed. Please try again."))
      }
    },
    [setAuth, setMe, ui],
  )

  /**
   * Request an SMS login code for a phone number. Returns whether the phone
   * is registered — the dialog uses this to decide whether to collect a name
   * on the verification step.
   */
  const requestPhoneOtp = useCallback(
    async (phone: string): Promise<{ isNewUser: boolean }> => {
      try {
        const res = await authApi.requestPhoneOtp({ phone })
        return { isNewUser: res.isNewUser }
      } catch (err) {
        throw new Error(extractErrorMessage(err, "Couldn't send code. Please try again."))
      }
    },
    [],
  )

  /**
   * Verify a phone OTP — signs the user in. Auto-creates the account if
   * the phone isn't registered yet. firstName/lastName are only used when
   * creating a new account.
   */
  const phoneOtpLogin = useCallback(
    async (payload: {
      phone:      string
      code:       string
      firstName?: string
      lastName?:  string
    }): Promise<AuthUser> => {
      try {
        const data = await authApi.phoneOtpLogin(payload)
        setAuth(data.accessToken, data.user)

        try {
          const me = await meApi.me()
          setMe(me)
        } catch {
          /* swallow */
        }

        ui.setSignInDialogOpen(false)
        pendingSignInResolvers.splice(0).forEach((resolve) => resolve())
        return sanitizedUserToAuthUser(data.user)
      } catch (err) {
        throw new Error(extractErrorMessage(err, "Couldn't verify code."))
      }
    },
    [setAuth, setMe, ui],
  )

  /**
   * Create an account. Register itself doesn't return a token (backend
   * requires email verification first), so we try a login right after with
   * the same credentials. If the backend allows pre-verification login it
   * signs the user in; otherwise we throw the verification-required error
   * for the dialog to display.
   */
  const signUp = useCallback(
    async (payload: SignUpPayload): Promise<AuthUser> => {
      // Step 1 — create the account.
      try {
        await authApi.register(payload)
      } catch (err) {
        throw new Error(extractErrorMessage(err, "Sign up failed. Please try again."))
      }

      // Step 2 — attempt login. May fail with EMAIL_NOT_VERIFIED.
      try {
        const data = await authApi.login({
          email:    payload.email,
          password: payload.password,
        })
        setAuth(data.accessToken, data.user)

        try {
          const me = await meApi.me()
          setMe(me)
        } catch {
          /* swallow */
        }

        ui.setSignInDialogOpen(false)
        pendingSignInResolvers.splice(0).forEach((resolve) => resolve())
        return sanitizedUserToAuthUser(data.user)
      } catch (err) {
        throw new Error(
          extractErrorMessage(
            err,
            "Account created. Please verify your email then sign in.",
          ),
        )
      }
    },
    [setAuth, setMe, ui],
  )

  /**
   * Logout — best-effort hits backend then clears local state.
   */
  const signOut = useCallback(async () => {
    try {
      await authApi.logout()
    } catch {
      /* swallow — local logout still proceeds */
    } finally {
      logout()
    }
  }, [logout])

  /**
   * Open the sign-in dialog and return a promise that resolves once the user
   * is authenticated. Useful for gating actions like "add to cart" or
   * "place order" behind sign-in.
   */
  const promptSignIn = useCallback(() => {
    return new Promise<void>((resolve) => {
      if (isAuthenticated) {
        resolve()
        return
      }
      pendingSignInResolvers.push(resolve)
      ui.setSignInDialogOpen(true)
    })
  }, [isAuthenticated, ui])

  return {
    user,
    isSignedIn: isAuthenticated,
    signIn,
    signUp,
    requestPhoneOtp,
    phoneOtpLogin,
    signOut,
    promptSignIn,
    signInDialogOpen: ui.signInDialogOpen,
    setSignInDialogOpen: ui.setSignInDialogOpen,
  }
}
