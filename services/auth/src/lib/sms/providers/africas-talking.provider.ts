import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SmsProvider, SmsResponse } from '../lib/types';

@Injectable()
export class AfricasTalkingProvider implements SmsProvider {
  private readonly logger = new Logger(AfricasTalkingProvider.name);

  private client: any;

  constructor(private readonly config: ConfigService) {
    const AfricasTalking = require('africastalking');

    const at = AfricasTalking({
      apiKey: this.config.getOrThrow<string>('AT_API_KEY'),
      username: this.config.getOrThrow<string>('AT_USERNAME'),
    });

    this.client = at.SMS;
  }

  async sendSms(to: string, message: string): Promise<SmsResponse> {
    try {
      const response = await this.client.send({
        to: [to],
        message,
      });

      const messageId =
        response?.SMSMessageData?.Recipients?.[0]?.messageId || undefined;

      this.logger.log(`SMS sent to ${to}`);

      return {
        success: true,
        messageId,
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