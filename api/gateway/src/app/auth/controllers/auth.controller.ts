import {
  AUTH_PATTERNS,
  AUTH_SERVICE,
  AUTH_ERROR_CODES,
  AUTH_ERROR_MESSAGES,
  AUTH_SUCCESS_MESSAGES,
} from '@mikrochop/shared';

import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Logger,
  Post,
  Put,
  Req,
  Res,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';

import { ClientProxy }                   from '@nestjs/microservices';
import { AuthGuard }                     from '@nestjs/passport';
import { ApiOperation, ApiTags }         from '@nestjs/swagger';
import * as https                        from 'https';
import { Throttle }                      from '@nestjs/throttler';

import {
  RegisterDto,
  LoginDto,
  VerifyEmailDto,
  SendVerificationSmsDto,
  SendVerificationEmailDto,
  VerifyPhoneDto,
  ForgotPasswordDto,
  ResetPasswordDto,
  CheckUsernameDto,
  SetUsernameDto,
  PhoneOtpRequestDto,
  PhoneOtpLoginDto,
} from '../../../lib/dto';

import { CurrentUser }              from '../../../lib/decorators/current-user.decorator';
import { Public }                   from '../../../lib/decorators/public.decorator';
import type { AppRequest, AppReply } from '../../../lib/types/fastify.types';
import { rpc }                      from '../../../lib/helpers/rpc-helper';
import { toHttpException } from '../../../lib/helpers/http.helper';



@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  private readonly logger = new Logger(AuthController.name);

  constructor(
    @Inject(AUTH_SERVICE) private readonly authClient: ClientProxy,
  ) {}

  // ─── Register ────────────────────────────────────────────────────────────────

  @Public()
  @Post('register')
  @HttpCode(HttpStatus.CREATED)
  @Throttle({ default: { limit: 3, ttl: 60 } })
  @ApiOperation({ summary: 'Register a new account' })
  async register(@Body() dto: RegisterDto) {
    const result = await rpc(this.authClient, AUTH_PATTERNS.REGISTER, dto);

    if (result.status === 'ERROR') {
      throw toHttpException(result.code, result.error);
    }

    // message lives in shared constants — no duplication
    return {
      message: AUTH_SUCCESS_MESSAGES.REGISTERED,
      user:    result.data.user,
    };
  }

  // ─── Login ───────────────────────────────────────────────────────────────────

  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 5, ttl: 60 } })
  @ApiOperation({ summary: 'Login with email, username, or phone' })
  async login(
    @Body() dto: LoginDto,
    @Req()  req: AppRequest,
    @Res({ passthrough: true }) res: AppReply,
  ) {
    const userAgent = req.headers['user-agent'] || 'Unknown';
    const result = await rpc(this.authClient, AUTH_PATTERNS.LOGIN, {
      ...dto,
      ipAddress: req.ip,
      userAgent,
    });

    if (result.status === 'ERROR') {
      throw toHttpException(result.code, result.error);
    }

    this.setRefreshCookie(res, result.data.refreshToken, req);

    this.logger.debug(
      `Login successful: ${result.data.user.email} | IP: ${req.ip} | UA: ${userAgent}`,
      'AuthController',
    );

    return {
      accessToken: result.data.accessToken,
      user:        result.data.user,
    };
  }

  // ─── Google OAuth (manual — Fastify-compatible, no Passport redirect) ────────

  @Public()
  @Get('google')
  @ApiOperation({ summary: 'Initiate Google OAuth' })
  async googleAuth(@Req() req: AppRequest, @Res() res: AppReply) {
    // Embed the client identity into the OAuth state so the callback can
    // set the correct per-app refresh token cookie (rt_business / rt_studio / rt_web).
    const client = (req.query as any)?.client as string | undefined;
    const state  = client ? Buffer.from(JSON.stringify({ client })).toString('base64url') : undefined;

    const params = new URLSearchParams({
      client_id:     process.env.GOOGLE_CLIENT_ID    ?? '',
      redirect_uri:  process.env.GOOGLE_CALLBACK_URL ?? '',
      response_type: 'code',
      scope:         'openid email profile',
      access_type:   'offline',
      prompt:        'select_account',
    });
    if (state) params.set('state', state);
    const url = `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
    res.raw.writeHead(302, { Location: url });
    res.raw.end();
  }

  @Public()
  @Get('google/callback')
  @ApiOperation({ summary: 'Google OAuth callback' })
  async googleCallback(@Req() req: AppRequest, @Res() res: AppReply) {
    const frontendUrl = process.env.FRONTEND_URL ?? 'http://localhost:3001';
    const code        = (req.query as any)?.code  as string | undefined;
    const rawState    = (req.query as any)?.state as string | undefined;

    // Decode client identity from the OAuth state we set during initiation.
    let oauthClient: string | undefined;
    if (rawState) {
      try {
        const parsed = JSON.parse(Buffer.from(rawState, 'base64url').toString('utf8'));
        oauthClient  = parsed?.client;
      } catch { /* state is optional — ignore decode errors */ }
    }

    const rawRedirect = (url: string) => {
      res.raw.writeHead(302, { Location: url });
      res.raw.end();
    };

    if (!code) {
      return rawRedirect(`${frontendUrl}/auth/error?code=MISSING_CODE`);
    }

    // Exchange code for tokens at Google's token endpoint
    let tokenData: any;
    try {
      tokenData = await this.exchangeGoogleCode(code);
    } catch {
      return rawRedirect(`${frontendUrl}/auth/error?code=GOOGLE_TOKEN_FAILED`);
    }

    // Decode the ID token payload — safe since it comes directly from Google over TLS.
    let profile: any;
    try {
      const idToken = tokenData.id_token as string;
      const payload = idToken.split('.')[1];
      profile = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    } catch {
      return rawRedirect(`${frontendUrl}/auth/error?code=GOOGLE_PROFILE_FAILED`);
    }

    let result: any;
    try {
      result = await rpc(this.authClient, AUTH_PATTERNS.OAUTH_LOGIN, {
        provider:   'GOOGLE',
        providerId: profile.sub,
        email:      profile.email,
        firstName:  profile.given_name  ?? '',
        lastName:   profile.family_name ?? '',
        avatar:     profile.picture     ?? null,
        ipAddress:  req.ip,
        userAgent:  req.headers['user-agent'],
      });
    } catch {
      return rawRedirect(`${frontendUrl}/auth/error?code=INTERNAL_ERROR`);
    }

    if (result.status === 'ERROR') {
      return rawRedirect(`${frontendUrl}/auth/error?code=${result.code}`);
    }

    // Use the client from state; fall back to header for any edge-case callers.
    const cookieName  = this.resolveRefreshCookieName(oauthClient) ?? this.getRefreshCookieName(req);
    const cookieValue = result.data.refreshToken;
    const cookieOpts  = `HttpOnly; Path=/; Max-Age=${7 * 24 * 60 * 60}; SameSite=Lax${process.env.NODE_ENV === 'production' ? '; Secure' : ''}`;

    const callbackParams = new URLSearchParams({
      code:      result.data.code,
      isNewUser: String(result.data.isNewUser),
    });

    res.raw.writeHead(302, {
      Location:   `${frontendUrl}/auth/callback?${callbackParams.toString()}`,
      'Set-Cookie': `${cookieName}=${cookieValue}; ${cookieOpts}`,
    });
    res.raw.end();
  }

  private exchangeGoogleCode(code: string): Promise<any> {
    const body = new URLSearchParams({
      code,
      client_id:     process.env.GOOGLE_CLIENT_ID     ?? '',
      client_secret: process.env.GOOGLE_CLIENT_SECRET ?? '',
      redirect_uri:  process.env.GOOGLE_CALLBACK_URL  ?? '',
      grant_type:    'authorization_code',
    }).toString();

    return new Promise((resolve, reject) => {
      const req = https.request(
        {
          hostname: 'oauth2.googleapis.com',
          path:     '/token',
          method:   'POST',
          headers:  { 'Content-Type': 'application/x-www-form-urlencoded', 'Content-Length': Buffer.byteLength(body) },
        },
        (res) => {
          let data = '';
          res.on('data', (chunk) => { data += chunk; });
          res.on('end', () => {
            try {
              const parsed = JSON.parse(data);
              if (parsed.error) reject(new Error(parsed.error));
              else resolve(parsed);
            } catch { reject(new Error('Invalid JSON from Google')); }
          });
        },
      );
      req.on('error', reject);
      req.write(body);
      req.end();
    });
  }

  // ─── Email verification ───────────────────────────────────────────────────────

  @Public()
  @Post('verify-email')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Verify email with OTP code' })
  async verifyEmail(@Body() dto: VerifyEmailDto) {
    const result = await rpc(this.authClient, AUTH_PATTERNS.VERIFY_EMAIL, dto);

    if (result.status === 'ERROR') {
      throw toHttpException(result.code, result.error);
    }

    return {
      message: AUTH_SUCCESS_MESSAGES.EMAIL_VERIFIED,
      user:    result.data.user,
    };
  }

  @Public()
  @Post('send-email-otp')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 3, ttl: 60 } })
  @ApiOperation({ summary: 'Send verification OTP to email' })
  async sendVerificationEmail(@Body() dto: SendVerificationEmailDto) {
    await rpc(this.authClient, AUTH_PATTERNS.SEND_EMAIL_OTP, dto);
    return { message: AUTH_SUCCESS_MESSAGES.EMAIL_OTP_SENT };
  }

  // ─── Phone verification ───────────────────────────────────────────────────────

  @Post('send-phone-otp')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 3, ttl: 60 } })
  @ApiOperation({ summary: 'Send verification OTP to phone' })
  async sendVerificationSms(@Body() dto: SendVerificationSmsDto) {
    await rpc(this.authClient, AUTH_PATTERNS.SEND_PHONE_OTP, dto);
    return { message: AUTH_SUCCESS_MESSAGES.PHONE_OTP_SENT };
  }

  @Post('verify-phone')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 10, ttl: 60 } })
  @ApiOperation({ summary: 'Verify phone with OTP code' })
  async verifyPhone(@Body() dto: VerifyPhoneDto) {
    const result = await rpc(this.authClient, AUTH_PATTERNS.VERIFY_PHONE, dto);

    if (result.status === 'ERROR') {
      throw toHttpException(result.code, result.error);
    }

    return {
      message: AUTH_SUCCESS_MESSAGES.PHONE_VERIFIED,
      user:    result.data.user,
    };
  }

  // ─── Phone-first passwordless auth (consumer marketplace) ────────────────────

  @Public()
  @Post('phone/otp')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 3, ttl: 60 } })
  @ApiOperation({ summary: 'Send a login OTP to a phone number' })
  async requestPhoneOtp(@Body() dto: PhoneOtpRequestDto) {
    const result = await rpc<{ status: 'SUCCESS'; isNewUser: boolean }>(
      this.authClient,
      AUTH_PATTERNS.PHONE_OTP_REQUEST,
      dto,
    );
    return {
      message:   AUTH_SUCCESS_MESSAGES.PHONE_OTP_DELIVERED,
      isNewUser: result?.isNewUser ?? true,
    };
  }

  @Public()
  @Post('phone/login')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 10, ttl: 60 } })
  @ApiOperation({
    summary: 'Verify OTP, sign in (or auto-create the account if new)',
  })
  async phoneOtpLogin(
    @Body() dto: PhoneOtpLoginDto,
    @Req()  req: AppRequest,
    @Res({ passthrough: true }) res: AppReply,
  ) {
    const userAgent = req.headers['user-agent'] || 'Unknown';
    const result = await rpc(this.authClient, AUTH_PATTERNS.PHONE_OTP_LOGIN, {
      ...dto,
      ipAddress: req.ip,
      userAgent,
    });

    if (result.status === 'ERROR') {
      throw toHttpException(result.code, result.error);
    }

    // Mirror the regular /auth/login pattern: refresh token as httpOnly cookie,
    // body returns { accessToken, user } flat.
    this.setRefreshCookie(res, result.data.refreshToken, req);

    return {
      accessToken: result.data.accessToken,
      user:        result.data.user,
    };
  }

  // ─── Password ────────────────────────────────────────────────────────────────

  @Public()
  @Post('forgot-password')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 3, ttl: 60 } })
  @ApiOperation({ summary: 'Request password reset' })
  async forgotPassword(@Body() dto: ForgotPasswordDto) {
    await rpc(this.authClient, AUTH_PATTERNS.FORGOT_PASSWORD, dto);
    return { message: AUTH_SUCCESS_MESSAGES.PASSWORD_RESET_SENT };
  }

  @Public()
  @Post('reset-password')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 5, ttl: 60 } })
  @ApiOperation({ summary: 'Reset password with OTP code' })
  async resetPassword(@Body() dto: ResetPasswordDto) {
    const result = await rpc(
      this.authClient, AUTH_PATTERNS.RESET_PASSWORD, dto,
    );

    if (result.status === 'ERROR') {
      throw toHttpException(result.code, result.error);
    }

    return { message: AUTH_SUCCESS_MESSAGES.PASSWORD_RESET };
  }

  // ─── Username ────────────────────────────────────────────────────────────────

  @Public()
  @Post('check-username')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 20, ttl: 60 } })
  @ApiOperation({ summary: 'Check username availability' })
  async checkUsername(@Body() dto: CheckUsernameDto) {
    return rpc(this.authClient, AUTH_PATTERNS.CHECK_USERNAME, dto);
  }

  @Put('username')
  @ApiOperation({ summary: 'Set or update username' })
  async setUsername(
    @CurrentUser('id') userId: string,
    @Body() dto: SetUsernameDto,
  ) {
    const result = await rpc(
      this.authClient,
      AUTH_PATTERNS.SET_USERNAME,
      { ...dto, userId },
    );

    if (result.status === 'ERROR') {
      throw toHttpException(result.code, result.error);
    }

    return {
      message: AUTH_SUCCESS_MESSAGES.USERNAME_SET,
      user:    result.data.user,
    };
  }

  // ─── OAuth exchange ───────────────────────────────────────────────────────────

  @Public()
  @Post('oauth/exchange')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Exchange one-time OAuth code for access token' })
  async exchangeOAuthCode(@Body() body: { code: string }) {
    const result = await rpc(
      this.authClient,
      AUTH_PATTERNS.OAUTH_EXCHANGE,
      { code: body.code },
    );

    if (result.status === 'ERROR') {
      throw toHttpException(result.code, result.error);
    }

    return { accessToken: result.data.accessToken };
  }

  // ─── Token refresh ────────────────────────────────────────────────────────────

  @Public()
  @UseGuards(AuthGuard('jwt-refresh'))
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Refresh access token' })
  async refresh(
    @Req() req: AppRequest,
    @Res({ passthrough: true }) res: AppReply,
  ) {
    const userAgent = req.headers['user-agent'] || 'Unknown';
    const result = await rpc(this.authClient, AUTH_PATTERNS.REFRESH_TOKENS, {
      userId:       req.user.id,
      sessionId:    req.user.sessionId,
      refreshToken: req.cookies[this.getRefreshCookieName(req)],
      ipAddress:    req.ip,
      userAgent,
    });

    if (result.status === 'ERROR') {
      this.clearRefreshCookie(res, req);
      throw toHttpException(result.code, result.error);
    }

    this.setRefreshCookie(res, result.data.refreshToken, req);

    this.logger.debug(
      `Token refresh: ${req.user.email} | IP: ${req.ip} | UA: ${userAgent}`,
      'AuthController',
    );

    return {
      accessToken: result.data.accessToken,
      user:        result.data.user,
    };
  }

  // ─── Logout ──────────────────────────────────────────────────────────────────

  @Public()
  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Logout current device' })
  async logout(
  @Req() req: AppRequest,
  @Res({ passthrough: true }) res: AppReply,
) {
  const cookieName   = this.getRefreshCookieName(req);
  const refreshToken = req.cookies?.[cookieName];

  if (refreshToken) {
    try {
      const parts = refreshToken.split('.');

      if (parts.length === 3 && parts[1]) {
        const base64  = parts[1].replace(/-/g, '+').replace(/_/g, '/');
        const padded  = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
        const payload = JSON.parse(
          Buffer.from(padded, 'base64').toString('utf-8'),
        );
        const sessionId = payload?.sid as string | undefined;

        if (sessionId) {
          await rpc(
            this.authClient,
            AUTH_PATTERNS.LOGOUT,
            { sessionId },
            10_000,
          );
        }
      } else {
        this.logger.warn('Logout — refresh_token cookie present but not a valid JWT');
      }
    } catch (err: unknown) {
      this.logger.warn(
        `Logout revocation failed — clearing cookie anyway: ${
          err instanceof Error ? err.message : String(err)
        }`,
      );
    }
  }

  this.clearRefreshCookie(res, req);
  return { message: AUTH_SUCCESS_MESSAGES.LOGGED_OUT };
}

  @Post('logout-all')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Logout from all devices' })
  async logoutAll(
    @CurrentUser('id') userId: string,
    @Req()  req: AppRequest,
    @Res({ passthrough: true }) res: AppReply,
  ) {
    await rpc(this.authClient, AUTH_PATTERNS.LOGOUT_ALL, { userId });
    this.clearRefreshCookie(res, req);
    return { message: AUTH_SUCCESS_MESSAGES.LOGGED_OUT_ALL };
  }

  // ─── Get me ──────────────────────────────────────────────────────────────────

  @Get('me')
  @ApiOperation({ summary: 'Get current user' })
  async getMe(@CurrentUser('id') userId: string) {
    const result = await rpc(
      this.authClient, AUTH_PATTERNS.GET_ME, { userId },
    );

    if (!result) {
      throw new UnauthorizedException(
        AUTH_ERROR_MESSAGES[AUTH_ERROR_CODES.USER_NOT_FOUND],
      );
    }

    return result;
  }

  // ─── Sessions ────────────────────────────────────────────────────────────────

  @Get('sessions')
  @ApiOperation({ summary: 'List all active sessions/devices' })
  async getSessions(@CurrentUser('id') userId: string) {
    return rpc(this.authClient, AUTH_PATTERNS.SESSION_LIST, { userId });
  }

  @Post('sessions/:sessionId/revoke')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Revoke a specific session' })
  async revokeSession(
    @CurrentUser('id') userId: string,
    @Req() req: any,
  ) {
    const sessionId = req.params.sessionId;
    if (!sessionId) {
      throw new UnauthorizedException('Session ID required');
    }

    const result = await rpc(
      this.authClient,
      AUTH_PATTERNS.SESSION_REVOKE,
      { userId, sessionId },
    );

    if (result.status === 'ERROR') {
      throw toHttpException(result.code, result.error);
    }

    this.logger.debug(
      `Session revoked: ${sessionId} by user ${userId}`,
      'AuthController',
    );

    return { message: 'Session revoked successfully' };
  }

  // ─── Cookie helpers ───────────────────────────────────────────────────────────

  // Each client app uses its own cookie name so multiple apps running on the
  // same localhost origin don't share or clobber each other's refresh tokens.
  private getRefreshCookieName(req: AppRequest): string {
    return this.resolveRefreshCookieName(req.headers['x-app-client'] as string | undefined) ?? 'refresh_token';
  }

  private resolveRefreshCookieName(client: string | undefined): string | undefined {
    if (client === 'business') return 'rt_business';
    if (client === 'studio')   return 'rt_studio';
    if (client === 'web')      return 'rt_web';
    return undefined;
  }

  private setRefreshCookie(res: AppReply, token: string, req: AppRequest) {
    void res.setCookie(this.getRefreshCookieName(req), token, {
      httpOnly: true,
      secure:   process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path:     '/',
      maxAge:   7 * 24 * 60 * 60,
    });
  }

  private clearRefreshCookie(res: AppReply, req: AppRequest) {
    void res.clearCookie(this.getRefreshCookieName(req), {
      httpOnly: true,
      secure:   process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path:     '/',
    });
  }
}