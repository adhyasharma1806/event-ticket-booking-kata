import { randomUUID } from 'node:crypto';
import type { TransactionRunner } from '../db/connection';
import type { Clock } from '../domain/clock';
import { ConflictError, ForbiddenError, NotFoundError } from '../domain/errors';
import { bookingTotalPaise } from '../domain/money';
import { assertValidTicketCount } from '../domain/ticket-count';
import type { Actor, Booking, BookingWithEvent, Event } from '../domain/types';
import type { BookingRepository, EventRepository } from '../repositories/interfaces';

/**
 * Everything about taking, listing and cancelling bookings.
 *
 * Seat movement happens inside a transaction: the seats are taken first with a
 * conditional UPDATE, and only then is the booking row written. If the booking
 * insert fails the transaction rolls the seats back.
 */
export class BookingService {
  constructor(
    private readonly bookings: BookingRepository,
    private readonly events: EventRepository,
    private readonly transaction: TransactionRunner,
    private readonly clock: Clock,
  ) {}

  async book(actor: Actor, eventId: string, tickets: number): Promise<BookingWithEvent> {
    const event = await this.requireEvent(eventId);

    this.assertEventHasNotStarted(event);
    assertValidTicketCount(tickets, event.seatsAvailable);

    const now = this.clock.now().toISOString();
    const booking = await this.transaction.run<Booking>(async () => {
      const seatsTaken = await this.events.reserveSeats(eventId, tickets);
      if (!seatsTaken) {
        // Another request took the last seats between the check and the update.
        throw new ConflictError(
          'NOT_ENOUGH_SEATS',
          'Those seats were just taken. Please choose a smaller number of tickets.',
        );
      }
      return await this.bookings.create({
        id: randomUUID(),
        userId: actor.id,
        eventId,
        tickets,
        pricePaiseAtBooking: event.pricePaise,
        totalPaise: bookingTotalPaise(event.pricePaise, tickets),
        status: 'confirmed',
        bookedAt: now,
      });
    });

    return { ...booking, event: await this.requireEvent(eventId) };
  }

  async cancel(actor: Actor, bookingId: string): Promise<BookingWithEvent> {
    const booking = await this.bookings.findById(bookingId);
    if (!booking) {
      throw new NotFoundError('Booking not found.');
    }
    if (booking.userId !== actor.id) {
      throw new ForbiddenError('Only the person who made a booking can cancel it.');
    }

    const event = await this.requireEvent(booking.eventId);
    if (booking.status === 'cancelled') {
      throw new ConflictError('BOOKING_ALREADY_CANCELLED', 'This booking has already been cancelled.');
    }
    this.assertEventHasNotStarted(
      event,
      'This event has already started, so the booking can no longer be cancelled.',
    );

    const now = this.clock.now().toISOString();
    await this.transaction.run(async () => {
      const cancelled = await this.bookings.markCancelled(bookingId, now);
      if (!cancelled) {
        throw new ConflictError('BOOKING_ALREADY_CANCELLED', 'This booking has already been cancelled.');
      }
      await this.events.releaseSeats(booking.eventId, booking.tickets);
    });

    const updated = await this.bookings.findById(bookingId);
    return { ...(updated as Booking), event: await this.requireEvent(booking.eventId) };
  }

  async listMyBookings(actor: Actor): Promise<BookingWithEvent[]> {
    return await this.bookings.listByUser(actor.id);
  }

  private async requireEvent(eventId: string): Promise<Event> {
    const event = await this.events.findById(eventId);
    if (!event) {
      throw new NotFoundError('Event not found.');
    }
    return event;
  }

  private assertEventHasNotStarted(event: Event, message = 'This event has already started, so tickets can no longer be booked.'): void {
    if (new Date(event.startsAt).getTime() <= this.clock.now().getTime()) {
      throw new ConflictError('EVENT_ALREADY_STARTED', message, { startsAt: event.startsAt });
    }
  }
}
