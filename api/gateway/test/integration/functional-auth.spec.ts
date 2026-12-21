/**
 * Integration test — Auth endpoint functional validation
 *
 * Verifies that the gateway correctly validates input on auth endpoints,
 * returning HTTP 400 with a structured error body for malformed requests.
 * This also demonstrates injection-resistance at the API boundary.
 *
 * Requires: docker-compose up -d
 */

import { api } from './helpers';

describe('POST /api/auth/register — input validation', () => {
  it('returns 400 when email is missing', async () => {
    const res = await api.post('/api/auth/register').send({
      password: 'SecurePass1',
      firstName: 'John',
      lastName: 'Doe',
    });
    expect(res.status).toBe(400);
  });

  it('returns 400 when email format is invalid', async () => {
    const res = await api.post('/api/auth/register').send({
      email: 'not-an-email',
      password: 'SecurePass1',
      firstName: 'John',
      lastName: 'Doe',
    });
    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Validation failed');
  });

  it('returns 400 for SQL injection pattern in email field', async () => {
    const res = await api.post('/api/auth/register').send({
      email: "' OR '1'='1'; DROP TABLE users; --",
      password: 'SecurePass1',
      firstName: 'John',
      lastName: 'Doe',
    });
    expect(res.status).toBe(400);
  });

  it('returns 400 for XSS payload in email field', async () => {
    const res = await api.post('/api/auth/register').send({
      email: '<script>alert("xss")</script>@evil.com',
      password: 'SecurePass1',
      firstName: 'John',
      lastName: 'Doe',
    });
    expect(res.status).toBe(400);
  });

  it('returns 400 when password is too short (< 8 chars)', async () => {
    const res = await api.post('/api/auth/register').send({
      email: 'valid@example.com',
      password: 'short',
      firstName: 'John',
      lastName: 'Doe',
    });
    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Validation failed');
  });

  it('returns 400 when firstName is missing', async () => {
    const res = await api.post('/api/auth/register').send({
      email: 'valid@example.com',
      password: 'SecurePass1',
      lastName: 'Doe',
    });
    expect(res.status).toBe(400);
  });

  it('returns 400 when username contains invalid characters (XSS guard)', async () => {
    const res = await api.post('/api/auth/register').send({
      email: 'valid@example.com',
      password: 'SecurePass1',
      firstName: 'John',
      lastName: 'Doe',
      username: '<img src=x onerror=alert(1)>',
    });
    expect(res.status).toBe(400);
  });

  it('returns 400 when username contains SQL wildcard characters', async () => {
    const res = await api.post('/api/auth/register').send({
      email: 'valid@example.com',
      password: 'SecurePass1',
      firstName: 'John',
      lastName: 'Doe',
      username: "admin'--",
    });
    expect(res.status).toBe(400);
  });

  it('returns 400 when request body is empty', async () => {
    const res = await api.post('/api/auth/register').send({});
    expect(res.status).toBe(400);
  });

  it('returns 400 when request body is a raw string', async () => {
    const res = await api
      .post('/api/auth/register')
      .set('Content-Type', 'application/json')
      .send('"just a string"');
    expect(res.status).toBe(400);
  });
});

describe('POST /api/auth/login — input validation', () => {
  it('returns 400 when no identifier is provided', async () => {
    const res = await api.post('/api/auth/login').send({ password: 'pass' });
    expect(res.status).toBe(400);
  });

  it('returns 400 when password is empty', async () => {
    const res = await api.post('/api/auth/login').send({
      email: 'user@example.com',
      password: '',
    });
    expect(res.status).toBe(400);
  });

  it('returns 400 when body is completely empty', async () => {
    const res = await api.post('/api/auth/login').send({});
    expect(res.status).toBe(400);
  });

  it('returns 400 or 401 for SQL injection in password (NOT 500)', async () => {
    const res = await api.post('/api/auth/login').send({
      email: 'user@example.com',
      password: "' OR '1'='1",
    });
    // Must not be a 500 — Prisma parameterized queries prevent any DB error
    expect(res.status).not.toBe(500);
    expect([400, 401]).toContain(res.status);
  });
});

describe('POST /api/auth/forgot-password — input validation', () => {
  it('returns 400 when neither email nor phone is provided', async () => {
    const res = await api.post('/api/auth/forgot-password').send({});
    expect(res.status).toBe(400);
  });

  it('returns 400 for malformed email', async () => {
    const res = await api
      .post('/api/auth/forgot-password')
      .send({ email: 'not-valid' });
    expect(res.status).toBe(400);
  });

  it('returns 400 for SQL injection in email field', async () => {
    const res = await api
      .post('/api/auth/forgot-password')
      .send({ email: "'; DROP TABLE users; --" });
    expect(res.status).toBe(400);
  });
});

describe('Validation error response format', () => {
  it('validation errors return structured JSON with message + errors array', async () => {
    const res = await api.post('/api/auth/register').send({
      email: 'bad',
      password: 'x',
      firstName: '',
      lastName: '',
    });
    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty('message', 'Validation failed');
    expect(Array.isArray(res.body.errors)).toBe(true);
    expect(res.body.errors.length).toBeGreaterThan(0);
  });
});
