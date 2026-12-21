/**
 * Integration test — Rate limiting
 *
 * Verifies that the NestJS ThrottlerModule (and supplementary Nginx limits)
 * reject requests that exceed configured thresholds.
 *
 * Auth routes:  3 requests / 60 seconds  (register)
 *               5 requests / 60 seconds  (login)
 * Global:     100 requests / 60 seconds
 *
 * IMPORTANT: Run these tests in isolation to avoid interfering with the
 * throttler state from other test suites:
 *   pnpm --filter @mikrochop/gateway test:integration -- rate-limiting
 *
 * Requires: docker-compose up -d
 */

import { api, sleep } from './helpers';

// Give the throttler 1 s to reset between describe blocks that reuse the same IP.
// In CI, use a fresh container between test runs.

describe('Rate Limiting — POST /api/auth/register (limit: 3 req / 60 s)', () => {
  const payload = {
    email: 'ratelimit_reg@test.invalid',
    password: 'TestPassword123',
    firstName: 'Rate',
    lastName: 'Test',
  };

  it('allows the first 3 requests (may return 400/409, never 429)', async () => {
    for (let i = 0; i < 3; i++) {
      const res = await api.post('/api/auth/register').send(payload);
      expect(res.status).not.toBe(429);
    }
  });

  it('returns 429 Too Many Requests on the 4th request within the window', async () => {
    const res = await api.post('/api/auth/register').send(payload);
    expect(res.status).toBe(429);
  });
}, 15_000);

describe('Rate Limiting — POST /api/auth/login (limit: 5 req / 60 s)', () => {
  const payload = {
    email: 'ratelimit_login@test.invalid',
    password: 'AnyPassword',
  };

  // Give register throttle a moment before hitting login
  beforeAll(() => sleep(1_000));

  it('allows the first 5 requests', async () => {
    for (let i = 0; i < 5; i++) {
      const res = await api.post('/api/auth/login').send(payload);
      expect(res.status).not.toBe(429);
    }
  });

  it('returns 429 on the 6th request within the window', async () => {
    const res = await api.post('/api/auth/login').send(payload);
    expect(res.status).toBe(429);
  });
}, 20_000);

describe('Rate Limiting — 429 response format', () => {
  it('429 response contains a meaningful error body', async () => {
    // Exhaust the register limit first
    const payload = { email: 'fmt@test.invalid', password: 'P@ss1234', firstName: 'F', lastName: 'L' };
    for (let i = 0; i < 3; i++) {
      await api.post('/api/auth/register').send(payload);
    }
    const res = await api.post('/api/auth/register').send(payload);
    expect(res.status).toBe(429);
    // NestJS ThrottlerGuard sets statusCode in body
    expect(res.body).toHaveProperty('statusCode', 429);
  }, 15_000);
});
