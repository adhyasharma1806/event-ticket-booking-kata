export type Role = 'user' | 'admin';

export type BookingStatus = 'confirmed' | 'cancelled';

/** The authenticated caller, derived from the bearer token. */
export interface Actor {
  id: string;
  role: Role;
  email: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  role: Role;
  createdAt: string;
}

/** A user without the credential material, safe to return over the API. */
export type PublicUser = Omit<User, 'passwordHash'>;

export interface Event {
  id: string;
  code: string;
  name: string;
  venue: string;
  category: string;
  /** ISO 8601 timestamp in UTC. */
  startsAt: string;
  /** Ticket price in paise (integer minor units). */
  pricePaise: number;
  seatsAvailable: number;
  createdAt: string;
  updatedAt: string;
}

export interface Booking {
  id: string;
  userId: string;
  eventId: string;
  tickets: number;
  /** Price per ticket in force when the booking was made, in paise. */
  pricePaiseAtBooking: number;
  /** tickets x pricePaiseAtBooking, frozen at booking time, in paise. */
  totalPaise: number;
  status: BookingStatus;
  bookedAt: string;
  cancelledAt: string | null;
}

/** A booking joined with the event it belongs to, as the "my bookings" view needs. */
export interface BookingWithEvent extends Booking {
  event: Event;
}

export interface EventSearchFilters {
  name?: string;
  venue?: string;
  category?: string;
  /** Inclusive lower bound on the event start time (ISO 8601). */
  from?: string;
  /** Inclusive upper bound on the event start time (ISO 8601). */
  to?: string;
  minPricePaise?: number;
  maxPricePaise?: number;
  /** When true, events that have already started are included. */
  includePast?: boolean;
}
