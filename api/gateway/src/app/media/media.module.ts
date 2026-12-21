import { Module, OnModuleInit, Inject } from '@nestjs/common';
import { ClientsModule, Transport, ClientProxy } from '@nestjs/microservices';
import { MEDIA_SERVICE, QUEUES } from '@mikrochop/shared';
import { MediaController } from './controllers/media.controller';

@Module({
  imports: [
    ClientsModule.registerAsync([
      {
        name: MEDIA_SERVICE,
        useFactory: () => ({
          transport: Transport.RMQ,
          options: {
            urls:         [process.env.RABBITMQ_URL ?? 'amqp://localhost:5672'],
            queue:        QUEUES.MEDIA,
            queueOptions: { durable: true },
          },
        }),
      },
    ]),
  ],
  controllers: [MediaController],
})
export class MediaGatewayModule implements OnModuleInit {
  constructor(
    @Inject(MEDIA_SERVICE) private readonly client: ClientProxy,
  ) {}

  async onModuleInit() {
    try {
      await this.client.connect();
    } catch {
      // Will retry automatically on first request
    }
  }
}