import { Controller, Get }          from '@nestjs/common';
import { ApiOperation, ApiTags }     from '@nestjs/swagger';
import * as os                       from 'os';
import * as nodePath                  from 'path';
import {
  HealthCheck,
  HealthCheckService,
  DiskHealthIndicator,
  MemoryHealthIndicator,
} from '@nestjs/terminus';
import { Public }                    from '../../lib/decorators/public.decorator';
import { RedisHealthIndicator }      from './redis.health';
import { RabbitMQHealthIndicator }   from './rabbitmq.health';
import { PostgresHealthIndicator }   from './postgres.health';

@ApiTags('Health')
@Controller('health')
export class HealthController {
  constructor(
    private readonly health:    HealthCheckService,
    private readonly redis:     RedisHealthIndicator,
    private readonly rabbitmq:  RabbitMQHealthIndicator,
    private readonly postgres:  PostgresHealthIndicator,
    private readonly disk:      DiskHealthIndicator,
    private readonly memory:    MemoryHealthIndicator,
  ) {}

  @Public()
  @Get()
  @HealthCheck()
  @ApiOperation({ summary: 'Liveness + readiness probe (Docker / Kubernetes / Railway)' })
  check() {
    return this.health.check([
      () => this.postgres.isHealthy('postgres'),
      () => this.redis.isHealthy('redis'),
      () => this.rabbitmq.isHealthy('rabbitmq'),
      () => this.disk.checkStorage('disk', { path: os.platform() === 'win32' ? process.cwd().split(nodePath.sep)[0] + nodePath.sep : '/', thresholdPercent: 0.9 }),
      () => this.memory.checkHeap('memory_heap', 512 * 1024 * 1024),
      () => this.memory.checkRSS('memory_rss',  1024 * 1024 * 1024),
    ]);
  }
}
