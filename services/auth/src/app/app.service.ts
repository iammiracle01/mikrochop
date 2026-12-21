import {
  ApiResult,
  AUTH_ERROR_CODES,
  LoginData,
  MeResponse,
  OAuthCallbackData,
  OAuthLoginPayload,
  RegisterData,
  SanitizedUser,
  SessionListData,
  AddressListData,
  TokenRefreshData,
  UsernameCheckData,
  VerifyData,
  ForgotPasswordInput,
  LoginPayload,
  RegisterInput,
  ResetPasswordInput,
  Address,
  Favorite,
  FavoriteListData,
  FavoriteType,
  PaymentMethod,
  PaymentMethodListData,
  PaymentMethodType,
  NotificationPreference,
  NotificationTopics,
  AddFavoriteInput,
  AddPaymentMethodInput,
  UpdatePaymentMethodInput,
  UpdateNotifPrefInput,
} from '@mikrochop/shared';

import { Injectable, Logger }        from '@nestjs/common';
import * as argon2                   from 'argon2';
import { MailService }               from '../lib/mail/mail.service';
import { OtpService }                from '../lib/otp/otp.service';
import { SmsService }                from '../lib/sms/sms.service';
import { TokenService }              from '../lib/token/token.service';
import { PrismaService }             from '@mikrochop/database';
import { RedisService }              from '../redis/redis.service';

const isDev = process.env.NODE_ENV !== 'production';

const ARGON2_OPTIONS: argon2.Options & { raw?: false } = {
  type:        argon2.argon2id,
  memoryCost:  isDev ? 8192  : 65536,
  timeCost:    isDev ? 1     : 3,
  parallelism: isDev ? 1     : 4,
};

function parseUserAgent(ua: string | null): string {
  if (!ua)                         return 'Unknown device';
  if (ua.includes('iPhone'))       return 'iPhone';
  if (ua.includes('iPad'))         return 'iPad';
  if (ua.includes('Android'))      return 'Android';
  if (ua.includes('Windows'))      return 'Windows PC';
  if (ua.includes('Macintosh'))    return 'Mac';
  if (ua.includes('Linux'))        return 'Linux';
  if (ua.includes('Firefox'))      return 'Firefox Browser';
  if (ua.includes('Chrome'))       return 'Chrome Browser';
  if (ua.includes('Safari'))       return 'Safari Browser';
  return 'Unknown device';
}

// Small helpers so every return site is one line
function ok<T>(data: T): { status: 'SUCCESS'; data: T } {
  return { status: 'SUCCESS', data };
}

function err(
  code: string,
  error: string,
): { status: 'ERROR'; code: string; error: string } {
  return { status: 'ERROR', code, error };
}

@Injectable()
export class AppService {
  private readonly logger = new Logger(AppService.name);

  constructor(
    private readonly prisma:        PrismaService,
    private readonly otpService:    OtpService,
    private readonly tokenService:  TokenService,
    private readonly mailService:   MailService,
    private readonly smsService:    SmsService,
    private readonly redis:         RedisService,
  ) {}

  // ─── REGISTER ────────────────────────────────────────────────────────────────

  async register(
    data: RegisterInput,
  ): Promise<ApiResult<RegisterData>> {
    const email      = data.email.toLowerCase().trim();
    const normalized = data.username ? data.username.toLowerCase().trim() : null;

    // Run all uniqueness checks + password hash in parallel (was 3 sequential queries)
    const [byEmail, byUsername, byPhone, passwordHash] = await Promise.all([
      this.prisma.user.findUnique({ where: { email }, select: { id: true } }),
      normalized
        ? this.prisma.user.findFirst({ where: { username: normalized }, select: { id: true } })
        : Promise.resolve(null),
      data.phone
        ? this.prisma.user.findUnique({ where: { phone: data.phone }, select: { id: true } })
        : Promise.resolve(null),
      argon2.hash(data.password, ARGON2_OPTIONS),
    ]);

    if (byEmail)    return err(AUTH_ERROR_CODES.EMAIL_EXISTS,    'Email already in use');
    if (byUsername) return err(AUTH_ERROR_CODES.USERNAME_TAKEN,  'Username is taken');
    if (byPhone)    return err(AUTH_ERROR_CODES.PHONE_EXISTS,    'Phone already in use');

    let user: any;
    try {
      user = await this.prisma.user.create({
        data: {
          email,
          username:  data.username
            ? data.username.toLowerCase().trim()
            : undefined,
          passwordHash,
          firstName: data.firstName.trim(),
          lastName:  data.lastName.trim(),
          phone:     data.phone,
        },
      });
    } catch (error: any) {
      if (error.code === 'P2002') {
        const field = error.meta?.target?.[0] ?? 'field';
        const codeMap: Record<string, string> = {
          email:    AUTH_ERROR_CODES.EMAIL_EXISTS,
          username: AUTH_ERROR_CODES.USERNAME_TAKEN,
          phone:    AUTH_ERROR_CODES.PHONE_EXISTS,
        };
        return err(
          codeMap[field] ?? AUTH_ERROR_CODES.REGISTRATION_FAILED,
          `${field} already in use`,
        );
      }
      this.logger.error('Registration failed', this.traceOf(error));
      return err(AUTH_ERROR_CODES.REGISTRATION_FAILED, 'Registration failed');
    }

    this.sendVerificationEmailSafe(email, user.firstName).catch(() => {});
    this.logger.log(`User registered: ${user.email}`);

    return ok<RegisterData>({ user: this.sanitize(user) });
  }

  // ─── ADMIN CREATE (teammate login account) ────────────────────────────────────
  // Called internally by the tenant service when an owner adds a teammate
  // directly. Find-or-create by email: if the email already belongs to a user we
  // reuse it (never touching their existing password) so the same person can be
  // a customer AND a teammate. Only fresh accounts get the supplied password.

  async adminCreateUser(data: {
    email:     string;
    firstName: string;
    lastName?: string;
    phone?:    string;
    password:  string;
  }): Promise<ApiResult<{ user: SanitizedUser; created: boolean }>> {
    const email = data.email.toLowerCase().trim();

    const existing = await this.prisma.user.findUnique({ where: { email } });
    if (existing) {
      return ok({ user: this.sanitize(existing), created: false });
    }

    const passwordHash = await argon2.hash(data.password, ARGON2_OPTIONS);

    try {
      const user = await this.prisma.user.create({
        data: {
          email,
          passwordHash,
          firstName:     data.firstName.trim(),
          lastName:      data.lastName?.trim(),
          phone:         data.phone || undefined,
          // Owner-created and immediately usable. They can verify their email
          // later from account settings.
          emailVerified: false,
        },
      });
      this.logger.log(`Admin-created teammate account: ${user.email}`);
      return ok({ user: this.sanitize(user), created: true });
    } catch (error: any) {
      if (error.code === 'P2002') {
        const field = error.meta?.target?.[0] ?? 'field';
        const codeMap: Record<string, string> = {
          email:    AUTH_ERROR_CODES.EMAIL_EXISTS,
          username: AUTH_ERROR_CODES.USERNAME_TAKEN,
          phone:    AUTH_ERROR_CODES.PHONE_EXISTS,
        };
        return err(
          codeMap[field] ?? AUTH_ERROR_CODES.REGISTRATION_FAILED,
          `${field} already in use`,
        );
      }
      this.logger.error('Admin user creation failed', this.traceOf(error));
      return err(AUTH_ERROR_CODES.REGISTRATION_FAILED, 'Could not create account');
    }
  }

  // ─── LOGIN ───────────────────────────────────────────────────────────────────

  async login(data: LoginPayload): Promise<ApiResult<LoginData>> {
    const identifier = (
      data.email ?? data.username ?? data.phone ?? ''
    ).toLowerCase().trim();

    // Rate-limit check (Redis) and user lookup (DB) are independent — run in parallel
    const [loginLimit, user] = await Promise.all([
      this.tokenService.checkLoginLimit(identifier),
      this.findUserByIdentifier(data.email, data.username, data.phone),
    ]);

    if (!loginLimit.allowed) {
      return err(
        AUTH_ERROR_CODES.RATE_LIMITED,
        `Too many login attempts. Try again in ${loginLimit.retryAfter} seconds.`,
      );
    }

    if (!user || !user.passwordHash) {
      await argon2.hash('dummy-password-constant-time', ARGON2_OPTIONS);
      return err(AUTH_ERROR_CODES.INVALID_CREDENTIALS, 'Invalid credentials');
    }

    const passwordValid = await argon2.verify(user.passwordHash, data.password);
    if (!passwordValid) {
      return err(AUTH_ERROR_CODES.INVALID_CREDENTIALS, 'Invalid credentials');
    }

    if (user.status === 'BANNED') {
      return err(AUTH_ERROR_CODES.ACCOUNT_BANNED, 'Account has been banned');
    }
    if (user.status === 'SUSPENDED') {
      return err(AUTH_ERROR_CODES.ACCOUNT_SUSPENDED, 'Account is suspended');
    }

    if (!user.emailVerified) {
      await this.trySendVerificationOtp(user);
      return err(
        AUTH_ERROR_CODES.EMAIL_NOT_VERIFIED,
        'Email not verified',
      );
    }

    const tokens = await this.tokenService.generateTokenPair(
      user, data.ipAddress, data.userAgent,
    );

    this.prisma.user.update({
      where: { id: user.id },
      data:  { lastLoginAt: new Date(), lastLoginIp: data.ipAddress },
    }).catch(() => {/* non-critical */});

    this.logger.log(`Login: ${user.email}`);

    return ok<LoginData>({
      accessToken:  tokens.accessToken,
      refreshToken: tokens.refreshToken,
      user:         this.sanitize(user),
    });
  }

  // ─── OAUTH ───────────────────────────────────────────────────────────────────

  async issueOAuthCode(accessToken: string): Promise<{ code: string }> {
    const code = crypto.randomUUID();
    await this.redis.set(`oauth:code:${code}`, accessToken, 300);
    return { code };
  }

  async exchangeOAuthCode(
    code: string,
  ): Promise<ApiResult<{ accessToken: string }>> {
    const key         = `oauth:code:${code}`;
    const accessToken = await this.redis.get(key);

    if (!accessToken) {
      return err(AUTH_ERROR_CODES.OAUTH_CODE_INVALID, 'Invalid or expired code');
    }

    await this.redis.del(key);
    return ok({ accessToken });
  }

  async oauthLogin(
    data: OAuthLoginPayload,
  ): Promise<ApiResult<OAuthCallbackData>> {
    const email = data.email.toLowerCase().trim();

    // Single query: check both providerId and email in parallel
    const [byProvider, byEmail] = await Promise.all([
      this.prisma.user.findFirst({ where: { provider: data.provider, providerId: data.providerId } }),
      this.prisma.user.findUnique({ where: { email } }),
    ]);

    let user = byProvider;
    let isNewUser = false;

    if (!user) {
      if (byEmail) {
        if (byEmail.provider === 'LOCAL') {
          user = await this.prisma.user.update({
            where: { id: byEmail.id },
            data: {
              provider:      data.provider,
              providerId:    data.providerId,
              emailVerified: true,
              avatar:        byEmail.avatar || data.avatar,
            },
          });
          this.logger.log(`Linked ${data.provider} to: ${email}`);
        } else {
          return err(
            AUTH_ERROR_CODES.PROVIDER_CONFLICT,
            `Email already registered with ${byEmail.provider}`,
          );
        }
      } else {
        user = await this.prisma.user.create({
          data: {
            email,
            firstName:     data.firstName?.trim() || this.extractFirstName(email),
            lastName:      data.lastName?.trim()  || 'User',
            avatar:        data.avatar,
            provider:      data.provider,
            providerId:    data.providerId,
            emailVerified: true,
          },
        });
        isNewUser = true;
        this.logger.log(`New OAuth user via ${data.provider}: ${email}`);
      }
    }

    if (user.status === 'BANNED') {
      return err(AUTH_ERROR_CODES.ACCOUNT_BANNED, 'Account has been banned');
    }
    if (user.status === 'SUSPENDED') {
      return err(AUTH_ERROR_CODES.ACCOUNT_SUSPENDED, 'Account is suspended');
    }

    const tokens = await this.tokenService.generateTokenPair(
      user, data.ipAddress, data.userAgent,
    );

    // Fire-and-forget — lastLoginAt doesn't block the response
    this.prisma.user.update({
      where: { id: user.id },
      data:  { lastLoginAt: new Date(), lastLoginIp: data.ipAddress },
    }).catch(() => {/* non-critical */});

    const { code } = await this.issueOAuthCode(tokens.accessToken);

    return ok<OAuthCallbackData>({
      code,
      refreshToken: tokens.refreshToken,
      isNewUser,
      user: this.sanitize(user),
    });
  }

  // ─── PHONE VERIFICATION ───────────────────────────────────────────────────────

  async sendVerificationSms(
    phone: string,
  ): Promise<{ status: 'SUCCESS' }> {
    // Always return SUCCESS — never leak whether phone exists
    const user = await this.prisma.user.findUnique({ where: { phone } });
    if (!user || user.phoneVerified) return { status: 'SUCCESS' };

    const cooldown = await this.otpService.checkCooldown('phone-verification', phone);
    if (!cooldown.allowed) return { status: 'SUCCESS' };

    const sendLimit = await this.otpService.checkSendLimit(`phone-verification:${phone}`);
    if (!sendLimit.allowed) return { status: 'SUCCESS' };

    try {
      const code   = await this.otpService.createOtp('phone-verification', phone);
      const result = await this.smsService.sendVerificationSms(phone, code);
      if (!result.success) {
        this.logger.error(`SMS send failed: ${result.error}`);
      }
    } catch (error) {
      this.logger.error(`SMS OTP error for ${phone}`, this.traceOf(error));
    }

    return { status: 'SUCCESS' };
  }

  async verifyPhone(
    phone: string,
    code:  string,
  ): Promise<ApiResult<VerifyData>> {
    const verifyLimit = await this.otpService.checkVerifyLimit(
      `verify-phone:${phone}`,
    );
    if (!verifyLimit.allowed) {
      return err(AUTH_ERROR_CODES.TOO_MANY_ATTEMPTS, 'Too many attempts');
    }

    const result = await this.otpService.verifyOtp('phone-verification', phone, code);
    if (!result.valid) {
      return err(
        result.expired
          ? AUTH_ERROR_CODES.OTP_EXPIRED
          : AUTH_ERROR_CODES.OTP_INVALID,
           result.error ?? 'Verification failed',
      );
    }

    const user = await this.prisma.user.update({
      where: { phone },
      data:  { phoneVerified: true },
    });

    this.logger.log(`Phone verified: ${phone}`);
    return ok<VerifyData>({ user: this.sanitize(user) });
  }

  // ─── PHONE-FIRST PASSWORDLESS AUTH ───────────────────────────────────────────
  // Used by the consumer marketplace dialog. Works for new + existing users:
  //   requestPhoneOtp → sends SMS regardless of whether the user exists
  //   phoneOtpLogin   → verifies code, signs in (or creates user + signs in)

  /**
   * Sends a login OTP to the phone. Idempotent — always returns SUCCESS
   * (we never leak whether the phone is registered).
   * Separate scope from `phone-verification` to avoid colliding with the
   * post-signup phone-verification flow.
   */
  async requestPhoneOtp(
    phone: string,
  ): Promise<{ status: 'SUCCESS'; isNewUser: boolean }> {
    // Tell the client whether this phone is already registered so the
    // sign-in dialog can skip the "what's your name?" step for returning
    // users. We still always return SUCCESS to keep rate-limit / cooldown
    // behavior opaque.
    const existing = await this.prisma.user.findUnique({
      where:  { phone },
      select: { id: true },
    });
    const isNewUser = !existing;

    const cooldown = await this.otpService.checkCooldown('phone-login', phone);
    if (!cooldown.allowed) return { status: 'SUCCESS', isNewUser };

    const sendLimit = await this.otpService.checkSendLimit(`phone-login:${phone}`);
    if (!sendLimit.allowed) return { status: 'SUCCESS', isNewUser };

    try {
      const code   = await this.otpService.createOtp('phone-login', phone);
      const result = await this.smsService.sendVerificationSms(phone, code);
      if (!result.success) {
        this.logger.error(`SMS login OTP send failed: ${result.error}`);
      }
    } catch (error) {
      this.logger.error(`SMS login OTP error for ${phone}`, this.traceOf(error));
    }

    return { status: 'SUCCESS', isNewUser };
  }

  /**
   * Verifies the login OTP. If a user with this phone exists, signs them in.
   * Otherwise creates a new user (passwordless) with the supplied name and
   * signs them in. Returns LoginData with tokens.
   */
  async phoneOtpLogin(data: {
    phone:      string;
    code:       string;
    firstName?: string;
    lastName?:  string;
    ipAddress?: string;
    userAgent?: string;
  }): Promise<ApiResult<LoginData>> {
    const verifyLimit = await this.otpService.checkVerifyLimit(
      `phone-login:${data.phone}`,
    );
    if (!verifyLimit.allowed) {
      return err(AUTH_ERROR_CODES.TOO_MANY_ATTEMPTS, 'Too many attempts');
    }

    const result = await this.otpService.verifyOtp(
      'phone-login', data.phone, data.code,
    );
    if (!result.valid) {
      return err(
        result.expired
          ? AUTH_ERROR_CODES.OTP_EXPIRED
          : AUTH_ERROR_CODES.OTP_INVALID,
        result.error ?? 'Verification failed',
      );
    }

    // Find or create the user.
    let user = await this.prisma.user.findUnique({
      where: { phone: data.phone },
    });

    if (!user) {
      // Auto-create — passwordless, email-less account. The user can add
      // an email later from /profile. firstName defaults to "Customer" so
      // greetings still work; lastName stays null until the user fills it in.
      const firstName =
        (data.firstName ?? '').trim() ||
        `Customer ${data.phone.slice(-4)}`;
      const lastName = (data.lastName ?? '').trim() || null;

      user = await this.prisma.user.create({
        data: {
          email:         null,
          phone:         data.phone,
          firstName,
          lastName,
          phoneVerified: true,
          emailVerified: false,
          provider:      'LOCAL',
          status:        'ACTIVE',
          role:          'USER',
        },
      });

      this.logger.log(`Phone-first signup: ${data.phone} → ${user.id}`);
    } else {
      // Existing user — ensure phoneVerified is true (fire-and-forget, non-blocking)
      if (!user.phoneVerified) {
        this.prisma.user.update({
          where: { id: user.id },
          data:  { phoneVerified: true },
        }).catch(() => {/* non-critical */});
      }
    }

    if (user.status === 'BANNED') {
      return err(AUTH_ERROR_CODES.ACCOUNT_BANNED, 'Account has been banned');
    }
    if (user.status === 'SUSPENDED') {
      return err(AUTH_ERROR_CODES.ACCOUNT_SUSPENDED, 'Account is suspended');
    }

    const tokens = await this.tokenService.generateTokenPair(
      user, data.ipAddress, data.userAgent,
    );

    this.prisma.user.update({
      where: { id: user.id },
      data:  { lastLoginAt: new Date(), lastLoginIp: data.ipAddress },
    }).catch(() => {/* non-critical */});

    this.logger.log(`Phone OTP login: ${data.phone}`);

    return ok<LoginData>({
      accessToken:  tokens.accessToken,
      refreshToken: tokens.refreshToken,
      user:         this.sanitize(user),
    });
  }

  // ─── EMAIL VERIFICATION ───────────────────────────────────────────────────────

  async verifyEmail(
    email: string,
    code:  string,
  ): Promise<ApiResult<VerifyData>> {
    const normalizedEmail = email.toLowerCase().trim();

    const verifyLimit = await this.otpService.checkVerifyLimit(
      `verify:${normalizedEmail}`,
    );
    if (!verifyLimit.allowed) {
      return err(AUTH_ERROR_CODES.TOO_MANY_ATTEMPTS, 'Too many attempts');
    }

    const result = await this.otpService.verifyOtp(
      'email-verification', normalizedEmail, code,
    );
    if (!result.valid) {
      return err(
        result.expired
          ? AUTH_ERROR_CODES.OTP_EXPIRED
          : AUTH_ERROR_CODES.OTP_INVALID,
          result.error ?? 'Verification failed',
      );
    }

    const user = await this.prisma.user.update({
      where: { email: normalizedEmail },
      data:  { emailVerified: true },
    });

    this.logger.log(`Email verified: ${normalizedEmail}`);
    return ok<VerifyData>({ user: this.sanitize(user) });
  }

  async sendVerificationEmail(email: string): Promise<{ status: 'SUCCESS' }> {
    const normalizedEmail = email.toLowerCase().trim();

    const user = await this.prisma.user.findUnique({
      where: { email: normalizedEmail },
    });
    if (!user || user.emailVerified) return { status: 'SUCCESS' };

    const cooldown = await this.otpService.checkCooldown(
      'email-verification', normalizedEmail,
    );
    if (!cooldown.allowed) return { status: 'SUCCESS' };

    const sendLimit = await this.otpService.checkSendLimit(
      `email-verification:${normalizedEmail}`,
    );
    if (!sendLimit.allowed) return { status: 'SUCCESS' };

    try {
      const code = await this.otpService.createOtp(
        'email-verification', normalizedEmail,
      );
      await this.mailService.sendVerificationEmail(
        normalizedEmail, code, user.firstName,
      );
    } catch (error) {
      this.logger.error('Resend verification email failed', this.traceOf(error));
    }

    return { status: 'SUCCESS' };
  }

  // ─── FORGOT / RESET PASSWORD ──────────────────────────────────────────────────

  async forgotPassword(
    data: ForgotPasswordInput,
  ): Promise<{ status: 'SUCCESS' }> {
    // Always SUCCESS — never leak account existence
    const identifier = data.email
      ? data.email.toLowerCase().trim()
      : data.phone;
    const type = data.email ? 'email' : 'phone';

    if (!identifier) return { status: 'SUCCESS' };

    const user = data.email
      ? await this.prisma.user.findUnique({ where: { email: identifier } })
      : await this.prisma.user.findUnique({ where: { phone: identifier } });

    if (!user) return { status: 'SUCCESS' };

    const cooldown = await this.otpService.checkCooldown(
      'password-reset', identifier,
    );
    if (!cooldown.allowed) return { status: 'SUCCESS' };

    const sendLimit = await this.otpService.checkSendLimit(
      `password-reset:${identifier}`,
    );
    if (!sendLimit.allowed) return { status: 'SUCCESS' };

    try {
      const code = await this.otpService.createOtp('password-reset', identifier);
      if (type === 'email') {
        if (!user.email) {
          this.logger.warn(`Password reset requested for user ${user.id} with no email on file`);
          return { status: 'SUCCESS' };
        }
        await this.mailService.sendPasswordResetEmail(
          user.email, code, user.firstName,
        );
      } else {
        await this.smsService.sendPasswordResetSms(data.phone!, code);
      }
      this.logger.log(`Password reset OTP → ${identifier} via ${type}`);
    } catch (error) {
      this.logger.error(`Reset OTP send failed: ${identifier}`, this.traceOf(error));
    }

    return { status: 'SUCCESS' };
  }

  async resetPassword(
    data: ResetPasswordInput,
  ): Promise<ApiResult<void>> {
    const identifier = data.email
      ? data.email.toLowerCase().trim()
      : data.phone;

    if (!identifier) {
      return err(AUTH_ERROR_CODES.VALIDATION_ERROR, 'Email or phone is required');
    }

    const verifyLimit = await this.otpService.checkVerifyLimit(
      `reset:${identifier}`,
    );
    if (!verifyLimit.allowed) {
      return err(AUTH_ERROR_CODES.TOO_MANY_ATTEMPTS, 'Too many attempts');
    }

    const otpResult = await this.otpService.verifyOtp(
      'password-reset', identifier, data.code,
    );
    if (!otpResult.valid) {
      return err(
        otpResult.expired
          ? AUTH_ERROR_CODES.OTP_EXPIRED
          : AUTH_ERROR_CODES.OTP_INVALID,
        otpResult.error!,
      );
    }

    const existingUser = data.email
      ? await this.prisma.user.findUnique({
          where: { email: data.email.toLowerCase().trim() },
        })
      : await this.prisma.user.findUnique({ where: { phone: data.phone! } });

    if (!existingUser) {
      return err(AUTH_ERROR_CODES.USER_NOT_FOUND, 'User not found');
    }

    if (existingUser.passwordHash) {
      const isSame = await argon2.verify(
        existingUser.passwordHash, data.newPassword,
      );
      if (isSame) {
        return err(AUTH_ERROR_CODES.SAME_PASSWORD, 'Same as current password');
      }
    }

    const passwordHash = await argon2.hash(data.newPassword, ARGON2_OPTIONS);

    const user = data.email
      ? await this.prisma.user.update({
          where: { email: data.email.toLowerCase().trim() },
          data:  { passwordHash },
        })
      : await this.prisma.user.update({
          where: { phone: data.phone! },
          data:  { passwordHash },
        });

    // Revoke sessions and invalidate OTPs in parallel — independent operations
    await Promise.all([
      this.tokenService.revokeAllUserTokens(user.id),
      this.otpService.invalidateAllUserOtps(user.email, user.phone ?? undefined),
    ]);

    this.logger.log(`Password reset: ${user.id}`);
    return ok(undefined);
  }

  // ─── USERNAME ────────────────────────────────────────────────────────────────

  async checkUsername(username: string): Promise<UsernameCheckData> {
    const normalized = username.toLowerCase().trim();
    const existing   = await this.prisma.user.findFirst({
      where: { username: normalized },
    });
    return { available: !existing };
  }

  async setUsername(
    userId:   string,
    username: string,
  ): Promise<ApiResult<VerifyData>> {
    const normalized = username.toLowerCase().trim();
    if (!normalized) {
      return err(AUTH_ERROR_CODES.VALIDATION_ERROR, 'Username cannot be empty');
    }

    try {
      const user = await this.prisma.user.update({
        where: { id: userId },
        data:  { username: normalized },
      });
      this.logger.log(`Username set: ${normalized} for ${userId}`);
      return ok<VerifyData>({ user: this.sanitize(user) });
    } catch (error: any) {
      if (error.code === 'P2002') {
        return err(AUTH_ERROR_CODES.USERNAME_TAKEN, 'Username already taken');
      }
      this.logger.error(`Username set failed: ${userId}`, this.traceOf(error));
      return err(AUTH_ERROR_CODES.UPDATE_FAILED, 'Failed to set username');
    }
  }

  // ─── TOKEN REFRESH ────────────────────────────────────────────────────────────

  async refreshTokens(
    userId:       string,
    sessionId:    string,
    refreshToken: string,
    ipAddress?:   string,
    userAgent?:   string,
  ): Promise<ApiResult<TokenRefreshData>> {
    if (!userId || !sessionId || !refreshToken) {
      return err(AUTH_ERROR_CODES.VALIDATION_ERROR, 'Missing token fields');
    }

    const validation = await this.tokenService.validateRefreshToken(
      sessionId, refreshToken,
    );
    if (!validation.valid) {
      return err(AUTH_ERROR_CODES.TOKEN_INVALID, validation.error!);
    }

    // Revoke old session and fetch user in parallel — both need sessionId/userId which we have
    const [, user] = await Promise.all([
      this.tokenService.revokeToken(sessionId),
      this.prisma.user.findUnique({ where: { id: userId } }),
    ]);

    if (!user) {
      return err(AUTH_ERROR_CODES.USER_NOT_FOUND, 'User not found');
    }

    const tokens = await this.tokenService.generateTokenPair(
      user, ipAddress, userAgent,
    );

    return ok<TokenRefreshData>({
      accessToken:  tokens.accessToken,
      refreshToken: tokens.refreshToken,
      user:         this.sanitize(user),
    });
  }

  async validateToken(
    token: string,
  ): Promise<{ valid: boolean; userId?: string }> {
    return this.tokenService.validateAccessToken(token);
  }

  // ─── LOGOUT ──────────────────────────────────────────────────────────────────

  async logout(sessionId: string): Promise<{ status: 'SUCCESS' }> {
    if (!sessionId) {
      this.logger.warn('logout — no sessionId');
      return { status: 'SUCCESS' };
    }
    await this.tokenService.revokeToken(sessionId);
    this.logger.log(`Session revoked: ${sessionId}`);
    return { status: 'SUCCESS' };
  }

  async logoutAll(userId: string): Promise<{ status: 'SUCCESS' }> {
    if (!userId) {
      this.logger.warn('logoutAll — no userId');
      return { status: 'SUCCESS' };
    }
    await this.tokenService.revokeAllUserTokens(userId);
    return { status: 'SUCCESS' };
  }

  // ─── GET ME ──────────────────────────────────────────────────────────────────

  async getMe(userId: string): Promise<MeResponse | null> {
    if (!userId) return null;

    const user = await this.prisma.user.findUnique({
      where:   { id: userId },
      include: {
        memberships: {
          where:   { status: 'ACTIVE' },
          include: {
            tenant: {
              select: {
                id:           true,
                name:         true,
                slug:         true,
                logo:         true,
                businessType: true,
              },
            },
          },
        },
        // Safety net: if a tenant was created (ownerId points at this
        // user) but the matching TenantMember row didn't materialise for
        // some reason, we still want `/auth/me` to surface that tenant
        // so the owner isn't asked to onboard a new store. Memberships
        // are merged below — owned-tenants only fill in gaps.
        ownedTenants: {
          select: {
            id:           true,
            name:         true,
            slug:         true,
            logo:         true,
            businessType: true,
          },
        },
      },
    });

    if (!user) return null;

    // Merge memberships with owned tenants, preferring the membership
    // entry (it carries role + position). De-dupe by tenantId.
    const tenantsById = new Map<string, MeResponse['tenants'][number]>();

    for (const m of user.memberships) {
      tenantsById.set(m.tenant.id, {
        tenantId:     m.tenant.id,
        name:         m.tenant.name,
        slug:         m.tenant.slug,
        logo:         m.tenant.logo,
        businessType: m.tenant.businessType,
        role:         m.role,
        position:     m.position,
      });
    }

    for (const owned of user.ownedTenants) {
      if (tenantsById.has(owned.id)) continue;
      this.logger.warn(
        `User ${userId} owns tenant ${owned.slug} but has no ACTIVE membership — surfacing via owner relation`,
      );
      tenantsById.set(owned.id, {
        tenantId:     owned.id,
        name:         owned.name,
        slug:         owned.slug,
        logo:         owned.logo,
        businessType: owned.businessType,
        role:         'OWNER',
        position:     null,
      });
    }

    return {
      ...this.sanitize(user),
      tenants: [...tenantsById.values()],
    };
  }

  // ─── FIND ────────────────────────────────────────────────────────────────────

  async findById(userId: string): Promise<SanitizedUser | null> {
    if (!userId) return null;
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    return user ? this.sanitize(user) : null;
  }

  async findByEmail(email: string): Promise<SanitizedUser | null> {
    if (!email) return null;
    const user = await this.prisma.user.findUnique({
      where: { email: email.toLowerCase().trim() },
    });
    return user ? this.sanitize(user) : null;
  }

  // ─── PROFILE ─────────────────────────────────────────────────────────────────

  async updateProfile(
    userId:  string,
    updates: {
      firstName?: string;
      lastName?:  string | null;
      phone?:     string | null;
      email?:     string | null;
      avatar?:    string | null;
    },
  ): Promise<ApiResult<VerifyData>> {
    try {
      if (updates.phone) {
        const existing = await this.prisma.user.findFirst({
          where: { phone: updates.phone, NOT: { id: userId } },
        });
        if (existing) {
          return err(AUTH_ERROR_CODES.PHONE_IN_USE, 'Phone already in use');
        }
      }

      if (updates.email) {
        const existing = await this.prisma.user.findFirst({
          where: { email: updates.email, NOT: { id: userId } },
        });
        if (existing) {
          return err(AUTH_ERROR_CODES.EMAIL_IN_USE, 'Email already in use');
        }
      }

      const data: Record<string, any> = {};
      if (updates.firstName !== undefined) data.firstName = updates.firstName.trim();
      if (updates.lastName  !== undefined) {
        // Empty string → null so the field shows as "not set" in UI.
        const trimmed = (updates.lastName ?? '').trim();
        data.lastName = trimmed.length === 0 ? null : trimmed;
      }
      if (updates.avatar    !== undefined) data.avatar    = updates.avatar;
      if (updates.phone     !== undefined) {
        data.phone         = updates.phone;
        data.phoneVerified = false;
      }
      if (updates.email     !== undefined) {
        // Empty string / null → null. Changing email always requires re-verification.
        const trimmed = (updates.email ?? '').trim().toLowerCase();
        data.email         = trimmed.length === 0 ? null : trimmed;
        data.emailVerified = false;
      }

      const user = await this.prisma.user.update({
        where: { id: userId },
        data,
      });

      this.logger.log(`Profile updated: ${userId}`);
      return ok<VerifyData>({ user: this.sanitize(user) });
    } catch (error: any) {
      if (error.code === 'P2002') {
        const target = (error.meta?.target as string[] | undefined)?.join(',') ?? '';
        if (target.includes('email')) {
          return err(AUTH_ERROR_CODES.EMAIL_IN_USE, 'Email already in use');
        }
        return err(AUTH_ERROR_CODES.PHONE_IN_USE, 'Phone already in use');
      }
      this.logger.error(`Profile update failed: ${userId}`, this.traceOf(error));
      return err(AUTH_ERROR_CODES.UPDATE_FAILED, 'Profile update failed');
    }
  }

  async updateAvatar(
    userId: string,
    avatar: string,
  ): Promise<ApiResult<VerifyData>> {
    try {
      const user = await this.prisma.user.update({
        where: { id: userId },
        data:  { avatar },
      });
      return ok<VerifyData>({ user: this.sanitize(user) });
    } catch (error) {
      this.logger.error(`Avatar update failed: ${userId}`, this.traceOf(error));
      return err(AUTH_ERROR_CODES.UPDATE_FAILED, 'Avatar update failed');
    }
  }

  // ─── ADDRESSES ───────────────────────────────────────────────────────────────

  async listAddresses(userId: string): Promise<ApiResult<AddressListData>> {
    const addresses = await this.prisma.address.findMany({
      where:   { userId },
      orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }],
    });
    return ok<AddressListData>({
      addresses: addresses.map(this.sanitizeAddress),
    });
  }

  async addAddress(
    userId: string,
    data: {
      label?:      string;
      street:      string;
      city:        string;
      state?:      string;
      country:     string;
      postalCode?: string;
      latitude?:   number;
      longitude?:  number;
      isDefault?:  boolean;
    },
  ): Promise<ApiResult<{ address: Address }>> {
    if (data.isDefault) {
      await this.prisma.address.updateMany({
        where: { userId },
        data:  { isDefault: false },
      });
    }

    const count     = await this.prisma.address.count({ where: { userId } });
    const isDefault = data.isDefault ?? count === 0;

    const address = await this.prisma.address.create({
      data: { userId, ...data, isDefault },
    });

    this.logger.log(`Address added: ${address.id} for ${userId}`);
    return ok({ address: this.sanitizeAddress(address) });
  }

  async updateAddress(
    userId:    string,
    addressId: string,
    data:      Partial<{
      label:      string;
      street:     string;
      city:       string;
      state:      string;
      country:    string;
      postalCode: string;
      latitude:   number;
      longitude:  number;
      isDefault:  boolean;
    }>,
  ): Promise<ApiResult<{ address: Address }>> {
    const existing = await this.prisma.address.findFirst({
      where: { id: addressId, userId },
    });
    if (!existing) {
      return err(AUTH_ERROR_CODES.ADDRESS_NOT_FOUND, 'Address not found');
    }

    if (data.isDefault) {
      await this.prisma.address.updateMany({
        where: { userId, NOT: { id: addressId } },
        data:  { isDefault: false },
      });
    }

    const address = await this.prisma.address.update({
      where: { id: addressId },
      data,
    });

    return ok({ address: this.sanitizeAddress(address) });
  }

  async deleteAddress(
    userId:    string,
    addressId: string,
  ): Promise<ApiResult<void>> {
    const existing = await this.prisma.address.findFirst({
      where: { id: addressId, userId },
    });
    if (!existing) {
      return err(AUTH_ERROR_CODES.ADDRESS_NOT_FOUND, 'Address not found');
    }

    await this.prisma.address.delete({ where: { id: addressId } });

    if (existing.isDefault) {
      const next = await this.prisma.address.findFirst({
        where:   { userId },
        orderBy: { createdAt: 'desc' },
      });
      if (next) {
        await this.prisma.address.update({
          where: { id: next.id },
          data:  { isDefault: true },
        });
      }
    }

    return ok(undefined);
  }

  // ─── CHANGE PASSWORD ──────────────────────────────────────────────────────────

  async changePassword(
    userId:          string,
    currentPassword: string,
    newPassword:     string,
  ): Promise<ApiResult<void>> {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });

    if (!user || !user.passwordHash) {
      return err(AUTH_ERROR_CODES.USER_NOT_FOUND, 'User not found');
    }

    const valid = await argon2.verify(user.passwordHash, currentPassword);
    if (!valid) {
      return err(AUTH_ERROR_CODES.WRONG_PASSWORD, 'Current password is incorrect');
    }

    const isSame = await argon2.verify(user.passwordHash, newPassword);
    if (isSame) {
      return err(AUTH_ERROR_CODES.SAME_PASSWORD, 'Same as current password');
    }

    await this.prisma.user.update({
      where: { id: userId },
      data:  { passwordHash: await argon2.hash(newPassword, ARGON2_OPTIONS) },
    });

    await this.tokenService.revokeAllUserTokens(userId);
    this.logger.log(`Password changed: ${userId}`);
    return ok(undefined);
  }

  // ─── SESSIONS ────────────────────────────────────────────────────────────────

  async listSessions(userId: string): Promise<ApiResult<SessionListData>> {
    const rows = await this.prisma.refreshToken.findMany({
      where: {
        userId,
        revokedAt: null,
        expiresAt: { gt: new Date() },
      },
      select: {
        id:        true,
        userAgent: true,
        ipAddress: true,
        createdAt: true,
        expiresAt: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    return ok<SessionListData>({
      sessions: rows.map((s) => ({
        id:        s.id,
        device:    parseUserAgent(s.userAgent),
        ipAddress: s.ipAddress,
        // Serialize dates consistently
        createdAt: s.createdAt.toISOString(),
        expiresAt: s.expiresAt.toISOString(),
      })),
    });
  }

  async revokeSession(
    userId:    string,
    sessionId: string,
  ): Promise<ApiResult<void>> {
    const session = await this.prisma.refreshToken.findFirst({
      where: { id: sessionId, userId, revokedAt: null },
    });

    if (!session) {
      return err(AUTH_ERROR_CODES.SESSION_NOT_FOUND, 'Session not found');
    }

    await this.prisma.refreshToken.update({
      where: { id: sessionId },
      data:  { revokedAt: new Date() },
    });

    this.logger.log(`Session revoked: ${sessionId} for ${userId}`);
    return ok(undefined);
  }

  // ─── PRIVATE ─────────────────────────────────────────────────────────────────

  private async trySendVerificationOtp(user: any): Promise<void> {
    try {
      const cooldown = await this.otpService.checkCooldown(
        'email-verification', user.email,
      );
      if (!cooldown.allowed) return;

      const sendLimit = await this.otpService.checkSendLimit(
        `email-verification:${user.email}`,
      );
      if (!sendLimit.allowed) return;

      const code = await this.otpService.createOtp(
        'email-verification', user.email,
      );
      await this.mailService.sendVerificationEmail(
        user.email, code, user.firstName,
      );
    } catch (error) {
      this.logger.error(
        `Verification email failed: ${user.email}`, this.traceOf(error),
      );
    }
  }

  private async sendVerificationEmailSafe(
    email: string, firstName: string,
  ): Promise<void> {
    try {
      const cooldown = await this.otpService.checkCooldown(
        'email-verification', email,
      );
      if (!cooldown.allowed) return;

      const sendLimit = await this.otpService.checkSendLimit(
        `email-verification:${email}`,
      );
      if (!sendLimit.allowed) return;

      const code = await this.otpService.createOtp('email-verification', email);
      await this.mailService.sendVerificationEmail(email, code, firstName);
    } catch (error) {
      this.logger.error(
        `Verification email failed: ${email}`, this.traceOf(error),
      );
    }
  }

  private async findUserByIdentifier(
    email?:    string,
    username?: string,
    phone?:    string,
  ) {
    if (email) {
      return this.prisma.user.findUnique({
        where: { email: email.toLowerCase().trim() },
      });
    }
    if (username) {
      return this.prisma.user.findFirst({
        where: { username: username.toLowerCase().trim() },
      });
    }
    if (phone) {
      return this.prisma.user.findUnique({ where: { phone } });
    }
    return null;
  }

  private extractFirstName(email: string): string {
    const local    = email.split('@')[0] ?? '';
    const namePart = (local.split(/[._\-+]/)[0] ?? '').replace(/\d+/g, '');
    if (!namePart || namePart.length < 2) return 'User';
    return namePart.charAt(0).toUpperCase() + namePart.slice(1).toLowerCase();
  }

  private traceOf(error: unknown): string | undefined {
    if (error instanceof Error) return error.stack ?? error.message;
    if (typeof error === 'string') return error;
    try { return JSON.stringify(error); } catch { return String(error); }
  }

  // Dates → ISO strings so they survive JSON serialization over the wire
  private sanitize(user: any): SanitizedUser {
    return {
      id:            user.id,
      email:         user.email,
      username:      user.username      ?? null,
      firstName:     user.firstName,
      lastName:      user.lastName,
      phone:         user.phone         ?? null,
      avatar:        user.avatar        ?? null,
      role:          user.role,
      emailVerified: user.emailVerified,
      phoneVerified: user.phoneVerified,
      status:        user.status,
      provider:      user.provider,
      createdAt:     user.createdAt instanceof Date
        ? user.createdAt.toISOString()
        : user.createdAt,
      updatedAt:     user.updatedAt instanceof Date
        ? user.updatedAt.toISOString()
        : user.updatedAt,
    };
  }

  private sanitizeAddress(a: any): Address {
    return {
      id:            a.id,
      label:         a.label        ?? undefined,
      street:        a.street,
      city:          a.city,
      state:         a.state        ?? undefined,
      country:       a.country,
      postalCode:    a.postalCode   ?? undefined,
      latitude:      a.latitude     ?? undefined,
      longitude:     a.longitude    ?? undefined,
      instructions:  a.instructions ?? undefined,
      isDefault:     a.isDefault,
      createdAt:     a.createdAt instanceof Date
        ? a.createdAt.toISOString()
        : a.createdAt,
      updatedAt:     a.updatedAt instanceof Date
        ? a.updatedAt.toISOString()
        : a.updatedAt,
    };
  }

  private sanitizeFavorite(f: any): Favorite {
    return {
      id:            f.id,
      type:          f.type as FavoriteType,
      tenantId:      f.tenantId      ?? null,
      productId:     f.productId     ?? null,
      snapshotName:  f.snapshotName  ?? null,
      snapshotImage: f.snapshotImage ?? null,
      createdAt:     f.createdAt instanceof Date
        ? f.createdAt.toISOString()
        : f.createdAt,
    };
  }

  private sanitizePaymentMethod(p: any): PaymentMethod {
    return {
      id:               p.id,
      provider:         p.provider,
      type:             p.type as PaymentMethodType,
      brand:            p.brand            ?? null,
      last4:            p.last4            ?? null,
      expMonth:         p.expMonth         ?? null,
      expYear:          p.expYear          ?? null,
      walletLabel:      p.walletLabel      ?? null,
      bankName:         p.bankName         ?? null,
      bankAccountLast4: p.bankAccountLast4 ?? null,
      holderName:       p.holderName       ?? null,
      nickname:         p.nickname         ?? null,
      isDefault:        p.isDefault,
      isActive:         p.isActive,
      createdAt:        p.createdAt instanceof Date
        ? p.createdAt.toISOString()
        : p.createdAt,
      updatedAt:        p.updatedAt instanceof Date
        ? p.updatedAt.toISOString()
        : p.updatedAt,
    };
  }

  private sanitizeNotifPref(p: any): NotificationPreference {
    return {
      topics:            (p.topics ?? {}) as NotificationTopics,
      quietHoursEnabled: !!p.quietHoursEnabled,
      quietHoursStart:   p.quietHoursStart ?? null,
      quietHoursEnd:     p.quietHoursEnd   ?? null,
      quietHoursTz:      p.quietHoursTz    ?? null,
    };
  }

  // ─── FAVORITES ───────────────────────────────────────────────────────────────

  async listFavorites(
    userId: string,
    type?: FavoriteType,
  ): Promise<ApiResult<FavoriteListData>> {
    // Defensive: if the Prisma client hasn't been regenerated since the
    // Favorite model was added, return an empty list rather than crashing
    // with "Cannot read properties of undefined (reading 'findMany')".
    if (!this.prisma.favorite) {
      this.logger.warn('prisma.favorite undefined — run `prisma generate`');
      return ok<FavoriteListData>({ favorites: [] });
    }
    const favorites = await this.prisma.favorite.findMany({
      where:   { userId, ...(type ? { type } : {}) },
      orderBy: { createdAt: 'desc' },
    });
    return ok<FavoriteListData>({
      favorites: favorites.map((f) => this.sanitizeFavorite(f)),
    });
  }

  async addFavorite(
    userId: string,
    data: AddFavoriteInput,
  ): Promise<ApiResult<{ favorite: Favorite }>> {
    // Guard rail — schema validates this too, defensive belt-and-braces
    if (data.type === 'PLACE' && !data.tenantId) {
      return err(AUTH_ERROR_CODES.FAVORITE_INVALID, 'tenantId required for PLACE');
    }
    if (data.type === 'DISH' && !data.productId) {
      return err(AUTH_ERROR_CODES.FAVORITE_INVALID, 'productId required for DISH');
    }

    const existing = await this.prisma.favorite.findFirst({
      where: {
        userId,
        type: data.type,
        ...(data.tenantId ? { tenantId: data.tenantId } : {}),
        ...(data.productId ? { productId: data.productId } : {}),
      },
    });
    if (existing) {
      return err(AUTH_ERROR_CODES.FAVORITE_EXISTS, 'Already in favorites');
    }

    const favorite = await this.prisma.favorite.create({
      data: {
        userId,
        type:          data.type,
        tenantId:      data.tenantId  ?? null,
        productId:     data.productId ?? null,
        snapshotName:  data.snapshotName  ?? null,
        snapshotImage: data.snapshotImage ?? null,
      },
    });

    this.logger.log(`Favorite added: ${favorite.id} for ${userId}`);
    return ok({ favorite: this.sanitizeFavorite(favorite) });
  }

  async removeFavorite(
    userId: string,
    by: { favoriteId?: string; tenantId?: string; productId?: string },
  ): Promise<ApiResult<void>> {
    const where = by.favoriteId
      ? { id: by.favoriteId, userId }
      : by.tenantId
        ? { userId, tenantId: by.tenantId }
        : by.productId
          ? { userId, productId: by.productId }
          : null;

    if (!where) {
      return err(AUTH_ERROR_CODES.FAVORITE_INVALID, 'Specify favoriteId, tenantId or productId');
    }

    const existing = await this.prisma.favorite.findFirst({ where });
    if (!existing) {
      return err(AUTH_ERROR_CODES.FAVORITE_NOT_FOUND, 'Favorite not found');
    }

    await this.prisma.favorite.delete({ where: { id: existing.id } });
    return ok(undefined);
  }

  // ─── PAYMENT METHODS ─────────────────────────────────────────────────────────

  async listPaymentMethods(
    userId: string,
  ): Promise<ApiResult<PaymentMethodListData>> {
    if (!this.prisma.savedPaymentMethod) {
      this.logger.warn('prisma.savedPaymentMethod undefined — run `prisma generate`');
      return ok<PaymentMethodListData>({ paymentMethods: [] });
    }
    const methods = await this.prisma.savedPaymentMethod.findMany({
      where:   { userId, isActive: true },
      orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }],
    });
    return ok<PaymentMethodListData>({
      paymentMethods: methods.map((m) => this.sanitizePaymentMethod(m)),
    });
  }

  async addPaymentMethod(
    userId: string,
    data: AddPaymentMethodInput,
  ): Promise<ApiResult<{ paymentMethod: PaymentMethod }>> {
    const existing = await this.prisma.savedPaymentMethod.findFirst({
      where: { userId, provider: data.provider, providerId: data.providerId },
    });
    if (existing) {
      return err(AUTH_ERROR_CODES.PAYMENT_METHOD_EXISTS, 'Payment method already saved');
    }

    if (data.isDefault) {
      await this.prisma.savedPaymentMethod.updateMany({
        where: { userId },
        data:  { isDefault: false },
      });
    }

    const count     = await this.prisma.savedPaymentMethod.count({ where: { userId, isActive: true } });
    const isDefault = data.isDefault ?? count === 0;

    const method = await this.prisma.savedPaymentMethod.create({
      data: {
        userId,
        provider:         data.provider,
        providerId:       data.providerId,
        type:             data.type,
        brand:            data.brand            ?? null,
        last4:            data.last4            ?? null,
        expMonth:         data.expMonth         ?? null,
        expYear:          data.expYear          ?? null,
        walletLabel:      data.walletLabel      ?? null,
        bankName:         data.bankName         ?? null,
        bankAccountLast4: data.bankAccountLast4 ?? null,
        holderName:       data.holderName       ?? null,
        nickname:         data.nickname         ?? null,
        isDefault,
      },
    });

    this.logger.log(`Payment method added: ${method.id} for ${userId}`);
    return ok({ paymentMethod: this.sanitizePaymentMethod(method) });
  }

  async updatePaymentMethod(
    userId:          string,
    paymentMethodId: string,
    data:            UpdatePaymentMethodInput,
  ): Promise<ApiResult<{ paymentMethod: PaymentMethod }>> {
    const existing = await this.prisma.savedPaymentMethod.findFirst({
      where: { id: paymentMethodId, userId },
    });
    if (!existing) {
      return err(AUTH_ERROR_CODES.PAYMENT_METHOD_NOT_FOUND, 'Payment method not found');
    }

    if (data.isDefault) {
      await this.prisma.savedPaymentMethod.updateMany({
        where: { userId, NOT: { id: paymentMethodId } },
        data:  { isDefault: false },
      });
    }

    const method = await this.prisma.savedPaymentMethod.update({
      where: { id: paymentMethodId },
      data,
    });
    return ok({ paymentMethod: this.sanitizePaymentMethod(method) });
  }

  async deletePaymentMethod(
    userId:          string,
    paymentMethodId: string,
  ): Promise<ApiResult<void>> {
    const existing = await this.prisma.savedPaymentMethod.findFirst({
      where: { id: paymentMethodId, userId },
    });
    if (!existing) {
      return err(AUTH_ERROR_CODES.PAYMENT_METHOD_NOT_FOUND, 'Payment method not found');
    }

    await this.prisma.savedPaymentMethod.delete({ where: { id: paymentMethodId } });

    if (existing.isDefault) {
      const next = await this.prisma.savedPaymentMethod.findFirst({
        where:   { userId, isActive: true },
        orderBy: { createdAt: 'desc' },
      });
      if (next) {
        await this.prisma.savedPaymentMethod.update({
          where: { id: next.id },
          data:  { isDefault: true },
        });
      }
    }

    return ok(undefined);
  }

  async setDefaultPaymentMethod(
    userId:          string,
    paymentMethodId: string,
  ): Promise<ApiResult<{ paymentMethod: PaymentMethod }>> {
    const existing = await this.prisma.savedPaymentMethod.findFirst({
      where: { id: paymentMethodId, userId, isActive: true },
    });
    if (!existing) {
      return err(AUTH_ERROR_CODES.PAYMENT_METHOD_NOT_FOUND, 'Payment method not found');
    }

    await this.prisma.savedPaymentMethod.updateMany({
      where: { userId, NOT: { id: paymentMethodId } },
      data:  { isDefault: false },
    });

    const method = await this.prisma.savedPaymentMethod.update({
      where: { id: paymentMethodId },
      data:  { isDefault: true },
    });
    return ok({ paymentMethod: this.sanitizePaymentMethod(method) });
  }

  // ─── NOTIFICATION PREFERENCES ────────────────────────────────────────────────

  async getNotifPref(
    userId: string,
  ): Promise<ApiResult<NotificationPreference>> {
    if (!this.prisma.notificationPreference) {
      this.logger.warn('prisma.notificationPreference undefined — run `prisma generate`');
      return ok(this.sanitizeNotifPref({
        topics: {
          orders:     { push: true,  email: true,  sms: true },
          pickup:     { push: true,  email: false, sms: true },
          promotions: { push: false, email: true,  sms: false },
          news:       { push: false, email: false, sms: false },
        },
        quietHoursEnabled: false,
      }));
    }
    const pref = await this.prisma.notificationPreference.findUnique({
      where: { userId },
    });
    // Lazy-create with sensible defaults
    if (!pref) {
      const created = await this.prisma.notificationPreference.create({
        data: {
          userId,
          topics: {
            orders:     { push: true,  email: true,  sms: true },
            pickup:     { push: true,  email: false, sms: true },
            promotions: { push: false, email: true,  sms: false },
            news:       { push: false, email: false, sms: false },
          },
        },
      });
      return ok(this.sanitizeNotifPref(created));
    }
    return ok(this.sanitizeNotifPref(pref));
  }

  async updateNotifPref(
    userId: string,
    data:   UpdateNotifPrefInput,
  ): Promise<ApiResult<NotificationPreference>> {
    const updated = await this.prisma.notificationPreference.upsert({
      where:  { userId },
      create: {
        userId,
        topics:            (data.topics as any) ?? {},
        quietHoursEnabled: data.quietHoursEnabled ?? false,
        quietHoursStart:   data.quietHoursStart   ?? null,
        quietHoursEnd:     data.quietHoursEnd     ?? null,
        quietHoursTz:      data.quietHoursTz      ?? null,
      },
      update: {
        ...(data.topics            !== undefined && { topics: data.topics as any }),
        ...(data.quietHoursEnabled !== undefined && { quietHoursEnabled: data.quietHoursEnabled }),
        ...(data.quietHoursStart   !== undefined && { quietHoursStart:   data.quietHoursStart }),
        ...(data.quietHoursEnd     !== undefined && { quietHoursEnd:     data.quietHoursEnd }),
        ...(data.quietHoursTz      !== undefined && { quietHoursTz:      data.quietHoursTz }),
      },
    });
    return ok(this.sanitizeNotifPref(updated));
  }

  async health(): Promise<{ status: 'operational' | 'down'; latency: string | null }> {
    const start = Date.now();
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      return { status: 'operational', latency: `${Date.now() - start}ms` };
    } catch {
      return { status: 'down', latency: null };
    }
  }
}