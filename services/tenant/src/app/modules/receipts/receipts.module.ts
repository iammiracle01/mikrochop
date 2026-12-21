import { Module } from '@nestjs/common';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { AUTH_SERVICE, QUEUES } from '@mikrochop/shared';
import { ReceiptsController } from './receipts.controller';
import { ReceiptsService }    from './receipts.service';

@Module({
  imports: [
    ClientsModule.registerAsync([
      {
        name: AUTH_SERVICE,
        useFactory: () => ({
          transport: Transport.RMQ,
          options: {
            urls:         [process.env['RABBITMQ_URL'] ?? 'amqp://localhost:5672'],
            queue:        QUEUES.AUTH,
            queueOptions: { durable: true },
          },
        }),
      },
    ]),
  ],
  controllers: [ReceiptsController],
  providers:   [ReceiptsService],
  exports:     [ReceiptsService],
})
export class ReceiptsModule {}
