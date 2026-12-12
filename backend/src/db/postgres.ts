import { Pool } from 'pg';
import type { TransactionRunner } from './connection';
import { POSTGRES_SCHEMA } from './postgres/schema';

export type PgPool = Pool;

/**
 * Postgres pool for the deployed environment.
 *
 * Vercel's Postgres integration hands the connection string over in
 * DATABASE_URL. Serverless functions are recycled often, so the pool is small
 * and connections are allowed to idle out.
 */
export function createPool(connectionString: string): PgPool {
  return new Pool({
    connectionString,
    max: 3,
    idleTimeoutMillis: 10_000,
    connectionTimeoutMillis: 10_000,
    ssl: connectionString.includes('sslmode=require') || connectionString.includes('neon.tech')
      ? { rejectUnauthorized: false }
      : undefined,
  });
}

/** Applies the schema. Idempotent, so it is safe on every cold start. */
export async function ensureSchema(pool: PgPool): Promise<void> {
  await pool.query(POSTGRES_SCHEMA);
}

export function createPostgresTransactionRunner(pool: PgPool): TransactionRunner {
  return {
    async run<T>(work: () => Promise<T>): Promise<T> {
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        const result = await work();
        await client.query('COMMIT');
        return result;
      } catch (error) {
        await client.query('ROLLBACK');
        throw error;
      } finally {
        client.release();
      }
    },
  };
}
