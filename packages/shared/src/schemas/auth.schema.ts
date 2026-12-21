import { z } from 'zod';


export const LoginSchema = z.object({
  email:    z.string().optional(),
  username: z.string().optional(),
  phone:    z.string().optional(),
  password: z.string().min(1, 'Password is required'),
}).refine(
  d => d.email || d.username || d.phone,
  { message: 'Please provide an email, username, or phone number', path: ['email'] },
);


export const EmailLoginSchema = z.object({
  identifier: z.string().email('Enter a valid email address'),
  password:   z.string().min(1, 'Password is required'),
});

export const UsernameLoginSchema = z.object({
  identifier: z.string().min(1, 'Username is required'),
  password:   z.string().min(1, 'Password is required'),
});

export const PhoneLoginSchema = z.object({
  identifier: z
    .string()
    .min(1, 'Phone number is required')
    .regex(/^\+?[1-9]\d{7,14}$/, 'Enter a valid phone number e.g. +2348012345678'),
  password: z.string().min(1, 'Password is required'),
});

export const RegisterSchema = z.object({
  email: z
    .email('Please enter a valid email address'),

  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(100, 'Password must be less than 100 characters'),

  firstName: z
    .string()
    .min(1, 'First name is required')
    .max(50, 'First name must be less than 50 characters')
    .trim(),

  lastName: z
    .string()
    .min(1, 'Last name is required')
    .max(50, 'Last name must be less than 50 characters')
    .trim(),

  username: z
    .string()
    .min(3, 'Username must be at least 3 characters')
    .max(30, 'Username must be less than 30 characters')
    .regex(/^[a-z0-9_]+$/, 'Only lowercase letters, numbers and underscores')
    .optional(),

  phone: z
    .string()
    .regex(/^\+?[1-9]\d{7,14}$/, 'Enter a valid phone number e.g. +2348012345678')
    .optional(),
});

export const VerifyEmailSchema = z.object({
  email: z.email('Enter a valid email address'),
  code:  z.string().length(6, 'Code must be exactly 6 digits'),
});

export const SendVerificationEmailSchema = z.object({
  email: z.email('Enter a valid email address'),
});

export const SendVerificationSmsSchema = z.object({
  phone: z
    .string()
    .regex(/^\+?[1-9]\d{7,14}$/, 'Enter a valid phone number e.g. +2348012345678'),
});

export const VerifyPhoneSchema = z.object({
  phone: z
    .string()
    .regex(/^\+?[1-9]\d{7,14}$/, 'Enter a valid phone number'),
  code: z
    .string()
    .length(6, 'Code must be exactly 6 digits'),
});

export const ForgotPasswordSchema = z.object({
  email: z.email('Enter a valid email address').optional(),
  phone: z
    .string()
    .regex(/^\+?[1-9]\d{7,14}$/, 'Enter a valid phone number')
    .optional(),
}).refine(
  d => d.email || d.phone,
  { message: 'Please provide your email or phone number' },
);

export const ResetPasswordSchema = z.object({
  email: z.email('Enter a valid email address').optional(),
  phone: z.string().optional(),
  code:  z.string().length(6, 'Code must be exactly 6 digits'),
  newPassword: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(100, 'Password must be less than 100 characters'),
}).refine(
  d => d.email || d.phone,
  { message: 'Please provide your email or phone number' },
);
export const ForgotPasswordEmailSchema = z.object({
  identifier: z.email('Enter a valid email address'),
});

export const ForgotPasswordPhoneSchema = z.object({
  identifier: z
    .string()
    .min(1, 'Phone number is required')
    .regex(/^\+?[1-9]\d{7,14}$/, 'Enter a valid phone number e.g. +2348012345678'),
});

// ── Reset Password - Method-specific schemas ──────────────────────────────────

export const ResetPasswordEmailSchema = z.object({
  identifier: z.email('Enter a valid email address'),
  code: z.string().length(6, 'Code must be exactly 6 digits'),
  newPassword: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(100, 'Password must be less than 100 characters'),
});

export const ResetPasswordPhoneSchema = z.object({
  identifier: z
    .string()
    .min(1, 'Phone number is required')
    .regex(/^\+?[1-9]\d{7,14}$/, 'Enter a valid phone number'),
  code: z.string().length(6, 'Code must be exactly 6 digits'),
  newPassword: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(100, 'Password must be less than 100 characters'),
});

export const CheckUsernameSchema = z.object({
  username: z
    .string()
    .min(3, 'Username must be at least 3 characters')
    .max(30, 'Username must be less than 30 characters')
    .regex(/^[a-z0-9_]+$/, 'Only lowercase letters, numbers and underscores'),
});

// ─── Phone-first passwordless auth ──────────────────────────────────────────
// Customer-facing marketplace flow. Step 1: request OTP. Step 2: verify OTP
// (auto-creates the user if their phone isn't registered yet).

export const PhoneOtpRequestSchema = z.object({
  phone: z
    .string()
    .min(1, 'Phone number is required')
    .regex(/^\+?[1-9]\d{7,14}$/, 'Enter a valid phone number e.g. +2348012345678'),
});

export const PhoneOtpLoginSchema = z.object({
  phone: z
    .string()
    .min(1, 'Phone number is required')
    .regex(/^\+?[1-9]\d{7,14}$/, 'Enter a valid phone number'),
  code: z
    .string()
    .min(4, 'Enter the code we sent')
    .max(8, 'Enter the code we sent'),
  // Optional — only used when auto-creating a new account
  firstName: z.string().max(50).trim().optional(),
  lastName:  z.string().max(50).trim().optional(),
});

export const SetUsernameSchema = z.object({
  username: z
    .string()
    .min(3, 'Username must be at least 3 characters')
    .max(30, 'Username must be less than 30 characters')
    .regex(/^[a-z0-9_]+$/, 'Only lowercase letters, numbers and underscores'),
});

// ── Types ──────────────────────────────────────────────────────────────────────

export type RegisterInput        = z.infer<typeof RegisterSchema>;
export type LoginInput           = z.infer<typeof LoginSchema>;
export type LoginFormValues = z.infer<typeof EmailLoginSchema>;
export type VerifyEmailInput     = z.infer<typeof VerifyEmailSchema>;
export type SendVerificationEmailInput = z.infer<typeof SendVerificationEmailSchema>;
export type SendVerificationSmsInput    = z.infer<typeof SendVerificationSmsSchema>;
export type VerifyPhoneInput     = z.infer<typeof VerifyPhoneSchema>;
export type ForgotPasswordInput  = z.infer<typeof ForgotPasswordSchema>;
export type ResetPasswordInput   = z.infer<typeof ResetPasswordSchema>;
export type CheckUsernameInput   = z.infer<typeof CheckUsernameSchema>;
export type SetUsernameInput     = z.infer<typeof SetUsernameSchema>;
export type PhoneOtpRequestInput = z.infer<typeof PhoneOtpRequestSchema>;
export type PhoneOtpLoginInput   = z.infer<typeof PhoneOtpLoginSchema>;