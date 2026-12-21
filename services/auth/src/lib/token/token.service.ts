import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { randomUUID } from 'crypto';
import * as argon2 from 'argon2';

import { TOKEN_CONFIG, RATE_LIMITS } from './lib/constants';
import { JwtPayload, JwtRefreshPayload } from '@mikrochop/shared';

import { RedisService } from '../../redis/redis.service';
import { PrismaService } from '@mikrochop/database';

@Injectable()
export class TokenService {
  private readonly logger = new Logger(TokenService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
    private readonly redisService: RedisService,
  ) {}

  // ──────────────────────────────────────────────
  // TOKEN GENERATION
  // ──────────────────────────────────────────────

  async generateTokenPair(
    user: { id: string; email: string | null; role: string },
    ipAddress?: string,
    userAgent?: string,
  ): Promise<{ accessToken: string; refreshToken: string }> {

    const sessionId = randomUUID();

    let adminRole: string | null = null;

    if (user.role === 'ADMIN') {
      const adminProfile = await this.prisma.adminProfile.findUnique({
        where:  { userId: user.id },
        select: { adminRole: true, isActive: true },
      });

      if (adminProfile?.isActive) {
        adminRole = adminProfile.adminRole;
      }
    }

    // ─── Access token ──────────────────────────
    const accessPayload: JwtPayload = {
      sub:       user.id,
      email:     user.email,
      role:      user.role,
      adminRole,
      jti:       randomUUID(),
    };

    // ─── Refresh token — carries sid (session ID) ──
    const refreshPayload: JwtRefreshPayload = {
      ...accessPayload,
      sid: sessionId,   // ✅ sid = RefreshToken.id in DB
    };

    // Both signs are synchronous CPU work — do them before any async
    const accessToken = this.jwt.sign(accessPayload, {
      secret:    this.config.getOrThrow('JWT_ACCESS_SECRET'),
      expiresIn: TOKEN_CONFIG.ACCESS_EXPIRY,
    });

    const refreshToken = this.jwt.sign(refreshPayload, {
      secret:    this.config.getOrThrow('JWT_REFRESH_SECRET'),
      expiresIn: TOKEN_CONFIG.REFRESH_EXPIRY,
    });

    // Hash and persist in parallel — hash is CPU-bound, create is IO-bound, no dependency
    const expiresAt = new Date(Date.now() + TOKEN_CONFIG.REFRESH_EXPIRY_MS);
    const hashedToken = await argon2.hash(refreshToken, { memoryCost: 65536, timeCost: 2, parallelism: 1 });

    await this.prisma.refreshToken.create({
      data: { id: sessionId, userId: user.id, token: hashedToken, ipAddress, userAgent, expiresAt },
    });

    this.logger.debug(`Token pair generated for user ${user.id}, session ${sessionId}`);

    return { accessToken, refreshToken };
  }

  // ──────────────────────────────────────────────
  // TOKEN REVOCATION
  // ──────────────────────────────────────────────

  async revokeToken(sessionId: string): Promise<void> {
    // ✅ Guard — never attempt DB update with undefined/empty sessionId
    if (!sessionId) {
      this.logger.warn('revokeToken called with no sessionId — skipping');
      return;
    }

    try {
      await this.prisma.refreshToken.update({
        where: { id: sessionId },
        data:  { revokedAt: new Date() },
      });
      this.logger.debug(`Session revoked: ${sessionId}`);
    } catch (err: unknown) {
      // P2025 = record not found — already revoked or expired, fine
      const code = (err as any)?.code;
      if (code === 'P2025') {
        this.logger.debug(`Session already revoked or not found: ${sessionId}`);
      } else {
        // Unexpected error — log it properly
        const message = err instanceof Error ? err.message : String(err);
        this.logger.error(`Failed to revoke session ${sessionId}: ${message}`);
      }
    }
  }

  async revokeAllUserTokens(userId: string): Promise<void> {
    // ✅ Guard
    if (!userId) {
      this.logger.warn('revokeAllUserTokens called with no userId — skipping');
      return;
    }

    const { count } = await this.prisma.refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data:  { revokedAt: new Date() },
    });

    this.logger.log(`Revoked ${count} sessions for user ${userId}`);
  }

  // ──────────────────────────────────────────────
  // ACCESS TOKEN VALIDATION
  // ──────────────────────────────────────────────

  async validateAccessToken(
    token: string,
  ): Promise<{ valid: boolean; userId?: string }> {
    if (!token) return { valid: false };

    try {
      const payload = this.jwt.verify(token, {
        secret: this.config.getOrThrow('JWT_ACCESS_SECRET'),
      }) as JwtPayload;

      return { valid: true, userId: payload.sub };
    } catch {
      return { valid: false };
    }
  }

  // ──────────────────────────────────────────────
  // REFRESH TOKEN VALIDATION
  // ──────────────────────────────────────────────

  async validateRefreshToken(
    sessionId:    string,
    refreshToken: string,
  ): Promise<{ valid: boolean; userId?: string; error?: string }> {

    // ✅ Guard
    if (!sessionId || !refreshToken) {
      return { valid: false, error: 'Missing session ID or refresh token' };
    }

    // Only select what we need — avoid fetching full user row just for status check
    const record = await this.prisma.refreshToken.findUnique({
      where:  { id: sessionId },
      select: {
        token:     true,
        userId:    true,
        revokedAt: true,
        expiresAt: true,
        user:      { select: { status: true } },
      },
    });

    if (!record) {
      return { valid: false, error: 'Session not found' };
    }

    if (record.revokedAt) {
      this.logger.warn(`Token reuse detected for session ${sessionId}, user ${record.userId} — revoking all sessions`);
      await this.revokeAllUserTokens(record.userId);
      return { valid: false, error: 'Session revoked' };
    }

    if (record.expiresAt < new Date()) {
      return { valid: false, error: 'Session expired' };
    }

    const isValid = await argon2.verify(record.token, refreshToken);
    if (!isValid) {
      this.logger.warn(`Token mismatch for session ${sessionId}, user ${record.userId} — revoking all sessions`);
      await this.revokeAllUserTokens(record.userId);
      return { valid: false, error: 'Token mismatch — all sessions revoked' };
    }

    if (record.user.status !== 'ACTIVE') {
      return { valid: false, error: 'Account inactive' };
    }

    return { valid: true, userId: record.userId };
  }

  // ──────────────────────────────────────────────
  // RATE LIMITING
  // ──────────────────────────────────────────────

  async checkLoginLimit(identifier: string): Promise<{
    allowed:     boolean;
    retryAfter?: number;
  }> {
    const { max, windowSeconds } = RATE_LIMITS.LOGIN;
    const key = `ratelimit:login:${identifier}`;

    try {
      const current = await this.redisService.incr(key);

      if (current === 1) {
        await this.redisService.expire(key, windowSeconds);
      }

      if (current > max) {
        const ttl = await this.redisService.ttl(key);

        this.logger.warn(`Login rate limit exceeded: ${identifier}`);

        return {
          allowed:    false,
          retryAfter: ttl > 0 ? ttl : windowSeconds,
        };
      }

      return { allowed: true };
    } catch {
      // Fail-open — don't block users if Redis is down
      return { allowed: true };
    }
  }

  // ──────────────────────────────────────────────
  // CLEANUP
  // ──────────────────────────────────────────────

  async cleanupExpiredTokens(): Promise<number> {
    const { count } = await this.prisma.refreshToken.deleteMany({
      where: {
        OR: [
          { expiresAt: { lt: new Date() } },
          { revokedAt: { not: null } },
        ],
      },
    });

    this.logger.log(`Cleaned up ${count} expired/revoked sessions`);
    return count;
  }
}