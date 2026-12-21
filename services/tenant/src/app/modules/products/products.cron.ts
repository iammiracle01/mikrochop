import { Injectable, Logger, OnApplicationBootstrap, OnApplicationShutdown } from '@nestjs/common';
import { PrismaService } from '@mikrochop/database';

const ARCHIVE_RETENTION_DAYS = 90;
const MS_PER_DAY             = 24 * 60 * 60 * 1000;

function msUntilNext02UTC(): number {
  const now    = new Date();
  const next   = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 2, 0, 0, 0));
  if (next <= now) next.setUTCDate(next.getUTCDate() + 1);
  return next.getTime() - now.getTime();
}

@Injectable()
export class ProductsCleanupCron implements OnApplicationBootstrap, OnApplicationShutdown {
  private readonly logger = new Logger(ProductsCleanupCron.name);
  private initialTimer: NodeJS.Timeout | null  = null;
  private dailyInterval: NodeJS.Timeout | null = null;

  constructor(private readonly prisma: PrismaService) {}

  onApplicationBootstrap() {
    // Fire at next 02:00 UTC, then repeat every 24 h
    this.initialTimer = setTimeout(() => {
      void this.purgeExpiredArchives();
      this.dailyInterval = setInterval(() => void this.purgeExpiredArchives(), MS_PER_DAY);
    }, msUntilNext02UTC());
  }

  onApplicationShutdown() {
    if (this.initialTimer)  clearTimeout(this.initialTimer);
    if (this.dailyInterval) clearInterval(this.dailyInterval);
  }

  async purgeExpiredArchives() {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - ARCHIVE_RETENTION_DAYS);

    const { count } = await this.prisma.product.deleteMany({
      where: {
        status:     'ARCHIVED' as any,
        archivedAt: { lte: cutoff },
      },
    });

    if (count > 0) {
      this.logger.log(`Purged ${count} product(s) archived before ${cutoff.toISOString()}`);
    }
  }
}
