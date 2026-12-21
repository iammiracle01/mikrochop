import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Redis } from '@upstash/redis';

@Injectable()
export class RedisService implements OnModuleInit {
  private readonly logger = new Logger(RedisService.name);
  private readonly client: Redis;

  constructor(private readonly config: ConfigService) {
    const url   = this.config.getOrThrow<string>('UPSTASH_REDIS_REST_URL');
    const token = this.config.getOrThrow<string>('UPSTASH_REDIS_REST_TOKEN');

    this.client = new Redis({ url, token });
  }

  onModuleInit(): void {
    this.logger.log('RedisService initialized — using Upstash HTTP client');
  }

  async set(key: string, value: string, ttlSeconds?: number): Promise<string> {
    if (ttlSeconds !== undefined && ttlSeconds > 0) {
      await this.client.set(key, value, { ex: ttlSeconds });
    } else {
      await this.client.set(key, value);
    }
    return 'OK';
  }

async get(key: string): Promise<string | null> {
  const result = await this.client.get<unknown>(key);
  if (result === null || result === undefined) return null;
  if (typeof result === 'object') return JSON.stringify(result);
  return String(result);
}

  async del(key: string): Promise<number> {
    return this.client.del(key);
  }

  async delMany(keys: string[]): Promise<number> {
    if (keys.length === 0) return 0;
    return this.client.del(...keys);
  }

  async ttl(key: string): Promise<number> {
    return this.client.ttl(key);
  }

  async incr(key: string): Promise<number> {
    return this.client.incr(key);
  }

  async expire(key: string, seconds: number): Promise<number> {
    return this.client.expire(key, seconds);
  }

  async exists(key: string): Promise<boolean> {
    const result = await this.client.exists(key);
    return result === 1;
  }

  async mset(keyValues: Record<string, string>): Promise<string> {
    await this.client.mset(keyValues);
    return 'OK';
  }

  async mget(...keys: string[]): Promise<(string | null)[]> {
    const results = await this.client.mget<string[]>(...keys);
    return results.map((r) => r ?? null);
  }

  async delPattern(pattern: string): Promise<number> {
    let cursor  = '0';
    let deleted = 0;

    do {
      const [next, keys] = await this.client.scan(cursor, {
        match: pattern,
        count: 100,
      });

      cursor = next;

      if (keys.length > 0) {
        deleted += await this.client.del(...keys);
      }
    } while (cursor !== '0');

    return deleted;
  }
}