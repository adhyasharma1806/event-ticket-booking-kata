import type {
  Booking,
  BookingWithEvent,
  Event,
  EventSearchFilters,
  User,
} from '../domain/types';

/**
 * Repository contracts.
 *
 * The services depend on these interfaces rather than on SQLite, which keeps the
 * business rules testable and lets the storage engine change without touching
 * them (dependency inversion).
 */

export interface NewUser {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  role: User['role'];
  createdAt: string;
}

export interface UserRepository {
  create(user: NewUser): Promise<User>;
  findById(id: string): Promise<User | null>;
  findByEmail(email: string): Promise<User | null>;
}

export interface NewEvent {
  id: string;
  code: string;
  name: string;
  venue: string;
  category: string;
  startsAt: string;
  pricePaise: number;
  seatsAvailable: number;
  createdAt: string;
  updatedAt: string;
}

export type EventPatch = Partial<Omit<NewEvent, 'id' | 'createdAt'>>;

export interface EventRepository {
  create(event: NewEvent): Promise<Event>;
  findById(id: string): Promise<Event | null>;
  findByCode(code: string): Promise<Event | null>;
  update(id: string, patch: EventPatch): Promise<Event>;
  delete(id: string): Promise<void>;
  /** Upcoming events (start time at or after `nowIso`), soonest first. */
  listUpcoming(nowIso: string): Promise<Event[]>;
  /** All events, past included, soonest first. */
  listAll(): Promise<Event[]>;
  search(filters: EventSearchFilters, nowIso: string): Promise<Event[]>;
  /**
   * Atomically takes seats off an event. Returns false when there were not
   * enough seats left, which is the only safe way to avoid overselling.
   */
  reserveSeats(eventId: string, tickets: number): Promise<boolean>;
  /** Gives seats back, e.g. when a booking is cancelled. */
  releaseSeats(eventId: string, tickets: number): Promise<void>;
  addSeats(eventId: string, seats: number): Promise<Event>;
  countConfirmedBookings(eventId: string): Promise<number>;
}

export interface NewBooking {
  id: string;
  userId: string;
  eventId: string;
  tickets: number;
  pricePaiseAtBooking: number;
  totalPaise: number;
  status: Booking['status'];
  bookedAt: string;
}

export interface BookingRepository {
  create(booking: NewBooking): Promise<Booking>;
  findById(id: string): Promise<Booking | null>;
  /** The caller's bookings, newest first, each with its event attached. */
  listByUser(userId: string): Promise<BookingWithEvent[]>;
  /**
   * Flips a confirmed booking to cancelled. Returns false when the booking was
   * not confirmed (already cancelled), so the caller can detect a double cancel.
   */
  markCancelled(id: string, cancelledAt: string): Promise<boolean>;
}
