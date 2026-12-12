import type { IncomingMessage, ServerResponse } from 'node:http';
import { loadConfig } from '../backend/src/config';
import { createPool, createPostgresTransactionRunner, ensureSchema } from '../backend/src/db/postgres';
import { createApplication, type Store } from '../backend/src/app';
import { seedDemoData } from '../backend/src/seed/demo';
import { PostgresBookingRepository } from '../backend/src/repositories/postgres/booking.repository';
import { PostgresEventRepository } from '../backend/src/repositories/postgres/event.repository';
import { PostgresUserRepository } from '../backend/src/repositories/postgres/user.repository';

/**
 * Vercel serverless entry point.
 *
 * One function serves the whole REST API. The Postgres pool and the Express app
 * are created once per warm instance, and the schema is applied on first use so
 * a fresh database is ready before the first request is answered.
 */
const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error('DATABASE_URL is not set: the deployed API needs a Postgres connection string.');
}

const pool = createPool(connectionString);
const store: Store = {
  users: new PostgresUserRepository(pool),
  events: new PostgresEventRepository(pool),
  bookings: new PostgresBookingRepository(pool),
  transaction: createPostgresTransactionRunner(pool),
};

const config = loadConfig();
const { app, services } = createApplication(store, config);

let ready: Promise<void> | null = null;

/**
 * Prepare the database once per warm instance: apply the schema, then seed the
 * demo data if the database is empty, so a fresh deployment is never blank.
 */
async function prepare(): Promise<void> {
  await ensureSchema(pool);
  const { rows } = await pool.query<{ total: string }>('SELECT COUNT(*)::text AS total FROM users');
  if (Number(rows[0]?.total ?? 0) === 0) {
    await seedDemoData(services);
  }
}

export default async function handler(req: IncomingMessage, res: ServerResponse): Promise<void> {
  if (!ready) {
    ready = prepare().catch((error) => {
      ready = null;
      throw error;
    });
  }
  await ready;
  app(req as never, res as never);
}
