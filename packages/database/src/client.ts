
import { Pool } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "./generated/prisma/client";

// A managed pg pool instead of letting the adapter create an untuned one.
// Supabase's pooler closes idle connections server-side; without tuning, our
// pool hands out a dead connection and the next query throws "Connection
// terminated unexpectedly". keepAlive + a short idle timeout + an error handler
// keep the pool healthy and stop a dropped idle connection from crashing.
const globalForPool = globalThis as unknown as { __dbPool?: Pool };

const pool =
  globalForPool.__dbPool ??
  new Pool({
    connectionString: process.env.DATABASE_URL,
    max: 10,
    // Close idle connections before Supabase does, so we never reuse a dead one.
    idleTimeoutMillis: 30_000,
    // Fail fast if a fresh connection can't be acquired (flaky network).
    connectionTimeoutMillis: 10_000,
    // TCP keepalive surfaces dropped connections quickly.
    keepAlive: true,
  });

// Idle clients can emit errors when the server closes them. Without a listener
// this becomes an unhandled 'error' event and crashes the process — swallow and
// log; pg-pool will discard and replace the connection on the next checkout.
if (!globalForPool.__dbPool) {
  pool.on("error", (err) => {
    // eslint-disable-next-line no-console
    console.error("[db] idle pool client error:", err.message);
  });
  if (process.env.NODE_ENV !== "production") globalForPool.__dbPool = pool;
}

const adapter = new PrismaPg(pool);

const globalForPrisma = globalThis as unknown as { prisma: PrismaClient };

export const prisma =
  globalForPrisma.prisma ||
  new PrismaClient({
    adapter,
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
