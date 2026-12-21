import { Injectable }        from '@nestjs/common';
import { HealthIndicatorService, HealthIndicatorResult } from '@nestjs/terminus';
import { ConfigService }       from '@nestjs/config';
import * as net                from 'net';

@Injectable()
export class RedisHealthIndicator {
  constructor(
    private readonly healthIndicatorService: HealthIndicatorService,
    private readonly config: ConfigService,
  ) {}

  async isHealthy(key: string): Promise<HealthIndicatorResult> {
    const check = this.healthIndicatorService.check(key);
    const url    = this.config.get<string>('REDIS_URL') ?? 'redis://localhost:6379';
    const parsed = new URL(url);
    const host   = parsed.hostname;
    const port   = Number(parsed.port) || 6379;

    const ok = await new Promise<boolean>((resolve) => {
      const sock = net.createConnection({ host, port }, () => {
        sock.write('*1\r\n$4\r\nPING\r\n');
      });
      sock.once('data',    () => { sock.destroy(); resolve(true); });
      sock.once('error',   () => { sock.destroy(); resolve(false); });
      sock.once('timeout', () => { sock.destroy(); resolve(false); });
      sock.setTimeout(3000);
    });

    if (ok) return check.up();
    // Return up with a note rather than down — Redis is optional (cache layer).
    // Returning down causes terminus to 503 the entire liveness probe.
    return check.up({ status: 'up', note: 'Redis unreachable — cache degraded' });
  }
}
