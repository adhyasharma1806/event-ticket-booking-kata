import type { PgPool } from '../../db/postgres';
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
    pricePaise: Number(row.price_paise),
    seatsAvailable: Number(row.seats_available),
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

export class PostgresEventRepository implements EventRepository {
  constructor(private readonly pool: PgPool) {}

  async create(event: NewEvent): Promise<Event> {
    await this.pool.query(
      `INSERT INTO events (id, code, name, venue, category, starts_at, price_paise, seats_available, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
      [
        event.id,
        event.code,
        event.name,
        event.venue,
        event.category,
        event.startsAt,
        event.pricePaise,
        event.seatsAvailable,
        event.createdAt,
        event.updatedAt,
      ],
    );
    return { ...event };
  }

  async findById(id: string): Promise<Event | null> {
    const { rows } = await this.pool.query<EventRow>('SELECT * FROM events WHERE id = $1', [id]);
    return rows[0] ? toEvent(rows[0]) : null;
  }

  async findByCode(code: string): Promise<Event | null> {
    const { rows } = await this.pool.query<EventRow>('SELECT * FROM events WHERE lower(code) = lower($1)', [code]);
    return rows[0] ? toEvent(rows[0]) : null;
  }

  async update(id: string, patch: EventPatch): Promise<Event> {
    const entries = Object.entries(patch).filter(([, value]) => value !== undefined) as [
      keyof EventPatch,
      string | number,
    ][];
    if (entries.length > 0) {
      const assignments = entries.map(([field], index) => `${PATCHABLE_COLUMNS[field]} = $${index + 1}`);
      const values = entries.map(([, value]) => value);
      await this.pool.query(`UPDATE events SET ${assignments.join(', ')} WHERE id = $${values.length + 1}`, [
        ...values,
        id,
      ]);
    }
    const updated = await this.findById(id);
    if (!updated) {
      throw new Error(`Event ${id} disappeared during update`);
    }
    return updated;
  }

  async delete(id: string): Promise<void> {
    await this.pool.query('DELETE FROM events WHERE id = $1', [id]);
  }

  async listUpcoming(nowIso: string): Promise<Event[]> {
    const { rows } = await this.pool.query<EventRow>(
      'SELECT * FROM events WHERE starts_at >= $1 ORDER BY starts_at ASC',
      [nowIso],
    );
    return rows.map(toEvent);
  }

  async listAll(): Promise<Event[]> {
    const { rows } = await this.pool.query<EventRow>('SELECT * FROM events ORDER BY starts_at ASC');
    return rows.map(toEvent);
  }

  async search(filters: EventSearchFilters, nowIso: string): Promise<Event[]> {
    const where: string[] = [];
    const values: (string | number)[] = [];

    const add = (clause: (placeholder: string) => string, value: string | number) => {
      values.push(value);
      where.push(clause(`$${values.length}`));
    };

    if (!filters.includePast) add((p) => `starts_at >= ${p}`, nowIso);
    if (filters.name) add((p) => `name ILIKE ${p}`, `%${filters.name}%`);
    if (filters.venue) add((p) => `venue ILIKE ${p}`, `%${filters.venue}%`);
    if (filters.category) add((p) => `lower(category) = lower(${p})`, filters.category);
    if (filters.from) add((p) => `starts_at >= ${p}`, filters.from);
    if (filters.to) add((p) => `starts_at <= ${p}`, filters.to);
    if (filters.minPricePaise !== undefined) add((p) => `price_paise >= ${p}`, filters.minPricePaise);
    if (filters.maxPricePaise !== undefined) add((p) => `price_paise <= ${p}`, filters.maxPricePaise);

    const sql = `SELECT * FROM events${where.length ? ` WHERE ${where.join(' AND ')}` : ''} ORDER BY starts_at ASC`;
    const { rows } = await this.pool.query<EventRow>(sql, values);
    return rows.map(toEvent);
  }

  async reserveSeats(eventId: string, tickets: number): Promise<boolean> {
    // The guard lives in the WHERE clause, so the read and the write are one
    // statement and two bookings cannot take the same seat.
    const result = await this.pool.query(
      'UPDATE events SET seats_available = seats_available - $1, updated_at = $2 WHERE id = $3 AND seats_available >= $1',
      [tickets, new Date().toISOString(), eventId],
    );
    return result.rowCount === 1;
  }

  async releaseSeats(eventId: string, tickets: number): Promise<void> {
    await this.pool.query(
      'UPDATE events SET seats_available = seats_available + $1, updated_at = $2 WHERE id = $3',
      [tickets, new Date().toISOString(), eventId],
    );
  }

  async addSeats(eventId: string, seats: number): Promise<Event> {
    await this.pool.query(
      'UPDATE events SET seats_available = seats_available + $1, updated_at = $2 WHERE id = $3',
      [seats, new Date().toISOString(), eventId],
    );
    const updated = await this.findById(eventId);
    if (!updated) {
      throw new Error(`Event ${eventId} disappeared during add-seats`);
    }
    return updated;
  }

  async countConfirmedBookings(eventId: string): Promise<number> {
    const { rows } = await this.pool.query<{ total: string }>(
      "SELECT COUNT(*)::text AS total FROM bookings WHERE event_id = $1 AND status = 'confirmed'",
      [eventId],
    );
    return Number(rows[0]?.total ?? 0);
  }
}
