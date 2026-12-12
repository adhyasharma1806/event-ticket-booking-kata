import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';

export type Db = Database.Database;

const SCHEMA_PATH = path.join(__dirname, 'schema.sql');

/**
 * Opens (and if needed creates) the SQLite database and applies the schema.
 *
 * The schema is idempotent, so opening an existing file is safe. Foreign keys
 * are enabled explicitly because SQLite leaves them off by default.
 */
export function openDatabase(file: string): Db {
  if (file !== ':memory:') {
    fs.mkdirSync(path.dirname(path.resolve(file)), { recursive: true });
  }
  const db = new Database(file);
  db.pragma('foreign_keys = ON');
  if (file !== ':memory:') {
    // WAL keeps readers working while a write is in flight; it needs a real file.
    db.pragma('journal_mode = WAL');
  }
  db.exec(fs.readFileSync(SCHEMA_PATH, 'utf8'));
  return db;
}

/** Runs a unit of work atomically. */
export interface TransactionRunner {
  run<T>(work: () => Promise<T>): Promise<T>;
}

/**
 * SQLite transaction runner.
 *
 * better-sqlite3's own `transaction()` helper cannot wrap async work, so the
 * transaction is driven explicitly. The connection is single-threaded, so
 * BEGIN/COMMIT around the awaited work is safe here.
 */
export function createTransactionRunner(db: Db): TransactionRunner {
  return {
    async run<T>(work: () => Promise<T>): Promise<T> {
      db.exec('BEGIN IMMEDIATE');
      try {
        const result = await work();
        db.exec('COMMIT');
        return result;
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      }
    },
  };
}
