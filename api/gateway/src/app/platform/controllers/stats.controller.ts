// stats.controller.ts

import { Controller, Get, Query, UseGuards, BadRequestException, Inject } from '@nestjs/common';
import { ClientProxy }  from '@nestjs/microservices';
import {
  PLATFORM_SERVICE, AUTH_SERVICE, TENANT_SERVICE, MEDIA_SERVICE,
  PLATFORM_PATTERNS, AUTH_PATTERNS, TENANT_PATTERNS, MEDIA_PATTERNS,
} from '@mikrochop/shared';
import { ApiOperation, ApiQuery, ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { PlatformGuard } from '../../../lib/guards/platform.guard';
import { rpc } from '../../../lib/helpers/rpc-helper';
import { ConfigService } from '@nestjs/config';
import * as net  from 'net';
import * as amqp from 'amqplib';

const HEALTH_TIMEOUT_MS = 3000;

type ServiceStatus = { status: 'operational' | 'degraded' | 'down'; latency: string | null };

async function withTimeout<T>(
  promise: Promise<T>,
  fallback: T,
  ms = HEALTH_TIMEOUT_MS,
): Promise<T> {
  const timer = new Promise<T>((_, reject) =>
    setTimeout(() => reject(new Error('timeout')), ms),
  );
  return Promise.race([promise, timer]).catch(() => fallback);
}

@ApiTags('Platform — Stats')
@ApiBearerAuth('access-token')
@UseGuards(PlatformGuard)
@Controller('platform/stats')
export class PlatformStatsController {
  constructor(
    @Inject(PLATFORM_SERVICE) private readonly platformClient: ClientProxy,
    @Inject(AUTH_SERVICE)     private readonly authClient:     ClientProxy,
    @Inject(TENANT_SERVICE)   private readonly tenantClient:   ClientProxy,
    @Inject(MEDIA_SERVICE)    private readonly mediaClient:    ClientProxy,
    private readonly config: ConfigService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Get platform dashboard stats' })
  async getStats() {
    const result = await rpc(this.platformClient, PLATFORM_PATTERNS.GET_STATS, {});
    if (result.status === 'ERROR') throw new BadRequestException(result.error);
    return result;
  }

  @Get('growth')
  @ApiQuery({ name: 'months', required: false, type: Number })
  @ApiOperation({ summary: 'Get tenant & user growth over time' })
  async getGrowth(@Query('months') months?: string) {
    const result = await rpc(this.platformClient, PLATFORM_PATTERNS.GET_GROWTH, {
      months: months ? Number(months) : 7,
    });
    if (result.status === 'ERROR') throw new BadRequestException(result.error);
    return result;
  }

  @Get('revenue')
  @ApiQuery({ name: 'months', required: false, type: Number })
  @ApiOperation({ summary: 'Get monthly revenue chart data' })
  async getRevenue(@Query('months') months?: string) {
    const result = await rpc(this.platformClient, PLATFORM_PATTERNS.GET_REVENUE, {
      months: months ? Number(months) : 7,
    });
    if (result.status === 'ERROR') throw new BadRequestException(result.error);
    return result;
  }

  @Get('alerts')
  @ApiOperation({ summary: 'Get active platform alerts' })
  async getAlerts() {
    const result = await rpc(this.platformClient, PLATFORM_PATTERNS.GET_ALERTS, {});
    if (result.status === 'ERROR') throw new BadRequestException(result.error);
    return result;
  }

  @Get('health')
  @ApiOperation({ summary: 'Get system health status for all services and infrastructure' })
  async getHealth() {
    const down: ServiceStatus = { status: 'down', latency: null };

    const pingService = (
      client: ClientProxy,
      pattern: string,
    ): Promise<ServiceStatus> =>
      withTimeout(
        rpc(client, pattern, {}).then((r) =>
          r?.status === 'operational' || r?.status === 'degraded' || r?.status === 'down'
            ? r as ServiceStatus
            : { status: 'operational' as const, latency: r?.latency ?? null },
        ),
        down,
      );

    const pingRedis = (): Promise<ServiceStatus> => {
      const start  = Date.now();
      const url    = this.config.get<string>('REDIS_URL') ?? 'redis://localhost:6379';
      const parsed = new URL(url);
      const host   = parsed.hostname;
      const port   = Number(parsed.port) || 6379;
      return new Promise<ServiceStatus>((resolve) => {
        const sock = net.createConnection({ host, port }, () => {
          sock.write('*1\r\n$4\r\nPING\r\n');
        });
        sock.once('data', () => {
          const latency = `${Date.now() - start}ms`;
          sock.destroy();
          resolve({ status: 'operational', latency });
        });
        sock.once('error', () => { sock.destroy(); resolve(down); });
        sock.once('timeout', () => { sock.destroy(); resolve(down); });
        sock.setTimeout(HEALTH_TIMEOUT_MS);
      });
    };

    const pingRabbitMQ = async (): Promise<ServiceStatus> => {
      const start = Date.now();
      const url   = this.config.get<string>('RABBITMQ_URL') ?? 'amqp://localhost:5672';
      let conn: any;
      try {
        conn = await amqp.connect(url);
        return { status: 'operational', latency: `${Date.now() - start}ms` };
      } catch {
        return down;
      } finally {
        if (conn) conn.close().catch(() => {});
      }
    };

    // Platform service returns { db: { status, latency } } — handle separately.
    const pingPlatformDb = (): Promise<ServiceStatus> =>
      withTimeout(
        rpc(this.platformClient, PLATFORM_PATTERNS.GET_HEALTH, {}).then((r) =>
          (r as any)?.db ?? down,
        ),
        down,
      );

    const [db, auth, tenant, media, redis, rabbitmq] = await Promise.all([
      pingPlatformDb(),
      pingService(this.authClient,   AUTH_PATTERNS.HEALTH),
      pingService(this.tenantClient, TENANT_PATTERNS.HEALTH),
      pingService(this.mediaClient,  MEDIA_PATTERNS.HEALTH),
      withTimeout(pingRedis(),    down),
      withTimeout(pingRabbitMQ(), down),
    ]);

    // Gateway itself is trivially operational if this handler is executing
    const gateway: ServiceStatus = { status: 'operational', latency: null };

    return {
      gateway,
      db,
      auth,
      tenant,
      media,
      redis,
      rabbitmq,
      checkedAt: new Date().toISOString(),
    };
  }
}
