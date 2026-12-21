import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';

import { TokenService } from './token.service';
import { PrismaModule } from '@mikrochop/database';


@Module({
  imports: [
    PrismaModule,
    ConfigModule,

    JwtModule.registerAsync({
      useFactory: (config: ConfigService) => ({
        secret:      config.getOrThrow<string>('JWT_ACCESS_SECRET'),
        signOptions: { expiresIn: '15m', algorithm: 'HS256' },
      }),
      inject: [ConfigService],
    }),
  ],
  providers: [TokenService],
  exports:   [TokenService],
})
export class TokenModule {}