import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

import { AfricasTalkingProvider } from './providers/africas-talking.provider';
import { ConsoleSmsProvider } from './providers/console.provider';
import { TwilioProvider } from './providers/twilio.provider';

import { SmsService } from './sms.service';
import { SMS_PROVIDER, SmsProvider } from './lib/types';
import { FailoverSmsProvider } from './providers/fallover.provider';

@Module({
  providers: [
    SmsService,
    {
      provide: SMS_PROVIDER,
      useFactory: (config: ConfigService): SmsProvider => {
        const provider = config.get<string>('SMS_PROVIDER', 'console');

        const consoleProvider = new ConsoleSmsProvider();

        switch (provider) {
          case 'twilio': {
            const twilio = new TwilioProvider(config);
            const africa = new AfricasTalkingProvider(config);

            return new FailoverSmsProvider([
              twilio,
              africa,
              consoleProvider,
            ]);
          }

          case 'africastalking': {
            const africa = new AfricasTalkingProvider(config);

            return new FailoverSmsProvider([
              africa,
              consoleProvider,
            ]);
          }

          case 'console':
          default:
            return consoleProvider;
        }
      },
      inject: [ConfigService],
    },
  ],
  exports: [SmsService],
})
export class SmsModule {}