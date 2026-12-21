import { createHash, randomInt, timingSafeEqual } from 'crypto';

/**
 * Generates a cryptographically random numeric OTP.
 */
export function generateOtp(length: number = 6): string {
  if (length < 4 || length > 10) {
    throw new Error('OTP length must be between 4 and 10');
  }
  const min = Math.pow(10, length - 1);
  const max = Math.pow(10, length) - 1;
  return String(randomInt(min, max + 1));
}

/**
 * Hashes an OTP code with SHA-256.
 * Used for storage — never store raw OTP codes.
 */
export function hashOtp(code: string): string {
  return createHash('sha256').update(code.trim()).digest('hex');
}

/**
 * Timing-safe comparison of two hex strings (hashed OTPs).
 */
export function safeCompareHashes(a: string, b: string): boolean {
  if (a.length !== b.length) {
    // Perform dummy comparison to prevent timing leak on length
    const dummy = Buffer.from(a, 'utf8');
    timingSafeEqual(dummy, dummy);
    return false;
  }
  return timingSafeEqual(Buffer.from(a, 'utf8'), Buffer.from(b, 'utf8'));
}