import type { Db } from '../../db/connection';
import type { Event, EventSearchFilters } from '../../domain/types';
import type { EventPatch, EventRepository, NewEvent } from '../interfaces';

interface EventRow {
  id: string;
  code: string;
  name: string;
  venue: string;
  category: string;
  starts_at: string;
  price_paise: number;
  seats_available: number;
  created_at: string;
  updated_at: string;
}

function toEvent(row: EventRow): Event {
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    venue: row.venue,
    category: row.category,
    startsAt: row.starts_at,
    pricePaise: row.price_paise,
    seatsAvailable: row.seats_available,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/** Column name for each patchable field, so updates stay parameterised. */
const PATCHABLE_COLUMNS: Record<keyof EventPatch, string> = {
  code: 'code',
  name: 'name',
  venue: 'venue',
  category: 'category',
  startsAt: 'starts_at',
  pricePaise: 'price_paise',
  seatsAvailable: 'seats_available',
  updatedAt: 'updated_at',
};

export class SqliteEventRepository implements EventRepository {
  constructor(private readonly db: Db) {}

  create(event: NewEvent): Event {
    this.db
      .prepare(
        `INSERT INTO events (id, code, name, venue, category, starts_at, price_paise, seats_available, created_at, updated_at)
         VALUES (@id, @code, @name, @venue, @category, @startsAt, @pricePaise, @seatsAvailable, @createdAt, @updatedAt)`,
      )
      .run(event);
    return { ...event };
  }

  findById(id: string): Event | null {
    const row = this.db.prepare('SELECT * FROM events WHERE id = ?').get(id) as EventRow | undefined;
    return row ? toEvent(row) : null;
  }

  findByCode(code: string): Event | null {
    const row = this.db
      .prepare('SELECT * FROM events WHERE code = ? COLLATE NOCASE')
      .get(code) as EventRow | undefined;
    return row ? toEvent(row) : null;
  }

  update(id: string, patch: EventPatch): Event {
    const entries = Object.entries(patch).filter(([, value]) => value !== undefined) as [
      keyof EventPatch,
      string | number,
    ][];
    if (entries.length > 0) {
      const assignments = entries.map(([field]) => `${PATCHABLE_COLUMNS[field]} = @${field}`);
      const params = Object.fromEntries(entries) as Record<string, string | number>;
      this.db
        .prepare(`UPDATE events SET ${assignments.join(', ')} WHERE id = @id`)
        .run({ ...params, id });
    }
    const updated = this.findById(id);
    if (!updated) {
      throw new Error(`Event ${id} disappeared during update`);
    }
    return updated;
  }

  delete(id: string): void {
    this.db.prepare('DELETE FROM events WHERE id = ?').run(id);
  }

  listUpcoming(nowIso: string): Event[] {
    const rows = this.db
      .prepare('SELECT * FROM events WHERE starts_at >= ? ORDER BY starts_at ASC')
      .all(nowIso) as EventRow[];
    return rows.map(toEvent);
  }

  listAll(): Event[] {
    const rows = this.db.prepare('SELECT * FROM events ORDER BY starts_at ASC').all() as EventRow[];
    return rows.map(toEvent);
  }

  search(filters: EventSearchFilters, nowIso: string): Event[] {
    const where: string[] = [];
    const params: Record<string, string | number> = {};

    if (!filters.includePast) {
      where.push('starts_at >= @nowIso');
      params.nowIso = nowIso;
    }
    if (filters.name) {
      where.push('name LIKE @name COLLATE NOCASE');
      params.name = `%${filters.name}%`;
    }
    if (filters.venue) {
      where.push('venue LIKE @venue COLLATE NOCASE');
      params.venue = `%${filters.venue}%`;
    }
    if (filters.category) {
      where.push('category = @category COLLATE NOCASE');
      params.category = filters.category;
    }
    if (filters.from) {
      where.push('starts_at >= @from');
      params.from = filters.from;
    }
    if (filters.to) {
      where.push('starts_at <= @to');
      params.to = filters.to;
    }
    if (filters.minPricePaise !== undefined) {
      where.push('price_paise >= @minPricePaise');
      params.minPricePaise = filters.minPricePaise;
    }
    if (filters.maxPricePaise !== undefined) {
      where.push('price_paise <= @maxPricePaise');
      params.maxPricePaise = filters.maxPricePaise;
    }

    const sql = `SELECT * FROM events${where.length ? ` WHERE ${where.join(' AND ')}` : ''} ORDER BY starts_at ASC`;
    const rows = this.db.prepare(sql).all(params) as EventRow[];
    return rows.map(toEvent);
  }

  reserveSeats(eventId: string, tickets: number): boolean {
    // The guard lives in the WHERE clause so the read and the write are one
    // statement: two concurrent bookings cannot both see the same free seat.
    const result = this.db
      .prepare(
        'UPDATE events SET seats_available = seats_available - ?, updated_at = ? WHERE id = ? AND seats_available >= ?',
      )
      .run(tickets, new Date().toISOString(), eventId, tickets);
    return result.changes === 1;
  }

  releaseSeats(eventId: string, tickets: number): void {
    this.db
      .prepare('UPDATE events SET seats_available = seats_available + ?, updated_at = ? WHERE id = ?')
      .run(tickets, new Date().toISOString(), eventId);
  }

  addSeats(eventId: string, seats: number): Event {
    this.db
      .prepare('UPDATE events SET seats_available = seats_available + ?, updated_at = ? WHERE id = ?')
      .run(seats, new Date().toISOString(), eventId);
    const updated = this.findById(eventId);
    if (!updated) {
      throw new Error(`Event ${eventId} disappeared during add-seats`);
    }
    return updated;
  }

  countConfirmedBookings(eventId: string): number {
    const row = this.db
      .prepare("SELECT COUNT(*) AS total FROM bookings WHERE event_id = ? AND status = 'confirmed'")
      .get(eventId) as { total: number };
    return row.total;
  }
}
