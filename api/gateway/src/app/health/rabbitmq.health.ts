import { Injectable }        from '@nestjs/common';
import { HealthIndicatorService, HealthIndicatorResult } from '@nestjs/terminus';
import { ConfigService }       from '@nestjs/config';
import * as amqp               from 'amqplib';

@Injectable()
export class RabbitMQHealthIndicator {
  constructor(
    private readonly healthIndicatorService: HealthIndicatorService,
    private readonly config: ConfigService,
  ) {}

  async isHealthy(key: string): Promise<HealthIndicatorResult> {
    const check = this.healthIndicatorService.check(key);
    const url   = this.config.get<string>('RABBITMQ_URL') ?? 'amqp://localhost:5672';
    let conn: any;
    try {
      conn = await amqp.connect(url);
      return check.up();
    } catch (err: any) {
      return check.down(err?.message ?? 'RabbitMQ connection failed');
    } finally {
      if (conn) conn.close().catch(() => {});
    }
  }
}
