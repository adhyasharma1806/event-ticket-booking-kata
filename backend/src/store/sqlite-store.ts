import { createTransactionRunner, type Db } from '../db/connection';
import { SqliteBookingRepository } from '../repositories/sqlite/booking.repository';
import { SqliteEventRepository } from '../repositories/sqlite/event.repository';
import { SqliteUserRepository } from '../repositories/sqlite/user.repository';
import type { Store } from '../app';

/**
 * The SQLite store, used locally and in the tests.
 *
 * Kept out of app.ts so the serverless bundle never pulls in the native
 * better-sqlite3 module.
 */
export function createSqliteStore(db: Db): Store {
  return {
    users: new SqliteUserRepository(db),
    events: new SqliteEventRepository(db),
    bookings: new SqliteBookingRepository(db),
    transaction: createTransactionRunner(db),
  };
}
