import express, { type Express } from 'express';
import { loadConfig } from '../backend/src/config';
import { createPool, createPostgresTransactionRunner, ensureSchema } from '../backend/src/db/postgres';
import { createApplication, type Store } from '../backend/src/app';
import { seedDemoData } from '../backend/src/seed/demo';
import { PostgresBookingRepository } from '../backend/src/repositories/postgres/booking.repository';
import { PostgresEventRepository } from '../backend/src/repositories/postgres/event.repository';
import { PostgresUserRepository } from '../backend/src/repositories/postgres/user.repository';

/**
 * Vercel entry point for the REST API.
 *
 * The Express framework on Vercel needs a synchronous default export that is
 * the application itself, so this file exports a thin app whose only job is to
 * hand each request to the real one. The real app (Postgres pool, schema, demo
 * seed, routes) is built on the first request of a warm instance, which means a
 * misconfigured deployment answers with a readable JSON error and a log line
 * instead of a silent import-time crash.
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

const app = express();

app.use((req, res, next) => {
  getApp()
    .then((inner) => {
      inner(req, res, next);
    })
    .catch((error: unknown) => {
      const message = error instanceof Error ? error.message : 'Unknown startup error';
      console.error('API bootstrap failed:', error);
      if (res.headersSent) {
        next(error);
        return;
      }
      res.statusCode = 500;
      res.setHeader('content-type', 'application/json');
      res.end(JSON.stringify({ error: { code: 'BOOTSTRAP_FAILED', message } }));
    });
});

export default app;
