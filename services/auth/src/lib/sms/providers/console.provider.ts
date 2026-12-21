import { Injectable, Logger } from '@nestjs/common';
import { SmsProvider, SmsResponse } from '../lib/types';

@Injectable()
export class ConsoleSmsProvider implements SmsProvider {
  private readonly logger = new Logger(ConsoleSmsProvider.name);

  async sendSms(to: string, message: string): Promise<SmsResponse> {
    this.logger.log(`[DEV] SMS to ${to} delivered to console`);
    return { success: true, messageId: 'console' };
  }
}