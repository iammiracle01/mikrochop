import {
  AUTH_PATTERNS,
  RegisterSchema,
  LoginSchema,
  VerifyEmailSchema,
  VerifyPhoneSchema,
  ForgotPasswordSchema,
  ResetPasswordSchema,
  CheckUsernameSchema,
  SetUsernameSchema,
  UpdateProfileSchema,
  UpdateAvatarSchema,
  CreateAddressSchema,
  UpdateAddressSchema,
  ChangePasswordSchema,
  SendVerificationEmailSchema,
  SendVerificationSmsSchema,
  PhoneOtpRequestSchema,
  PhoneOtpLoginSchema,
  AddFavoriteSchema,
  AddPaymentMethodSchema,
  UpdatePaymentMethodSchema,
  UpdateNotifPrefSchema,
  type VerifyEmailInput,
} from '@mikrochop/shared';

import { Controller }                      from '@nestjs/common';
import { MessagePattern, EventPattern, Payload } from '@nestjs/microservices';
import { AppService }                      from './app.service';
import { MailService }                     from '../lib/mail/mail.service';
import { ZodValidationPipe }               from '../pipes/zod-validation.pipe';
import { NestedZodValidationPipe }         from '../pipes/nested-zod-validation.pipe';

@Controller()
export class AppController {
  constructor(
    private readonly appService: AppService,
    private readonly mailService: MailService,
  ) {}

  // ─── Auth core ───────────────────────────────────────────────────────────────

  @MessagePattern(AUTH_PATTERNS.REGISTER)
  register(@Payload(new ZodValidationPipe(RegisterSchema)) data: any) {
    return this.appService.register(data);
  }

  @MessagePattern(AUTH_PATTERNS.LOGIN)
  login(@Payload(new ZodValidationPipe(LoginSchema)) data: any) {
    return this.appService.login(data);
  }

  @MessagePattern(AUTH_PATTERNS.OAUTH_LOGIN)
  oauthLogin(@Payload() data: any) {
    return this.appService.oauthLogin(data);
  }

  @MessagePattern(AUTH_PATTERNS.OAUTH_EXCHANGE)
  exchangeOAuthCode(@Payload() data: { code: string }) {
    return this.appService.exchangeOAuthCode(data.code);
  }

  // ─── Verification ────────────────────────────────────────────────────────────

  @MessagePattern(AUTH_PATTERNS.VERIFY_EMAIL)
  verifyEmail(
    @Payload(new ZodValidationPipe(VerifyEmailSchema)) data: VerifyEmailInput,
  ) {
    return this.appService.verifyEmail(data.email, data.code);
  }

  @MessagePattern(AUTH_PATTERNS.SEND_EMAIL_OTP)
  sendVerificationEmail(
    @Payload(new ZodValidationPipe(SendVerificationEmailSchema)) data: any,
  ) {
    return this.appService.sendVerificationEmail(data.email);
  }

  @MessagePattern(AUTH_PATTERNS.SEND_PHONE_OTP)
  sendVerificationSms(
    @Payload(new ZodValidationPipe(SendVerificationSmsSchema)) data: any,
  ) {
    return this.appService.sendVerificationSms(data.phone);
  }

  @MessagePattern(AUTH_PATTERNS.VERIFY_PHONE)
  verifyPhone(
    @Payload(new ZodValidationPipe(VerifyPhoneSchema)) data: any,
  ) {
    return this.appService.verifyPhone(data.phone, data.code);
  }

  // ─── Phone-first passwordless auth ───────────────────────────────────────────

  @MessagePattern(AUTH_PATTERNS.PHONE_OTP_REQUEST)
  requestPhoneOtp(
    @Payload(new ZodValidationPipe(PhoneOtpRequestSchema)) data: any,
  ) {
    return this.appService.requestPhoneOtp(data.phone);
  }

  @MessagePattern(AUTH_PATTERNS.PHONE_OTP_LOGIN)
  phoneOtpLogin(
    @Payload(new ZodValidationPipe(PhoneOtpLoginSchema)) data: any,
  ) {
    return this.appService.phoneOtpLogin(data);
  }

  // ─── Password ────────────────────────────────────────────────────────────────

  @MessagePattern(AUTH_PATTERNS.FORGOT_PASSWORD)
  forgotPassword(
    @Payload(new ZodValidationPipe(ForgotPasswordSchema)) data: any,
  ) {
    return this.appService.forgotPassword(data);
  }

  @MessagePattern(AUTH_PATTERNS.RESET_PASSWORD)
  resetPassword(
    @Payload(new ZodValidationPipe(ResetPasswordSchema)) data: any,
  ) {
    return this.appService.resetPassword(data);
  }

  // ─── Username ────────────────────────────────────────────────────────────────

  @MessagePattern(AUTH_PATTERNS.CHECK_USERNAME)
  checkUsername(
    @Payload(new ZodValidationPipe(CheckUsernameSchema)) data: any,
  ) {
    return this.appService.checkUsername(data.username);
  }

  @MessagePattern(AUTH_PATTERNS.SET_USERNAME)
  setUsername(
    @Payload(new ZodValidationPipe(SetUsernameSchema)) data: any,
  ) {
    return this.appService.setUsername(data.userId, data.username);
  }

  // ─── Tokens / Sessions ───────────────────────────────────────────────────────

  @MessagePattern(AUTH_PATTERNS.REFRESH_TOKENS)
  refreshTokens(
    @Payload()
    data: {
      userId:       string;
      sessionId:    string;
      refreshToken: string;
      ipAddress?:   string;
      userAgent?:   string;
    },
  ) {
    return this.appService.refreshTokens(
      data.userId,
      data.sessionId,
      data.refreshToken,
      data.ipAddress,
      data.userAgent,
    );
  }

  @MessagePattern(AUTH_PATTERNS.LOGOUT)
  logout(@Payload() data: { sessionId: string }) {
    return this.appService.logout(data.sessionId);
  }

  @MessagePattern(AUTH_PATTERNS.LOGOUT_ALL)
  logoutAll(@Payload() data: { userId: string }) {
    return this.appService.logoutAll(data.userId);
  }

  @MessagePattern(AUTH_PATTERNS.GET_ME)
  getMe(@Payload() data: { userId: string }) {
    return this.appService.getMe(data.userId);
  }

  // ─── Sessions ────────────────────────────────────────────────────────────────

  @MessagePattern(AUTH_PATTERNS.SESSION_LIST)
  listSessions(@Payload() data: { userId: string }) {
    return this.appService.listSessions(data.userId);
  }

  @MessagePattern(AUTH_PATTERNS.SESSION_REVOKE)
  revokeSession(@Payload() data: { userId: string; sessionId: string }) {
    return this.appService.revokeSession(data.userId, data.sessionId);
  }

  // ─── Profile ─────────────────────────────────────────────────────────────────

  @MessagePattern(AUTH_PATTERNS.UPDATE_PROFILE)
  updateProfile(
    @Payload(new NestedZodValidationPipe(UpdateProfileSchema))
    payload: { userId: string; data: any },
  ) {
    return this.appService.updateProfile(payload.userId, payload.data);
  }

  @MessagePattern(AUTH_PATTERNS.UPDATE_AVATAR)
  updateAvatar(
    @Payload(new NestedZodValidationPipe(UpdateAvatarSchema))
    payload: { userId: string; data: any },
  ) {
    return this.appService.updateAvatar(payload.userId, payload.data.avatar);
  }

  @MessagePattern(AUTH_PATTERNS.CHANGE_PASSWORD)
  changePassword(
    @Payload(new NestedZodValidationPipe(ChangePasswordSchema))
    payload: { userId: string; data: any },
  ) {
    return this.appService.changePassword(
      payload.userId,
      payload.data.currentPassword,
      payload.data.newPassword,
    );
  }

  // ─── Addresses ───────────────────────────────────────────────────────────────

  @MessagePattern(AUTH_PATTERNS.ADDRESS_LIST)
  listAddresses(@Payload() data: { userId: string }) {
    return this.appService.listAddresses(data.userId);
  }

  @MessagePattern(AUTH_PATTERNS.ADDRESS_ADD)
  addAddress(
    @Payload(new NestedZodValidationPipe(CreateAddressSchema))
    payload: { userId: string; data: any },
  ) {
    return this.appService.addAddress(payload.userId, payload.data);
  }

  @MessagePattern(AUTH_PATTERNS.ADDRESS_UPDATE)
  updateAddress(
    @Payload(new NestedZodValidationPipe(UpdateAddressSchema))
    payload: { userId: string; addressId: string; data: any },
  ) {
    return this.appService.updateAddress(
      payload.userId, payload.addressId, payload.data,
    );
  }

  @MessagePattern(AUTH_PATTERNS.ADDRESS_DELETE)
  deleteAddress(@Payload() data: { userId: string; addressId: string }) {
    return this.appService.deleteAddress(data.userId, data.addressId);
  }

  // ─── Favorites ───────────────────────────────────────────────────────────────

  @MessagePattern(AUTH_PATTERNS.FAVORITE_LIST)
  listFavorites(@Payload() data: { userId: string; type?: 'PLACE' | 'DISH' }) {
    return this.appService.listFavorites(data.userId, data.type);
  }

  @MessagePattern(AUTH_PATTERNS.FAVORITE_ADD)
  addFavorite(
    @Payload(new NestedZodValidationPipe(AddFavoriteSchema))
    payload: { userId: string; data: any },
  ) {
    return this.appService.addFavorite(payload.userId, payload.data);
  }

  @MessagePattern(AUTH_PATTERNS.FAVORITE_REMOVE)
  removeFavorite(
    @Payload() data: { userId: string; favoriteId?: string; tenantId?: string; productId?: string },
  ) {
    return this.appService.removeFavorite(
      data.userId,
      { favoriteId: data.favoriteId, tenantId: data.tenantId, productId: data.productId },
    );
  }

  // ─── Payment methods ─────────────────────────────────────────────────────────

  @MessagePattern(AUTH_PATTERNS.PAYMENT_METHOD_LIST)
  listPaymentMethods(@Payload() data: { userId: string }) {
    return this.appService.listPaymentMethods(data.userId);
  }

  @MessagePattern(AUTH_PATTERNS.PAYMENT_METHOD_ADD)
  addPaymentMethod(
    @Payload(new NestedZodValidationPipe(AddPaymentMethodSchema))
    payload: { userId: string; data: any },
  ) {
    return this.appService.addPaymentMethod(payload.userId, payload.data);
  }

  @MessagePattern(AUTH_PATTERNS.PAYMENT_METHOD_UPDATE)
  updatePaymentMethod(
    @Payload(new NestedZodValidationPipe(UpdatePaymentMethodSchema))
    payload: { userId: string; paymentMethodId: string; data: any },
  ) {
    return this.appService.updatePaymentMethod(
      payload.userId, payload.paymentMethodId, payload.data,
    );
  }

  @MessagePattern(AUTH_PATTERNS.PAYMENT_METHOD_DELETE)
  deletePaymentMethod(@Payload() data: { userId: string; paymentMethodId: string }) {
    return this.appService.deletePaymentMethod(data.userId, data.paymentMethodId);
  }

  @MessagePattern(AUTH_PATTERNS.PAYMENT_METHOD_SET_DEFAULT)
  setDefaultPaymentMethod(@Payload() data: { userId: string; paymentMethodId: string }) {
    return this.appService.setDefaultPaymentMethod(data.userId, data.paymentMethodId);
  }

  // ─── Notification preferences ────────────────────────────────────────────────

  @MessagePattern(AUTH_PATTERNS.NOTIF_PREF_GET)
  getNotifPref(@Payload() data: { userId: string }) {
    return this.appService.getNotifPref(data.userId);
  }

  @MessagePattern(AUTH_PATTERNS.NOTIF_PREF_UPDATE)
  updateNotifPref(
    @Payload(new NestedZodValidationPipe(UpdateNotifPrefSchema))
    payload: { userId: string; data: any },
  ) {
    return this.appService.updateNotifPref(payload.userId, payload.data);
  }

  // ─── Internal ────────────────────────────────────────────────────────────────

  @MessagePattern(AUTH_PATTERNS.INTERNAL_FIND_BY_ID)
  internalFindById(@Payload() data: { userId: string }) {
    return this.appService.findById(data.userId);
  }

  @MessagePattern(AUTH_PATTERNS.INTERNAL_FIND_BY_EMAIL)
  internalFindByEmail(@Payload() data: { email: string }) {
    return this.appService.findByEmail(data.email);
  }

  @MessagePattern(AUTH_PATTERNS.INTERNAL_VALIDATE_TOKEN)
  internalValidateToken(@Payload() data: { token: string }) {
    return this.appService.validateToken(data.token);
  }

  @MessagePattern(AUTH_PATTERNS.INTERNAL_ADMIN_CREATE_USER)
  internalAdminCreateUser(@Payload() data: {
    email: string; firstName: string; lastName?: string; phone?: string; password: string;
  }) {
    return this.appService.adminCreateUser(data);
  }

  @EventPattern(AUTH_PATTERNS.INTERNAL_SEND_RECEIPT_EMAIL)
  internalSendReceiptEmail(@Payload() data: {
    to:            string;
    firstName:     string;
    receiptNumber: string;
    orderNumber:   string;
    tenantName:    string;
    tenantLogo?:   string | null;
    items:         { description: string; quantity: number; unitPrice: number; total: number }[];
    subtotal:      number;
    tax:           number;
    total:         number;
    currency:      string;
    paidAt:        string;
    orderUrl:      string;
  }) {
    this.mailService.sendReceiptEmail({
      ...data,
      paidAt: new Date(data.paidAt),
    }).catch(() => null);
  }

  @MessagePattern(AUTH_PATTERNS.HEALTH)
  health() {
    return this.appService.health();
  }
}