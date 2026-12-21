import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';

import { PrismaModule } from '@mikrochop/database';
import { RedisModule }  from '../redis/redis.module';
import { SmsModule }    from '../lib/sms/sms.module';
import { MailModule }   from '../lib/mail/mail.module';
import { OtpModule }    from '../lib/otp/otp.module';
import { TokenModule }  from '../lib/token/token.module';

import { AppController } from './app.controller';
import { AppService }    from './app.service';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),


    JwtModule.registerAsync({
      useFactory: (config: ConfigService) => ({
        secret:      config.getOrThrow<string>('JWT_ACCESS_SECRET'),
        signOptions: { expiresIn: '15m', algorithm: 'HS256' },
      }),
      inject: [ConfigService],
    }),

    PrismaModule,
    RedisModule,   
    SmsModule,
    MailModule,    
    OtpModule,     
    TokenModule,   
  ],
  controllers: [AppController],
  providers: [

    AppService,
  ],
})
export class AppModule {}