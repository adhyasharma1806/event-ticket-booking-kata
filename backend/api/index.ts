import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Express } from 'express';
import { loadConfig } from '../src/config';
import { createPool, createPostgresTransactionRunner, ensureSchema } from '../src/db/postgres';
import { createApplication, type Store } from '../src/app';
import { seedDemoData } from '../src/seed/demo';
import { PostgresBookingRepository } from '../src/repositories/postgres/booking.repository';
import { PostgresEventRepository } from '../src/repositories/postgres/event.repository';
import { PostgresUserRepository } from '../src/repositories/postgres/user.repository';

/**
 * Vercel serverless entry point.
 *
 * One function serves the whole REST API. Everything is built lazily on the
 * first request of a warm instance: the Postgres pool, the schema, the demo
 * seed for an empty database, and the Express app. Building lazily means a
 * misconfiguration produces a readable error per request instead of a silent
 * import-time crash with no log line.
 */
let appPromise: Promise<Express> | null = null;

async function build(): Promise<Express> {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error('DATABASE_URL is not set for this function');
  }

  const pool = createPool(connectionString);
  const store: Store = {
    users: new PostgresUserRepository(pool),
    events: new PostgresEventRepository(pool),
    bookings: new PostgresBookingRepository(pool),
    transaction: createPostgresTransactionRunner(pool),
  };

  await ensureSchema(pool);

  const { app, services } = createApplication(store, loadConfig());
  const { rows } = await pool.query<{ total: string }>('SELECT COUNT(*)::text AS total FROM users');
  if (Number(rows[0]?.total ?? 0) === 0) {
    await seedDemoData(services);
  }
  return app;
}

function getApp(): Promise<Express> {
  if (!appPromise) {
    appPromise = build().catch((error) => {
      // Let the next request try again rather than caching a broken instance.
      appPromise = null;
      throw error;
    });
  }
  return appPromise;
}

export default async function handler(req: IncomingMessage, res: ServerResponse): Promise<void> {
  try {
    const app = await getApp();
    app(req as never, res as never);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown startup error';
    console.error('API bootstrap failed:', error);
    res.statusCode = 500;
    res.setHeader('content-type', 'application/json');
    res.end(JSON.stringify({ error: { code: 'BOOTSTRAP_FAILED', message } }));
  }
}
