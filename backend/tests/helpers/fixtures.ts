import { createTestDb } from './test-db';
import { SqliteEventRepository } from '../../src/repositories/sqlite/event.repository';
import { SqliteBookingRepository } from '../../src/repositories/sqlite/booking.repository';
import { SqliteUserRepository } from '../../src/repositories/sqlite/user.repository';
import { EventService } from '../../src/services/event.service';
import { BookingService } from '../../src/services/booking.service';
import { createTransactionRunner, type Db } from '../../src/db/connection';
import { fixedClock } from '../../src/domain/clock';
import type { Actor } from '../../src/domain/types';
import type { CreateEventInput } from '../../src/services/event.service';

export const NOW = '2026-12-12T10:00:00.000Z';
export const IN_TEN_DAYS = '2026-12-22T18:30:00.000Z';

export const adminActor: Actor = { id: 'admin-1', role: 'admin', email: 'admin@example.com' };
export const userActor: Actor = { id: 'user-1', role: 'user', email: 'user@example.com' };
export const otherUserActor: Actor = { id: 'user-2', role: 'user', email: 'other@example.com' };

export function eventInput(overrides: Partial<CreateEventInput> = {}): CreateEventInput {
  return {
    code: 'KATA-2027',
    name: 'Kata Live',
    venue: 'Jaipur Exhibition Centre',
    category: 'concert',
    startsAt: IN_TEN_DAYS,
    ticketPrice: 1500,
    seatsAvailable: 100,
    ...overrides,
  };
}

/** Wires a service stack against a fresh in-memory database for one test. */
/** Inserts the user rows the foreign keys on bookings point at. */
function seedActor(db: Db, actor: Actor): void {
  db.prepare(
    'INSERT OR IGNORE INTO users (id, name, email, password_hash, role, created_at) VALUES (?, ?, ?, ?, ?, ?)',
  ).run(actor.id, actor.email.split('@')[0], actor.email, 'x'.repeat(60), actor.role, NOW);
}

export function buildContext(db: Db = createTestDb()) {
  const events = new SqliteEventRepository(db);
  const bookings = new SqliteBookingRepository(db);
  const users = new SqliteUserRepository(db);
  const tx = createTransactionRunner(db);
  const clock = fixedClock(NOW);
  for (const actor of [adminActor, userActor, otherUserActor]) {
    seedActor(db, actor);
  }
  return {
    db,
    events,
    bookings,
    users,
    eventService: new EventService(events, clock),
    bookingService: new BookingService(bookings, events, tx, clock),
  };
}
