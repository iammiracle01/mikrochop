/**
 * Shared helpers for integration tests.
 *
 * Integration tests run against a live gateway instance.
 * Start the stack first:
 *   docker-compose up -d
 * Then run:
 *   pnpm --filter @mikrochop/gateway test:integration
 */

import supertest from 'supertest';

const BASE_URL = process.env.API_URL ?? 'http://localhost:4000';

export const api = supertest(BASE_URL);

/** Pause for ms milliseconds (used between rate-limit bursts). */
export const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));
