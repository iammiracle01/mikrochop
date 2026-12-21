import { Injectable }        from '@nestjs/common';
import { HealthIndicatorService, HealthIndicatorResult } from '@nestjs/terminus';
import { ConfigService }       from '@nestjs/config';
import * as net                from 'net';

@Injectable()
export class PostgresHealthIndicator {
  constructor(
    private readonly healthIndicatorService: HealthIndicatorService,
    private readonly config: ConfigService,
  ) {}

  async isHealthy(key: string): Promise<HealthIndicatorResult> {
    const check  = this.healthIndicatorService.check(key);
    const url    = this.config.get<string>('DATABASE_URL') ?? 'postgresql://localhost:5432/mikrochop';
    const parsed = new URL(url);
    const host   = parsed.hostname;
    const port   = Number(parsed.port) || 5432;
    const start  = Date.now();

    const ok = await new Promise<boolean>((resolve) => {
      const sock = net.createConnection({ host, port }, () => {
        sock.destroy();
        resolve(true);
      });
      sock.once('error',   () => { sock.destroy(); resolve(false); });
      sock.once('timeout', () => { sock.destroy(); resolve(false); });
      sock.setTimeout(3000);
    });

    if (ok) return check.up({ latency: `${Date.now() - start}ms` });
    return check.down('Postgres TCP connection refused');
  }
}
