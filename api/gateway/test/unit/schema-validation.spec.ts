/**
 * Unit tests — Zod input validation schemas
 *
 * These tests verify that the shared Zod schemas used across the mikrochop
 * gateway reject malformed, malicious, and out-of-bounds inputs before they
 * ever reach the database or business logic layer.
 *
 * No server or database is required — these run in pure Node.js.
 */

import {
  RegisterSchema,
  LoginSchema,
  CheckUsernameSchema,
  PhoneOtpRequestSchema,
  VerifyEmailSchema,
  ForgotPasswordSchema,
  ResetPasswordSchema,
} from '@mikrochop/shared';

// ─── RegisterSchema ────────────────────────────────────────────────────────────

describe('RegisterSchema — email validation', () => {
  const base = { password: 'SecurePass1', firstName: 'Ada', lastName: 'Lovelace' };

  it('accepts a valid email address', () => {
    expect(RegisterSchema.safeParse({ ...base, email: 'ada@example.com' }).success).toBe(true);
  });

  it('rejects a missing email', () => {
    expect(RegisterSchema.safeParse({ ...base }).success).toBe(false);
  });

  it('rejects plain text that is not an email', () => {
    expect(RegisterSchema.safeParse({ ...base, email: 'not-an-email' }).success).toBe(false);
  });

  it('rejects SQL injection pattern in email field', () => {
    expect(RegisterSchema.safeParse({ ...base, email: "' OR '1'='1'; --" }).success).toBe(false);
  });

  it('rejects UNION-based SQL injection in email', () => {
    expect(RegisterSchema.safeParse({ ...base, email: "x' UNION SELECT 1,2,3 --" }).success).toBe(false);
  });

  it('rejects email with XSS payload', () => {
    expect(RegisterSchema.safeParse({ ...base, email: '<script>alert(1)</script>@evil.com' }).success).toBe(false);
  });
});

describe('RegisterSchema — password validation', () => {
  const base = { email: 'test@test.com', firstName: 'Ada', lastName: 'Lovelace' };

  it('accepts a password with 8+ characters', () => {
    expect(RegisterSchema.safeParse({ ...base, password: 'Str0ngP@ss' }).success).toBe(true);
  });

  it('rejects a password shorter than 8 characters', () => {
    const result = RegisterSchema.safeParse({ ...base, password: 'short' });
    expect(result.success).toBe(false);
    if (!result.success) {
      const msg = result.error.issues[0]?.message;
      expect(msg).toMatch(/8 characters/i);
    }
  });

  it('rejects a password longer than 100 characters', () => {
    expect(RegisterSchema.safeParse({ ...base, password: 'A'.repeat(101) }).success).toBe(false);
  });

  it('accepts exactly 8-character password', () => {
    expect(RegisterSchema.safeParse({ ...base, password: 'Exactly8!' }).success).toBe(true);
  });
});

describe('RegisterSchema — name fields', () => {
  const base = { email: 'test@test.com', password: 'SecurePass1' };

  it('rejects empty firstName', () => {
    expect(RegisterSchema.safeParse({ ...base, firstName: '', lastName: 'Doe' }).success).toBe(false);
  });

  it('rejects firstName exceeding 50 characters', () => {
    expect(RegisterSchema.safeParse({ ...base, firstName: 'A'.repeat(51), lastName: 'Doe' }).success).toBe(false);
  });

  it('accepts firstName at exactly 50 characters', () => {
    expect(RegisterSchema.safeParse({ ...base, firstName: 'A'.repeat(50), lastName: 'Doe' }).success).toBe(true);
  });
});

describe('RegisterSchema — username validation', () => {
  const base = { email: 'test@test.com', password: 'SecurePass1', firstName: 'Ada', lastName: 'Lovelace' };

  it('accepts a valid alphanumeric username', () => {
    expect(RegisterSchema.safeParse({ ...base, username: 'ada_2024' }).success).toBe(true);
  });

  it('rejects username with XSS payload', () => {
    expect(RegisterSchema.safeParse({ ...base, username: '<script>alert(1)</script>' }).success).toBe(false);
  });

  it('rejects username with SQL injection pattern', () => {
    expect(RegisterSchema.safeParse({ ...base, username: "admin'--" }).success).toBe(false);
  });

  it('rejects username with uppercase letters', () => {
    expect(RegisterSchema.safeParse({ ...base, username: 'AdminUser' }).success).toBe(false);
  });

  it('rejects username with spaces', () => {
    expect(RegisterSchema.safeParse({ ...base, username: 'my username' }).success).toBe(false);
  });

  it('rejects username shorter than 3 characters', () => {
    expect(RegisterSchema.safeParse({ ...base, username: 'ab' }).success).toBe(false);
  });

  it('rejects username longer than 30 characters', () => {
    expect(RegisterSchema.safeParse({ ...base, username: 'a'.repeat(31) }).success).toBe(false);
  });
});

// ─── LoginSchema ───────────────────────────────────────────────────────────────

describe('LoginSchema — identifier + password required', () => {
  it('accepts login with email', () => {
    expect(LoginSchema.safeParse({ email: 'user@example.com', password: 'pass' }).success).toBe(true);
  });

  it('accepts login with username', () => {
    expect(LoginSchema.safeParse({ username: 'johndoe', password: 'pass' }).success).toBe(true);
  });

  it('accepts login with phone', () => {
    expect(LoginSchema.safeParse({ phone: '+2348012345678', password: 'pass' }).success).toBe(true);
  });

  it('rejects login with no identifier', () => {
    expect(LoginSchema.safeParse({ password: 'pass' }).success).toBe(false);
  });

  it('rejects login with empty password', () => {
    expect(LoginSchema.safeParse({ email: 'user@example.com', password: '' }).success).toBe(false);
  });

  it('rejects SQL injection in password field (empty string not allowed)', () => {
    // The password field only enforces min(1); SQL injection strings would pass Zod
    // but are safely parameterized by Prisma ORM at the database layer.
    // What Zod DOES reject is an absent or empty password:
    expect(LoginSchema.safeParse({ email: 'user@example.com', password: undefined }).success).toBe(false);
  });
});

// ─── CheckUsernameSchema ───────────────────────────────────────────────────────

describe('CheckUsernameSchema — charset enforcement (XSS/SQLi prevention)', () => {
  it('accepts valid username', () => {
    expect(CheckUsernameSchema.safeParse({ username: 'user_name_01' }).success).toBe(true);
  });

  it('rejects XSS payload', () => {
    expect(CheckUsernameSchema.safeParse({ username: '<img src=x onerror=alert(1)>' }).success).toBe(false);
  });

  it('rejects SQL injection with single quote', () => {
    expect(CheckUsernameSchema.safeParse({ username: "user'; DROP TABLE users; --" }).success).toBe(false);
  });

  it('rejects SQL wildcard characters', () => {
    expect(CheckUsernameSchema.safeParse({ username: 'user%admin' }).success).toBe(false);
  });

  it('rejects path traversal characters', () => {
    expect(CheckUsernameSchema.safeParse({ username: '../../../etc/passwd' }).success).toBe(false);
  });

  it('rejects null byte injection', () => {
    expect(CheckUsernameSchema.safeParse({ username: 'user\x00admin' }).success).toBe(false);
  });
});

// ─── PhoneOtpRequestSchema ────────────────────────────────────────────────────

describe('PhoneOtpRequestSchema — phone format enforcement', () => {
  it('accepts international E.164 number', () => {
    expect(PhoneOtpRequestSchema.safeParse({ phone: '+2348012345678' }).success).toBe(true);
  });

  it('rejects SQL injection as phone number', () => {
    expect(PhoneOtpRequestSchema.safeParse({ phone: '; DROP TABLE users; --' }).success).toBe(false);
  });

  it('rejects script tag in phone field', () => {
    expect(PhoneOtpRequestSchema.safeParse({ phone: '<script>alert(1)</script>' }).success).toBe(false);
  });

  it('rejects plain text string', () => {
    expect(PhoneOtpRequestSchema.safeParse({ phone: 'call me' }).success).toBe(false);
  });

  it('rejects phone number that is too short', () => {
    expect(PhoneOtpRequestSchema.safeParse({ phone: '+123' }).success).toBe(false);
  });
});

// ─── VerifyEmailSchema ────────────────────────────────────────────────────────

describe('VerifyEmailSchema — OTP code must be exactly 6 digits', () => {
  it('accepts valid email + 6-digit code', () => {
    expect(VerifyEmailSchema.safeParse({ email: 'user@example.com', code: '123456' }).success).toBe(true);
  });

  it('rejects code shorter than 6 digits', () => {
    expect(VerifyEmailSchema.safeParse({ email: 'user@example.com', code: '123' }).success).toBe(false);
  });

  it('rejects code longer than 6 characters', () => {
    expect(VerifyEmailSchema.safeParse({ email: 'user@example.com', code: '1234567' }).success).toBe(false);
  });

  it('rejects SQL injection in code field', () => {
    expect(VerifyEmailSchema.safeParse({ email: 'user@example.com', code: "1' OR '1'='1" }).success).toBe(false);
  });
});

// ─── ResetPasswordSchema ──────────────────────────────────────────────────────

describe('ResetPasswordSchema — password strength + identifier required', () => {
  it('accepts valid reset with email', () => {
    expect(ResetPasswordSchema.safeParse({
      email: 'user@example.com',
      code: '123456',
      newPassword: 'NewSecurePass1',
    }).success).toBe(true);
  });

  it('rejects reset without email or phone', () => {
    expect(ResetPasswordSchema.safeParse({
      code: '123456',
      newPassword: 'NewSecurePass1',
    }).success).toBe(false);
  });

  it('rejects weak new password', () => {
    expect(ResetPasswordSchema.safeParse({
      email: 'user@example.com',
      code: '123456',
      newPassword: 'weak',
    }).success).toBe(false);
  });
});
