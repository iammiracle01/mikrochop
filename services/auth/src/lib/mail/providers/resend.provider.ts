import { Logger } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import { Resend } from 'resend';
import type {
  MailMessage,
  MailProvider,
  MailResponse,
} from '../lib/types';

/**
 * Production-grade provider using Resend.
 *
 * Requires a verified sending domain for arbitrary recipients. Without one,
 * Resend will only let you send to the email used on your Resend account
 * (which is what was biting us in dev).
 *
 * Env:
 *   MAIL_PROVIDER=resend
 *   RESEND_API_KEY=re_xxx
 *   MAIL_FROM=noreply@your-verified-domain.com
 */
export class ResendMailProvider implements MailProvider {
  readonly name = 'resend';
  private readonly logger = new Logger('ResendMailProvider');
  private readonly client: Resend;

  constructor(config: ConfigService) {
    const apiKey = config.getOrThrow<string>('RESEND_API_KEY');
    this.client = new Resend(apiKey);
  }

  async send(msg: MailMessage): Promise<MailResponse> {
    try {
      const { data, error } = await this.client.emails.send({
        from:    msg.from,
        to:      msg.to,
        subject: msg.subject,
        html:    msg.html,
        text:    msg.text,
      });

      if (error) {
        this.logger.error(`Resend failed for ${msg.to}: ${error.message}`);
        return { success: false, error: error.message };
      }

      this.logger.log(`Resend sent to ${msg.to} [id: ${data?.id}]`);
      return { success: true, messageId: data?.id };
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      this.logger.error(`Resend threw for ${msg.to}: ${message}`);
      return { success: false, error: message };
    }
  }
}
