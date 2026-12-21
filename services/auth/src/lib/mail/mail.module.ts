import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';

import { MailService } from './mail.service';
import { MAIL_PROVIDER, MailProvider } from './lib/types';
import { ConsoleMailProvider } from './providers/console.provider';
import { GmailMailProvider } from './providers/gmail.provider';
import { ResendMailProvider } from './providers/resend.provider';
import { FailoverMailProvider } from './providers/failover.provider';

/**
 * Provider selection via MAIL_PROVIDER env:
 *   console          — logs to server, dev default
 *   gmail            — Gmail SMTP via Nodemailer (free, sends to any inbox)
 *   resend           — Resend (prod, verified domain only)
 *   resend+gmail     — Resend with Gmail fallback
 *   gmail+resend     — Gmail with Resend fallback
 *   resend+gmail+console — chain all three (console at the tail catches everything in dev)
 */
@Module({
  imports:   [ConfigModule],
  providers: [
    MailService,
    {
      provide: MAIL_PROVIDER,
      useFactory: (config: ConfigService): MailProvider => {
        const choice = config.get<string>('MAIL_PROVIDER', 'console').toLowerCase();
        const tokens = choice.split('+').map((s) => s.trim()).filter(Boolean);

        const buildOne = (name: string): MailProvider => {
          switch (name) {
            case 'gmail':
              return new GmailMailProvider(config);
            case 'resend':
              return new ResendMailProvider(config);
            case 'console':
            default:
              return new ConsoleMailProvider();
          }
        };

        if (tokens.length <= 1) {
          return buildOne(tokens[0] ?? 'console');
        }

        return new FailoverMailProvider(tokens.map(buildOne));
      },
      inject: [ConfigService],
    },
  ],
  exports: [MailService],
})
export class MailModule {}
