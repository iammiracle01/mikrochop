import { Logger } from '@nestjs/common';
import { SmsProvider, SmsResponse } from '../lib/types';

export class FailoverSmsProvider implements SmsProvider {
  private readonly logger = new Logger(FailoverSmsProvider.name);

  constructor(private providers: SmsProvider[]) {}

  async sendSms(to: string, message: string): Promise<SmsResponse> {
    let lastError: string | undefined;

    for (const provider of this.providers) {
      try {
        const result = await provider.sendSms(to, message);

        if (result.success) {
          return result;
        }

        lastError = result.error;
        this.logger.warn(`SMS provider failed, trying next provider`);
      } catch (error: any) {
        lastError = error?.message;
        this.logger.error(`SMS provider crashed`, error?.message);
      }
    }

    return {
      success: false,
      error: lastError || 'All SMS providers failed',
    };
  }
}