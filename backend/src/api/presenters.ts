import { toRupees } from '../domain/money';
import type { BookingWithEvent, Event } from '../domain/types';

export interface EventResponse {
  id: string;
  code: string;
  name: string;
  venue: string;
  category: string;
  startsAt: string;
  ticketPrice: number;
  seatsAvailable: number;
  createdAt: string;
  updatedAt: string;
}

/** Events leave the API in rupees; paise stay inside the service and database. */
export function toEventResponse(event: Event): EventResponse {
  return {
    id: event.id,
    code: event.code,
    name: event.name,
    venue: event.venue,
    category: event.category,
    startsAt: event.startsAt,
    ticketPrice: toRupees(event.pricePaise),
    seatsAvailable: event.seatsAvailable,
    createdAt: event.createdAt,
    updatedAt: event.updatedAt,
  };
}

export interface BookingResponse {
  id: string;
  eventId: string;
  tickets: number;
  pricePerTicket: number;
  totalPrice: number;
  status: BookingWithEvent['status'];
  bookedAt: string;
  cancelledAt: string | null;
  canCancel: boolean;
  event: EventResponse;
}

/**
 * `canCancel` is computed here so the client never has to re-derive the rule
 * (confirmed, and the event has not started yet).
 */
export function toBookingResponse(booking: BookingWithEvent, now: Date): BookingResponse {
  return {
    id: booking.id,
    eventId: booking.eventId,
    tickets: booking.tickets,
    pricePerTicket: toRupees(booking.pricePaiseAtBooking),
    totalPrice: toRupees(booking.totalPaise),
    status: booking.status,
    bookedAt: booking.bookedAt,
    cancelledAt: booking.cancelledAt,
    canCancel: booking.status === 'confirmed' && new Date(booking.event.startsAt).getTime() > now.getTime(),
    event: toEventResponse(booking.event),
  };
}
