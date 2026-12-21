import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';
import { PrismaClient } from './generated/prisma/client';

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  private readonly logger = new Logger(PrismaService.name);
  private readonly pool: Pool;

  constructor() {
    const connectionString = process.env.DATABASE_URL;

    if (!connectionString) {
      throw new Error('DATABASE_URL is not defined');
    }

    // Tune the pool so Supabase's pooler closing idle connections doesn't leave
    // us holding dead ones (the "Connection terminated unexpectedly" error):
    //   - idleTimeoutMillis closes idle conns before the server does
    //   - keepAlive surfaces dropped sockets quickly
    //   - connectionTimeoutMillis fails fast on a flaky network
    const pool = new Pool({
      connectionString,
      // DATABASE_POOL_SIZE lets each service tune its own pool.
      // Tenant service handles the most concurrent queries (dashboard runs 9 at once),
      // so set DATABASE_POOL_SIZE=20 there; other services can stay at 10.
      max: Number(process.env.DATABASE_POOL_SIZE ?? '10'),
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 10_000,
      keepAlive: true,
    });

    // An idle client erroring (server closed it) emits a pool 'error' event;
    // without a listener Node crashes the process. Swallow + log — pg-pool
    // discards the bad connection and opens a fresh one on the next query.
    pool.on('error', (err) => {
      new Logger(PrismaService.name).warn(
        `Idle DB connection dropped (recovered): ${err.message}`,
      );
    });

    // Transient-retry layer. Prisma's pg adapter runs queries through
    // pool.query(), which acquires + releases a connection each call. On a flaky
    // link / Supabase pooler, that connection can be dead ("Connection
    // terminated unexpectedly") or briefly unreachable ("Can't reach database
    // server"). pg-pool discards the bad one on error, so simply retrying grabs
    // a fresh connection. We retry the promise form only (the adapter never uses
    // the callback form) and only for transient connection errors.
    const isTransient = (e: any): boolean => {
      const msg  = String(e?.message ?? '');
      const code = e?.code;
      return (
        code === 'ECONNRESET' || code === 'ETIMEDOUT' || code === 'EPIPE' ||
        code === 'ENOTFOUND' || code === 'EAI_AGAIN' ||
        /Connection terminated/i.test(msg) ||
        /Can't reach database server/i.test(msg) ||
        /server closed the connection/i.test(msg) ||
        /Connection terminated unexpectedly/i.test(msg) ||
        /timeout exceeded when trying to connect/i.test(msg)
      );
    };
    const originalQuery = pool.query.bind(pool);
    (pool as any).query = async (...args: any[]) => {
      // Callback form — leave untouched.
      if (typeof args[args.length - 1] === 'function') {
        return (originalQuery as any)(...args);
      }
      let lastErr: unknown;
      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          return await (originalQuery as any)(...args);
        } catch (e) {
          lastErr = e;
          if (!isTransient(e) || attempt === 2) throw e;
          new Logger(PrismaService.name).warn(
            `Transient DB error — retry ${attempt + 1}/2: ${String((e as any)?.message ?? e).slice(0, 80)}`,
          );
          await new Promise((r) => setTimeout(r, 200 * (attempt + 1)));
        }
      }
      throw lastErr;
    };

    const adapter = new PrismaPg(pool);

    super({
      adapter,
      log: ['warn', 'error'],
    });

    this.pool = pool;
  }

  async onModuleInit() {
    await this.$connect();
    this.logger.log('Database connected');

    if (process.env.NODE_ENV === 'development') {
      this.$extends({
        query: {
          $allModels: {
            async $allOperations({ model, operation, args, query }) {
              const start = Date.now();
              try {
                const result = await query(args);
                const duration = Date.now() - start;
                if (duration > 200) {
                  new Logger(PrismaService.name).warn(
                    `Slow query (${duration}ms): ${model}.${operation}`,
                  );
                }
                return result;
              } catch (error) {
                const duration = Date.now() - start;
                new Logger(PrismaService.name).error(
                  `Failed query (${duration}ms): ${model}.${operation}`,
                  error instanceof Error ? error.stack : String(error),
                );
                throw error;
              }
            },
          },
        },
      });
    }
  }

  async onModuleDestroy() {
    await this.$disconnect();
    await this.pool.end();
    this.logger.log('Database disconnected');
  }

  async isHealthy(): Promise<boolean> {
    try {
      await this.$queryRaw`SELECT 1`;
      return true;
    } catch {
      return false;
    }
  }
}