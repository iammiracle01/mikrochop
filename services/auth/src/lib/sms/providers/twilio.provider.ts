import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SmsProvider, SmsResponse } from '../lib/types';

@Injectable()
export class TwilioProvider implements SmsProvider {
  private readonly logger = new Logger(TwilioProvider.name);

  private client: any;
  private fromNumber: string;

  constructor(private readonly config: ConfigService) {
    const accountSid = this.config.getOrThrow<string>('TWILIO_ACCOUNT_SID');
    const authToken = this.config.getOrThrow<string>('TWILIO_AUTH_TOKEN');
    this.fromNumber = this.config.getOrThrow<string>('TWILIO_PHONE_NUMBER');

    const twilio = require('twilio');
    this.client = twilio(accountSid, authToken);
  }

  async sendSms(to: string, message: string): Promise<SmsResponse> {
    try {
      const res = await this.client.messages.create({
        body: message,
        from: this.fromNumber,
        to,
      });

      this.logger.log(`SMS sent to ${to}`);

      return {
        success: true,
        messageId: res.sid,
      };
    } catch (error: any) {
      this.logger.error(
        `Failed to send SMS to ${to}`,
        error?.message,
      );

      return {
        success: false,
        error: error?.message,
      };
    }
  }
}