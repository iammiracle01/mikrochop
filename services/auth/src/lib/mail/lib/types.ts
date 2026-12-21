/**
 * Email provider abstraction — mirrors the SMS provider pattern so we can
 * swap implementations (console for dev / Gmail SMTP for free dev sends /
 * Resend for prod) via the MAIL_PROVIDER env var.
 */

export interface MailResponse {
  success:    boolean;
  error?:     string;
  messageId?: string;
}

export interface MailMessage {
  /** Already-formatted "Display Name <addr@host>" — providers should pass through. */
  from:    string;
  to:      string;
  subject: string;
  html:    string;
  /** Optional plain-text body for clients that don't render HTML. */
  text?:   string;
}

export interface MailProvider {
  /** Returns a stable name for logging — e.g. "console", "gmail", "resend". */
  readonly name: string;
  send(msg: MailMessage): Promise<MailResponse>;
}

/** DI token — `@Inject(MAIL_PROVIDER) private provider: MailProvider` */
export const MAIL_PROVIDER = Symbol('MAIL_PROVIDER');
