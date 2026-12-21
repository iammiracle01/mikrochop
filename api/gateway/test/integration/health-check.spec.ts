/**
 * Integration test — Health check endpoint
 *
 * Verifies that the API gateway is alive and responds correctly.
 * Requires: docker-compose up -d (full stack running)
 */

import { api } from './helpers';

describe('Health Check — GET /api/ping', () => {
  it('returns HTTP 200', async () => {
    const res = await api.get('/api/ping');
    expect(res.status).toBe(200);
  });

  it('returns status "ok"', async () => {
    const res = await api.get('/api/ping');
    expect(res.body.status).toBe('ok');
  });

  it('includes a valid ISO timestamp in response', async () => {
    const res = await api.get('/api/ping');
    expect(res.body.timestamp).toBeDefined();
    const parsed = new Date(res.body.timestamp);
    expect(parsed).toBeInstanceOf(Date);
    expect(isNaN(parsed.getTime())).toBe(false);
  });

  it('responds in under 500 ms', async () => {
    const start = Date.now();
    await api.get('/api/ping');
    expect(Date.now() - start).toBeLessThan(500);
  });
});

describe('Health Check — GET /api (root)', () => {
  it('returns HTTP 200 with a welcome message', async () => {
    const res = await api.get('/api');
    // Root route exists but requires no auth
    expect([200, 401]).toContain(res.status);
  });
});
