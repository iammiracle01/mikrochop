import { timingSafeEqual, randomBytes } from 'crypto';
import { Injectable, OnModuleInit, Logger } from '@nestjs/common';

import {
  OTP_CONFIG,
  OTP_COOLDOWN_SECONDS,
  RATE_LIMITS,
} from './lib/constants';

import {
  OtpCooldownResult,
  OtpType,
  OtpVerifyResult,
  RateLimitResult,
  StoredOtp,
} from './lib/types';

import { generateOtp, hashOtp } from './lib/utils';
import { RedisService } from '../../redis/redis.service';

@Injectable()
export class OtpService implements OnModuleInit {
  private readonly logger = new Logger(OtpService.name);

  constructor(private readonly redisService: RedisService) {}

  onModuleInit(): void {
    this.logger.log('OtpService initialized');
  }

  // ──────────────────────────────────────────────
  // KEY HELPERS
  // ──────────────────────────────────────────────

  private getOtpKey(type: OtpType, identifier: string): string {
    return `otp:${type}:${identifier}`;
  }

  private getRateLimitKey(prefix: string, identifier: string): string {
    return `${prefix}:${identifier}`;
  }

  // ──────────────────────────────────────────────
  // CREATE OTP
  // ──────────────────────────────────────────────

  async checkCooldown(
    type: OtpType,
    identifier: string,
  ): Promise<OtpCooldownResult> {
    const key = this.getOtpKey(type, identifier);
    const raw = await this.redisService.get(key);

    if (!raw) return { allowed: true };

    try {
      const data: StoredOtp = JSON.parse(raw);
      const elapsed = (Date.now() - data.createdAt) / 1000;

      if (elapsed < OTP_COOLDOWN_SECONDS) {
        return {
          allowed: false,
          waitSeconds: Math.ceil(OTP_COOLDOWN_SECONDS - elapsed),
        };
      }

      return { allowed: true };
    } catch {
      return { allowed: true };
    }
  }

  async createOtp(type: OtpType, identifier: string): Promise<string> {
    const code = generateOtp(OTP_CONFIG.CODE_LENGTH);
    const hashedCode = hashOtp(code);
    const key = this.getOtpKey(type, identifier);

    const storedData: StoredOtp = {
      hashedCode,
      attempts: 0,
      createdAt: Date.now(),
    };

    await this.redisService.set(
      key,
      JSON.stringify(storedData),
      OTP_CONFIG.EXPIRY_SECONDS,
    );

    this.logger.log(`OTP created for ${type}:${identifier}`);
    return code;
  }

  // ──────────────────────────────────────────────
  // VERIFY OTP
  // ──────────────────────────────────────────────

  async verifyOtp(
    type: OtpType,
    identifier: string,
    code: string,
  ): Promise<OtpVerifyResult> {
    const key = this.getOtpKey(type, identifier);
    const raw = await this.redisService.get(key);

    if (!raw) {
      this.performDummyComparison();
      return {
        valid: false,
        expired: true,
        error: 'Code expired or not found. Request a new one.',
      };
    }

    let data: StoredOtp;

    try {
      data = JSON.parse(raw);
    } catch {
      await this.redisService.del(key);
      this.logger.error(`Corrupted OTP data for ${type}:${identifier}`);
      return {
        valid: false,
        expired: true,
        error: 'Code expired or not found. Request a new one.',
      };
    }

    if (data.attempts >= OTP_CONFIG.MAX_ATTEMPTS) {
      await this.redisService.del(key);
      this.logger.warn(`OTP max attempts reached for ${type}:${identifier}`);
      return {
        valid: false,
        expired: false,
        error: 'Too many failed attempts. Request a new code.',
      };
    }

    const submittedHash = hashOtp(code);
    const isMatch = this.timingSafeCompare(submittedHash, data.hashedCode);

    if (!isMatch) {
      data.attempts += 1;

      if (data.attempts >= OTP_CONFIG.MAX_ATTEMPTS) {
        await this.redisService.del(key);
        this.logger.warn(`OTP max attempts reached for ${type}:${identifier}`);
        return {
          valid: false,
          expired: false,
          error: 'Too many failed attempts. Request a new code.',
        };
      }

      await this.updateOtpWithTtl(key, data);

      this.logger.warn(
        `Invalid OTP attempt ${data.attempts}/${OTP_CONFIG.MAX_ATTEMPTS} for ${type}:${identifier}`,
      );

      return {
        valid: false,
        expired: false,
        error: 'Invalid code.',
      };
    }

    await this.redisService.del(key);
    this.logger.log(`OTP verified for ${type}:${identifier}`);

    return {
      valid: true,
      expired: false,
    };
  }

  // ──────────────────────────────────────────────
  // INVALIDATE OTP
  // ──────────────────────────────────────────────

  async invalidateOtp(type: OtpType, identifier: string): Promise<void> {
    const key = this.getOtpKey(type, identifier);
    await this.redisService.del(key);
    this.logger.debug(`OTP invalidated for ${type}:${identifier}`);
  }

  async invalidateAllUserOtps(
    email: string | null,
    phone?: string,
  ): Promise<void> {
    const types: OtpType[] = [
      'email-verification',
      'phone-verification',
      'password-reset',
    ];

    const keys = types.flatMap((type) => [
      ...(email ? [this.getOtpKey(type, email)] : []),
      ...(phone ? [this.getOtpKey(type, phone)] : []),
    ]);

    if (keys.length > 0) {
      await this.redisService.delMany(keys);
    }

    this.logger.debug(`All OTPs invalidated for ${email}`);
  }

  // ──────────────────────────────────────────────
  // RATE LIMITING
  // ──────────────────────────────────────────────

  async checkSendLimit(identifier: string): Promise<RateLimitResult> {
    const { max, windowSeconds } = RATE_LIMITS.OTP_SEND;
    return this.checkRateLimit(
      identifier,
      max,
      windowSeconds,
      'ratelimit:otp-send',
    );
  }

  async checkVerifyLimit(identifier: string): Promise<RateLimitResult> {
    const { max, windowSeconds } = RATE_LIMITS.OTP_VERIFY;
    return this.checkRateLimit(
      identifier,
      max,
      windowSeconds,
      'ratelimit:otp-verify',
    );
  }

  private async checkRateLimit(
    identifier: string,
    limit: number,
    windowSeconds: number,
    prefix: string,
  ): Promise<RateLimitResult> {
    const key = this.getRateLimitKey(prefix, identifier);

    try {
      const current = await this.redisService.incr(key);

      if (current === 1) {
        await this.redisService.expire(key, windowSeconds);
      }

      if (current > limit) {
        const ttl = await this.redisService.ttl(key);
        this.logger.warn(`Rate limit exceeded for ${prefix}:${identifier}`);

        return {
          allowed: false,
          retryAfter: ttl > 0 ? ttl : windowSeconds,
        };
      }

      return { allowed: true };
    } catch (error) {
      this.logger.error(
        'Rate limit check failed, failing open',
        this.formatError(error),
      );
      return { allowed: true };
    }
  }

  // ──────────────────────────────────────────────
  // PRIVATE HELPERS
  // ──────────────────────────────────────────────

  private async updateOtpWithTtl(key: string, data: StoredOtp): Promise<void> {
    const ttl = await this.redisService.ttl(key);

    if (ttl > 0) {
      await this.redisService.set(key, JSON.stringify(data), ttl);
    } else {
      this.logger.error(`OTP key ${key} has no expiry, setting default`);
      await this.redisService.set(
        key,
        JSON.stringify(data),
        OTP_CONFIG.EXPIRY_SECONDS,
      );
    }
  }

  private timingSafeCompare(a: string, b: string): boolean {
    const maxLen = Math.max(a.length, b.length, 1);
    const bufA = Buffer.alloc(maxLen, 0);
    const bufB = Buffer.alloc(maxLen, 0);

    Buffer.from(a, 'utf8').copy(bufA);
    Buffer.from(b, 'utf8').copy(bufB);

    const equal = timingSafeEqual(bufA, bufB);
    return equal && a.length === b.length;
  }

  private performDummyComparison(): void {
    const dummy = randomBytes(32).toString('hex');
    this.timingSafeCompare(dummy, dummy);
  }

  private formatError(error: unknown): string {
    if (error instanceof Error) return error.stack || error.message;
    if (typeof error === 'string') return error;

    try {
      return JSON.stringify(error);
    } catch {
      return String(error);
    }
  }
}