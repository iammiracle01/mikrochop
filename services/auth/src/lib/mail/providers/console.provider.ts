import { Logger } from '@nestjs/common';
import type {
  MailMessage,
  MailProvider,
  MailResponse,
} from '../lib/types';

/**
 * Dev-only provider that prints the email payload to the server logs.
 * Zero setup, zero cost, no rate limits — perfect for local development.
 *
 * Strips HTML tags from the body so the OTP is grep-able in plain text.
 */
export class ConsoleMailProvider implements MailProvider {
  readonly name = 'console';
  private readonly logger = new Logger('ConsoleMailProvider');

  async send(msg: MailMessage): Promise<MailResponse> {
    const plain = stripHtml(msg.html).slice(0, 2000);

    // ANSI dividers make this easy to spot in a busy log stream.
    this.logger.log(
      [
        '',
        '┌─────────────── ✉️  EMAIL (dev) ────────────────',
        `│ From:    ${msg.from}`,
        `│ To:      ${msg.to}`,
        `│ Subject: ${msg.subject}`,
        '├─ body ────────────────────────────────────────',
        plain
          .split('\n')
          .map((line) => `│ ${line}`)
          .join('\n'),
        '└────────────────────────────────────────────────',
      ].join('\n'),
    );

    const messageId = `console_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    return { success: true, messageId };
  }
}

function stripHtml(html: string): string {
  return html
    .replace(/<\/(p|div|br|li|tr|h[1-6])>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}
