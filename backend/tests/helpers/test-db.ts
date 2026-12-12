import { openDatabase, type Db } from '../../src/db/connection';

/**
 * Every test gets its own in-memory SQLite database with the real schema, so
 * tests exercise the same SQL the application runs without sharing state.
 */
export function createTestDb(): Db {
  return openDatabase(':memory:');
}
