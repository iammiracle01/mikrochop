import { Module } from '@nestjs/common';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { AUTH_SERVICE, TENANT_SERVICE, QUEUES } from '@mikrochop/shared';
import { OrdersGateway } from './orders.gateway';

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
      {
        name: TENANT_SERVICE,
        useFactory: () => ({
          transport: Transport.RMQ,
          options: {
            urls:         [process.env.RABBITMQ_URL ?? 'amqp://localhost:5672'],
            queue:        QUEUES.TENANT,
            queueOptions: { durable: true },
          },
        }),
      },
    ]),
  ],
  providers: [OrdersGateway],
  exports: [OrdersGateway],
})
export class RealtimeModule {}
