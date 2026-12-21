// apps/api-gateway/src/app/auth/auth.module.ts

import { Module, OnModuleInit, Inject } from '@nestjs/common';
import { ClientsModule, Transport, ClientProxy } from '@nestjs/microservices';
import { AUTH_SERVICE, QUEUES } from '@mikrochop/shared';
import { AuthController } from './controllers/auth.controller';
import { UserController } from './controllers/user.controller';

@Module({
  imports: [
    ClientsModule.registerAsync([
      {
        name: AUTH_SERVICE,
        useFactory: () => ({
          transport: Transport.RMQ,
          options: {
            urls:         [process.env.RABBITMQ_URL ?? 'amqp://localhost:5672'],
            queue:        QUEUES.AUTH,
            queueOptions: { durable: true },
          },
        }),
      },
    ]),
  ],
  controllers: [AuthController, UserController],
})
export class AuthGatewayModule implements OnModuleInit {
  constructor(
    @Inject(AUTH_SERVICE) private readonly client: ClientProxy,
  ) {}

  async onModuleInit() {
    try {
      await this.client.connect();
    } catch {
      // Will retry automatically on first request
    }
  }
}