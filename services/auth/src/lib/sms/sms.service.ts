import { Inject, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { OTP_CONFIG } from '../otp/lib/constants';
import * as smsInterface from './lib/types';

@Injectable()
export class SmsService {
  private readonly logger:  Logger = new Logger(SmsService.name);
  private readonly appName: string;
  private readonly isDev:   boolean;

  constructor(
    @Inject(smsInterface.SMS_PROVIDER)
    private readonly provider: smsInterface.SmsProvider,
    private readonly config: ConfigService,
  ) {
    this.appName = this.config.get<string>('APP_NAME', 'Mikrochop');
    this.isDev   = this.config.get<string>('NODE_ENV', 'development') !== 'production';
  }

  async sendVerificationSms(phone: string, code: string): Promise<smsInterface.SmsResponse> {
    const expiryMinutes = Math.floor(OTP_CONFIG.EXPIRY_SECONDS / 60);
    const message =
      `${this.appName}: Your verification code is ${code}. ` +
      `It expires in ${expiryMinutes} minutes. Do not share this code.`;

    return this.send(phone, code, message, 'Verification OTP');
  }

  async sendPasswordResetSms(phone: string, code: string): Promise<smsInterface.SmsResponse> {
    const expiryMinutes = Math.floor(OTP_CONFIG.EXPIRY_SECONDS / 60);
    const message =
      `${this.appName}: Your password reset code is ${code}. ` +
      `It expires in ${expiryMinutes} minutes. If you didn't request this, ignore this message.`;

    return this.send(phone, code, message, 'Password reset OTP');
  }

  // ──────────────────────────────────────────────
  // PRIVATE
  // ──────────────────────────────────────────────

  private async send(
    phone:   string,
    code:    string,
    message: string,
    label:   string,
  ): Promise<smsInterface.SmsResponse> {
    if (this.isDev) {
      this.logger.debug(`[DEV] ${label} for ${this.maskPhone(phone)}: ${code}`);
    }

    try {
      const result = await this.provider.sendSms(phone, message);

      if (result.success) {
        this.logger.log(`${label} sent to ${this.maskPhone(phone)}`);
      } else {
        this.logger.error(`Failed to send ${label} to ${this.maskPhone(phone)}: ${result.error}`);
      }

      return result;
    } catch (error) {
      this.logger.error(
        `SMS provider error for ${this.maskPhone(phone)}`,
        this.getErrorTrace(error),
      );
      return { success: false, error: 'Failed to send SMS' };
    }
  }

  private maskPhone(phone: string): string {
    if (phone.length < 8) return '****';
    return `${phone.slice(0, 4)}****${phone.slice(-3)}`;
  }

  private getErrorTrace(error: unknown): string {
    if (error instanceof Error) return error.stack ?? error.message;
    if (typeof error === 'string') return error;
    try {
      return JSON.stringify(error);
    } catch {
      return String(error);
    }
  }
}