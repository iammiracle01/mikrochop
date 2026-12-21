import { NestFactory }   from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { Logger }        from '@nestjs/common';
import { AppModule }     from './app/app.module';
import { QUEUES }        from '@mikrochop/shared';
import { AllExceptionsFilter } from '@mikrochop/shared/backend';
import { LoggingInterceptor }  from './logger/logger.interceptor';

async function bootstrap() {
  const configApp = await NestFactory.createApplicationContext(AppModule);
  const config    = configApp.get(ConfigService);
  await configApp.close();

  const app = await NestFactory.createMicroservice<MicroserviceOptions>(
    AppModule,
    {
      transport: Transport.RMQ,
      options: {
        urls:          [config.get<string>('RABBITMQ_URL') ?? 'amqp://localhost:5672'],
        queue:         QUEUES.PLATFORM,
        queueOptions:  { durable: true },
        prefetchCount: 1,
        noAck:         true,
      },
    },
  );

  app.useGlobalInterceptors(new LoggingInterceptor());
  app.useGlobalFilters(new AllExceptionsFilter());
  await app.listen();
  Logger.log(`🏢 Platform service listening on RabbitMQ → ${QUEUES.PLATFORM}`);
}

bootstrap();