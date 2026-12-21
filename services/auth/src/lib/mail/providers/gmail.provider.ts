import { Logger } from '@nestjs/common';
import type { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';
import type { Transporter } from 'nodemailer';
import type {
  MailMessage,
  MailProvider,
  MailResponse,
} from '../lib/types';

/**
 * Free, unlimited-to-any-address mail provider for development.
 *
 * Uses Gmail's SMTP server via Nodemailer. No domain verification required,
 * sends to any inbox.
 *
 * Setup:
 *   1. Enable 2-Step Verification on your Google account
 *   2. Generate an App Password: https://myaccount.google.com/apppasswords
 *      (named something like "Mikrochop Dev")
 *   3. Set env vars in services/auth/.env:
 *        MAIL_PROVIDER=gmail
 *        GMAIL_USER=youraccount@gmail.com
 *        GMAIL_APP_PASSWORD=xxxx xxxx xxxx xxxx
 *
 * Gmail's daily limit is ~500 messages/day per account — plenty for dev.
 * For prod, use ResendProvider with a verified domain.
 */
export class GmailMailProvider implements MailProvider {
  readonly name = 'gmail';
  private readonly logger = new Logger('GmailMailProvider');
  private readonly transporter: Transporter;
  private readonly fromOverride: string | null;

  constructor(config: ConfigService) {
    const user = config.getOrThrow<string>('GMAIL_USER');
    const pass = config.getOrThrow<string>('GMAIL_APP_PASSWORD').replace(/\s+/g, '');

    this.transporter = nodemailer.createTransport({
      host: 'smtp.gmail.com',
      port: 587,
      secure: false, // TLS via STARTTLS on 587
      auth: { user, pass },
    });

    // Gmail enforces the From: header matches the authenticated account,
    // so we override whatever the caller passed.
    this.fromOverride = user;
  }

  async send(msg: MailMessage): Promise<MailResponse> {
    try {
      // Preserve the display-name from the caller's "Name <addr>" string but
      // swap the address to the authenticated Gmail account.
      const displayName = msg.from.match(/^(.*?)\s*<.*?>$/)?.[1]?.trim();
      const from = displayName
        ? `${displayName} <${this.fromOverride}>`
        : this.fromOverride!;

      const info = await this.transporter.sendMail({
        from,
        to: msg.to,
        subject: msg.subject,
        html: msg.html,
        text: msg.text,
      });

      this.logger.log(`Gmail SMTP sent to ${msg.to} [id: ${info.messageId}]`);
      return { success: true, messageId: info.messageId };
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      this.logger.error(`Gmail SMTP failed for ${msg.to}: ${message}`);
      return { success: false, error: message };
    }
  }
}
