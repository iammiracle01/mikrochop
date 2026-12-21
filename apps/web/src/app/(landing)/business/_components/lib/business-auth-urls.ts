/**
 * Vendor auth URLs — the landing page sends businesses to the separate
 * `apps/business` Next app on a different port/domain.
 *
 * Configurable via `NEXT_PUBLIC_BUSINESS_URL`. Defaults to the dev port the
 * business app uses locally.
 */

const BUSINESS_URL =
  process.env.NEXT_PUBLIC_BUSINESS_URL ?? "http://localhost:3001"

export const vendorAuthUrls = {
  signIn:         `${BUSINESS_URL}/auth/sign-in`,
  signUp:         `${BUSINESS_URL}/auth/sign-up`,
  forgotPassword: `${BUSINESS_URL}/auth/forgot-password`,
  dashboard:      `${BUSINESS_URL}/dashboard`,
  onboarding:     `${BUSINESS_URL}/onboarding`,
} as const
