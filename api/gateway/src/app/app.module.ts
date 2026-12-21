import { Module }            from '@nestjs/common';
import { ConfigModule }      from '@nestjs/config';
import { APP_GUARD, APP_PIPE }from '@nestjs/core';
import { JwtModule }         from '@nestjs/jwt';
import { PassportModule }    from '@nestjs/passport';
import { ThrottlerModule }   from '@nestjs/throttler';
import { ZodValidationPipe } from 'nestjs-zod';

import { JwtAuthGuard }      from '../lib/guards/jwt-auth.guard';
import { JwtStrategy }       from '../lib/strategies/jwt.strategy';
import { JwtRefreshStrategy }from '../lib/strategies/jwt-refresh.strategy';


import { HealthModule }        from './health/health.module';
import { AuthGatewayModule }   from './auth/auth.module';
import { TenantGatewayModule } from './tenant/tenant.module';
import { MediaGatewayModule }  from './media/media.module';
import { PlatformGatewayModule } from './platform/platform.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PassportModule.register({ defaultStrategy: 'jwt' }),
    JwtModule.register({}),
    ThrottlerModule.forRoot([{ ttl: 60000, limit: 100 }]),

    HealthModule,
    AuthGatewayModule,
    PlatformGatewayModule,
    TenantGatewayModule,
    MediaGatewayModule,
  ],
  providers: [
    JwtStrategy,
    JwtRefreshStrategy,
    { provide: APP_PIPE,  useClass: ZodValidationPipe },
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    
  ],
})
export class AppModule {}