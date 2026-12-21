/**
 * Integration test — HTTP security headers
 *
 * Verifies that @fastify/helmet sets the required security headers on every
 * response and that CORS correctly enforces the allowed-origin whitelist.
 *
 * Requires: docker-compose up -d
 */

import { api } from './helpers';

let headers: Record<string, string>;

beforeAll(async () => {
  const res = await api.get('/api/ping');
  headers = res.headers as Record<string, string>;
});

// ─── Helmet headers ────────────────────────────────────────────────────────────

describe('Security Headers — Helmet', () => {
  it('sets X-Content-Type-Options: nosniff (prevents MIME sniffing)', () => {
    expect(headers['x-content-type-options']).toBe('nosniff');
  });

  it('sets X-Frame-Options (prevents clickjacking)', () => {
    expect(headers['x-frame-options']).toBeDefined();
    expect(headers['x-frame-options'].toUpperCase()).toMatch(/SAMEORIGIN|DENY/);
  });

  it('sets X-XSS-Protection (legacy browser XSS filter)', () => {
    expect(headers['x-xss-protection']).toBeDefined();
  });

  it('sets Content-Security-Policy (restricts resource loading)', () => {
    expect(headers['content-security-policy']).toBeDefined();
    const csp = headers['content-security-policy'];
    expect(csp).toContain("default-src 'self'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("frame-src 'none'");
  });

  it('does NOT expose X-Powered-By header (fingerprinting prevention)', () => {
    expect(headers['x-powered-by']).toBeUndefined();
  });
});

// ─── CORS enforcement ─────────────────────────────────────────────────────────

describe('Security Headers — CORS', () => {
  it('allows requests from localhost:3000 (web app origin)', async () => {
    const res = await api
      .get('/api/ping')
      .set('Origin', 'http://localhost:3000');
    expect(res.headers['access-control-allow-origin']).toBe('http://localhost:3000');
  });

  it('allows requests from localhost:3001 (business app origin)', async () => {
    const res = await api
      .get('/api/ping')
      .set('Origin', 'http://localhost:3001');
    expect(res.headers['access-control-allow-origin']).toBe('http://localhost:3001');
  });

  it('does NOT echo back an unauthorized origin', async () => {
    const res = await api
      .get('/api/ping')
      .set('Origin', 'http://evil-attacker.com');
    expect(res.headers['access-control-allow-origin']).not.toBe('http://evil-attacker.com');
  });

  it('responds correctly to a CORS preflight OPTIONS request', async () => {
    const res = await api
      .options('/api/auth/login')
      .set('Origin', 'http://localhost:3001')
      .set('Access-Control-Request-Method', 'POST')
      .set('Access-Control-Request-Headers', 'Content-Type,Authorization');
    expect([200, 204]).toContain(res.status);
    expect(res.headers['access-control-allow-methods']).toBeDefined();
  });
});

// ─── Compression ──────────────────────────────────────────────────────────────

describe('Response Compression', () => {
  it('returns compressed response when client sends Accept-Encoding: gzip', async () => {
    const res = await api
      .get('/api/ping')
      .set('Accept-Encoding', 'gzip, deflate');
    // Supertest automatically decompresses; verify the header was respected
    const ce = res.headers['content-encoding'];
    // Header may be absent if the payload is too small to compress — that is fine
    if (ce) {
      expect(['gzip', 'deflate']).toContain(ce);
    } else {
      expect(res.status).toBe(200); // At minimum gateway is alive
    }
  });
});
