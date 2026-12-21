import { Module, Logger }    from '@nestjs/common';
import {
  HealthCheckService,
  HealthIndicatorService,
  DiskHealthIndicator,
  MemoryHealthIndicator,
} from '@nestjs/terminus';
import { HealthCheckExecutor, DiskUsageLibProvider, JsonErrorLogger } from './terminus-internals';
import { HealthController }        from './health.controller';
import { RabbitMQHealthIndicator } from './rabbitmq.health';
import { RedisHealthIndicator }    from './redis.health';
import { PostgresHealthIndicator } from './postgres.health';

// We wire Terminus providers manually rather than importing TerminusModule.
// TerminusModule 11.x bundles TypeOrmHealthIndicator which requires ModuleRef
// from @nestjs/typeorm — a hard crash when TypeORM is not installed.
@Module({
  controllers: [HealthController],
  providers: [
    HealthIndicatorService,
    HealthCheckExecutor,
    DiskUsageLibProvider,
    DiskHealthIndicator,
    MemoryHealthIndicator,
    { provide: 'TERMINUS_ERROR_LOGGER', useClass: JsonErrorLogger },
    { provide: 'TERMINUS_LOGGER',       useClass: Logger },
    HealthCheckService,
    RabbitMQHealthIndicator,
    RedisHealthIndicator,
    PostgresHealthIndicator,
  ],
})
export class HealthModule {}
