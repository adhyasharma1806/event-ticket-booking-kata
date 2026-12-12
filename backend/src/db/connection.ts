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

/** Runs a unit of work atomically. Nested calls join the outer transaction. */
export interface TransactionRunner {
  run<T>(work: () => T): T;
}

export function createTransactionRunner(db: Db): TransactionRunner {
  return {
    run: <T>(work: () => T): T => db.transaction(work)(),
  };
}
