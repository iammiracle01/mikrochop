import { Logger } from '@nestjs/common';
import type {
  MailMessage,
  MailProvider,
  MailResponse,
} from '../lib/types';

/**
 * Tries each provider in order. The first that returns `success: true` wins.
 * Useful for production fallbacks (Resend → Gmail → console) so a single
 * outage doesn't break OTP delivery.
 */
export class FailoverMailProvider implements MailProvider {
  readonly name: string;
  private readonly logger = new Logger('FailoverMailProvider');

  constructor(private readonly providers: MailProvider[]) {
    this.name = `failover(${providers.map((p) => p.name).join('→')})`;
  }

  async send(msg: MailMessage): Promise<MailResponse> {
    let lastError: string | undefined;

    for (const provider of this.providers) {
      const result = await provider.send(msg);
      if (result.success) {
        return result;
      }
      lastError = result.error;
      this.logger.warn(
        `Provider ${provider.name} failed for ${msg.to} — trying next. Error: ${result.error}`,
      );
    }

    return {
      success: false,
      error: lastError ?? 'All mail providers failed',
    };
  }
}
