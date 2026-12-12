import type { Db } from '../../db/connection';
import type { Booking, BookingWithEvent, Event } from '../../domain/types';
import type { BookingRepository, NewBooking } from '../interfaces';

interface BookingRow {
  id: string;
  user_id: string;
  event_id: string;
  tickets: number;
  price_paise_at_booking: number;
  total_paise: number;
  status: Booking['status'];
  booked_at: string;
  cancelled_at: string | null;
}

function toBooking(row: BookingRow): Booking {
  return {
    id: row.id,
    userId: row.user_id,
    eventId: row.event_id,
    tickets: row.tickets,
    pricePaiseAtBooking: row.price_paise_at_booking,
    totalPaise: row.total_paise,
    status: row.status,
    bookedAt: row.booked_at,
    cancelledAt: row.cancelled_at,
  };
}

/** Row shape of the join used by the "my bookings" view. */
interface BookingWithEventRow extends BookingRow {
  e_id: string;
  e_code: string;
  e_name: string;
  e_venue: string;
  e_category: string;
  e_starts_at: string;
  e_price_paise: number;
  e_seats_available: number;
  e_created_at: string;
  e_updated_at: string;
}

function toEventFromJoin(row: BookingWithEventRow): Event {
  return {
    id: row.e_id,
    code: row.e_code,
    name: row.e_name,
    venue: row.e_venue,
    category: row.e_category,
    startsAt: row.e_starts_at,
    pricePaise: row.e_price_paise,
    seatsAvailable: row.e_seats_available,
    createdAt: row.e_created_at,
    updatedAt: row.e_updated_at,
  };
}

const EVENT_JOIN_COLUMNS = `
  e.id AS e_id, e.code AS e_code, e.name AS e_name, e.venue AS e_venue,
  e.category AS e_category, e.starts_at AS e_starts_at, e.price_paise AS e_price_paise,
  e.seats_available AS e_seats_available, e.created_at AS e_created_at, e.updated_at AS e_updated_at
`;

export class SqliteBookingRepository implements BookingRepository {
  constructor(private readonly db: Db) {}

  async create(booking: NewBooking): Promise<Booking> {
    this.db
      .prepare(
        `INSERT INTO bookings (id, user_id, event_id, tickets, price_paise_at_booking, total_paise, status, booked_at, cancelled_at)
         VALUES (@id, @userId, @eventId, @tickets, @pricePaiseAtBooking, @totalPaise, @status, @bookedAt, NULL)`,
      )
      .run(booking);
    return { ...booking, cancelledAt: null };
  }

  async findById(id: string): Promise<Booking | null> {
    const row = this.db.prepare('SELECT * FROM bookings WHERE id = ?').get(id) as BookingRow | undefined;
    return row ? toBooking(row) : null;
  }

  async listByUser(userId: string): Promise<BookingWithEvent[]> {
    const rows = this.db
      .prepare(
        `SELECT b.*, ${EVENT_JOIN_COLUMNS}
         FROM bookings b JOIN events e ON e.id = b.event_id
         WHERE b.user_id = ?
         ORDER BY b.booked_at DESC`,
      )
      .all(userId) as BookingWithEventRow[];
    return rows.map((row) => ({ ...toBooking(row), event: toEventFromJoin(row) }));
  }

  async markCancelled(id: string, cancelledAt: string): Promise<boolean> {
    // Only a confirmed booking can be cancelled, so a second cancel is a no-op
    // at the storage level as well as in the service.
    const result = this.db
      .prepare("UPDATE bookings SET status = 'cancelled', cancelled_at = ? WHERE id = ? AND status = 'confirmed'")
      .run(cancelledAt, id);
    return result.changes === 1;
  }
}
