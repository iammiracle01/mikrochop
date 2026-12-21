import { Inject, Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { passwordResetEmail } from './templates/password-reset';
import { verificationEmail }  from './templates/verification';
import { receiptEmail }       from './templates/receipt';
import * as mailInterface from './lib/types';

/**
 * MailService formats outgoing mail (subject, HTML body) and delegates
 * actual sending to whatever MailProvider was wired in the module.
 *
 * Provider selection happens via the `MAIL_PROVIDER` env var:
 *   - `console`  (default for dev) → prints to server logs, zero setup
 *   - `gmail`    → Nodemailer + Gmail SMTP, free, sends to any inbox
 *   - `resend`   → Resend API, prod-grade, needs verified domain
 *   - `gmail+resend`/`resend+gmail` → failover chains for prod
 */
@Injectable()
export class MailService implements OnModuleInit {
  private readonly logger  = new Logger(MailService.name);
  private readonly from:    string;
  private readonly appName: string;
  private readonly isDev:   boolean;

  constructor(
    @Inject(mailInterface.MAIL_PROVIDER) private readonly provider: mailInterface.MailProvider,
    private readonly config: ConfigService,
  ) {
    const mailFrom = this.config.get<string>('MAIL_FROM', 'onboarding@mikrochop.com');
    this.appName = this.config.get<string>('APP_NAME', 'Mikrochop');
    this.from    = `${this.appName} <${mailFrom}>`;
    this.isDev   = this.config.get<string>('NODE_ENV', 'development') !== 'production';
  }

  onModuleInit(): void {
    this.logger.log(
      `MailService ready — provider: ${this.provider.name}, from: ${this.from}`,
    );
  }

  async sendVerificationEmail(
    email:     string,
    code:      string,
    firstName: string | null,
  ): Promise<mailInterface.MailResponse> {
    if (this.isDev) {
      this.logger.log(`[DEV] Verification OTP for ${email}: ${code}`);
    }

    const html = verificationEmail({
      firstName: firstName ?? 'there',
      code,
      appName:   this.appName,
    });

    return this.send({
      to:      email,
      subject: `${this.appName} — Verification Code`,
      html,
      label:   'verification',
    });
  }

  async sendPasswordResetEmail(
    email:     string,
    code:      string,
    firstName: string | null,
  ): Promise<mailInterface.MailResponse> {
    if (this.isDev) {
      this.logger.log(`[DEV] Password reset OTP for ${email}: ${code}`);
    }

    const html = passwordResetEmail({
      firstName: firstName ?? 'there',
      code,
      appName:   this.appName,
    });

    return this.send({
      to:      email,
      subject: `${this.appName} — Reset Your Password`,
      html,
      label:   'password-reset',
    });
  }

  async sendReceiptEmail(opts: {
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
    paidAt:        Date;
    orderUrl:      string;
  }): Promise<mailInterface.MailResponse> {
    const paidAtStr = opts.paidAt.toLocaleString('en-NG', {
      dateStyle: 'medium', timeStyle: 'short',
    });

    const html = receiptEmail({
      firstName:     opts.firstName,
      receiptNumber: opts.receiptNumber,
      orderNumber:   opts.orderNumber,
      tenantName:    opts.tenantName,
      tenantLogo:    opts.tenantLogo,
      items:         opts.items,
      subtotal:      opts.subtotal,
      tax:           opts.tax,
      total:         opts.total,
      currency:      opts.currency,
      paidAt:        paidAtStr,
      orderUrl:      opts.orderUrl,
      appName:       this.appName,
    });

    return this.send({
      to:      opts.to,
      subject: `Your receipt from ${opts.tenantName} — ${opts.receiptNumber}`,
      html,
      label:   'receipt',
    });
  }

  // ──────────────────────────────────────────────
  // PRIVATE
  // ──────────────────────────────────────────────

  private async send(opts: {
    to:      string;
    subject: string;
    html:    string;
    label:   string;
  }): Promise<mailInterface.MailResponse> {
    try {
      const result = await this.provider.send({
        from:    this.from,
        to:      opts.to,
        subject: opts.subject,
        html:    opts.html,
      });

      if (result.success) {
        this.logger.log(
          `${opts.label} email sent via ${this.provider.name} to ${opts.to}` +
          (result.messageId ? ` [id: ${result.messageId}]` : ''),
        );
      } else {
        this.logger.error(
          `${opts.label} email failed via ${this.provider.name} to ${opts.to}: ${result.error}`,
        );
      }

      return result;
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      this.logger.error(
        `Mail provider ${this.provider.name} threw for ${opts.to}: ${message}`,
      );
      return { success: false, error: message };
    }
  }
}
