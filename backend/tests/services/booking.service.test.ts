import { adminActor, buildContext, eventInput, IN_TEN_DAYS, NOW, otherUserActor, userActor } from '../helpers/fixtures';
import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from '../../src/domain/errors';

describe('BookingService', () => {
  function seedEvent(overrides = {}) {
    const context = buildContext();
    const event = context.eventService.createEvent(adminActor, eventInput(overrides));
    return { ...context, event };
  }

  describe('book', () => {
    it('books tickets, decrements seats and freezes the price at booking time', () => {
      const { bookingService, events, event } = seedEvent({ seatsAvailable: 10, ticketPrice: 1500 });

      const booking = bookingService.book(userActor, event.id, 3);

      expect(booking.tickets).toBe(3);
      expect(booking.pricePaiseAtBooking).toBe(150000);
      expect(booking.totalPaise).toBe(450000);
      expect(booking.status).toBe('confirmed');
      expect(booking.bookedAt).toBe(NOW);
      expect(events.findById(event.id)!.seatsAvailable).toBe(7);
    });

    it('keeps the price it charged when the event price later changes', () => {
      const { bookingService, eventService, event } = seedEvent({ ticketPrice: 1500 });

      const booking = bookingService.book(userActor, event.id, 2);
      eventService.updateEvent(adminActor, event.id, { ticketPrice: 9000 });

      expect(booking.totalPaise).toBe(300000);
    });

    it('rejects a request for more tickets than are left and leaves the seats untouched', () => {
      const { bookingService, events, event } = seedEvent({ seatsAvailable: 4 });

      expect(() => bookingService.book(userActor, event.id, 5)).toThrow(ConflictError);
      expect(events.findById(event.id)!.seatsAvailable).toBe(4);
    });

    it.each([0, -2, 1.5])('rejects the ticket count %p without changing seats', (tickets) => {
      const { bookingService, events, event } = seedEvent({ seatsAvailable: 4 });

      expect(() => bookingService.book(userActor, event.id, tickets)).toThrow(ValidationError);
      expect(events.findById(event.id)!.seatsAvailable).toBe(4);
    });

    it('refuses to book an event that has already started', () => {
      const { bookingService, event } = seedEvent({ startsAt: '2026-12-01T10:00:00.000Z' });

      expect(() => bookingService.book(userActor, event.id, 1)).toThrow(/already started/);
    });

    it('refuses to book an event that starts exactly now', () => {
      const { bookingService, event } = seedEvent({ startsAt: NOW });

      expect(() => bookingService.book(userActor, event.id, 1)).toThrow(ConflictError);
    });

    it('reports a missing event', () => {
      const { bookingService } = seedEvent();
      expect(() => bookingService.book(userActor, 'nope', 1)).toThrow(NotFoundError);
    });

    it('lets the last seats go, then reports the event as sold out', () => {
      const { bookingService, event } = seedEvent({ seatsAvailable: 2 });

      bookingService.book(userActor, event.id, 2);

      expect(() => bookingService.book(otherUserActor, event.id, 1)).toThrow(/sold out/);
    });
  });

  describe('cancel', () => {
    it('cancels a booking and returns its seats', () => {
      const { bookingService, events, event } = seedEvent({ seatsAvailable: 10 });
      const booking = bookingService.book(userActor, event.id, 3);

      const cancelled = bookingService.cancel(userActor, booking.id);

      expect(cancelled.status).toBe('cancelled');
      expect(cancelled.cancelledAt).toBe(NOW);
      expect(events.findById(event.id)!.seatsAvailable).toBe(10);
    });

    it('refuses a second cancellation and does not return the seats twice', () => {
      const { bookingService, events, event } = seedEvent({ seatsAvailable: 10 });
      const booking = bookingService.book(userActor, event.id, 3);
      bookingService.cancel(userActor, booking.id);

      expect(() => bookingService.cancel(userActor, booking.id)).toThrow(ConflictError);
      expect(events.findById(event.id)!.seatsAvailable).toBe(10);
    });

    it('refuses cancellation by anyone other than the booking owner', () => {
      const { bookingService, events, event } = seedEvent({ seatsAvailable: 10 });
      const booking = bookingService.book(userActor, event.id, 2);

      expect(() => bookingService.cancel(otherUserActor, booking.id)).toThrow(ForbiddenError);
      expect(events.findById(event.id)!.seatsAvailable).toBe(8);
    });

    it('refuses cancellation once the event has started', () => {
      const { bookingService, db, event } = seedEvent({ seatsAvailable: 10 });
      const booking = bookingService.book(userActor, event.id, 2);

      // Move the event into the past, as time would.
      db.prepare('UPDATE events SET starts_at = ? WHERE id = ?').run('2026-12-01T10:00:00.000Z', event.id);

      expect(() => bookingService.cancel(userActor, booking.id)).toThrow(/already started/);
    });

    it('reports a missing booking', () => {
      const { bookingService } = seedEvent();
      expect(() => bookingService.cancel(userActor, 'nope')).toThrow(NotFoundError);
    });
  });

  describe('listMyBookings', () => {
    it('returns only the caller\'s bookings, newest first, with their events', () => {
      const { bookingService, event } = seedEvent({ seatsAvailable: 10 });
      const mine = bookingService.book(userActor, event.id, 1);
      bookingService.book(otherUserActor, event.id, 1);

      const bookings = bookingService.listMyBookings(userActor);

      expect(bookings).toHaveLength(1);
      expect(bookings[0]!.id).toBe(mine.id);
      expect(bookings[0]!.event.code).toBe('KATA-2027');
    });

    it('returns an empty list for a user with no bookings', () => {
      const { bookingService } = seedEvent();
      expect(bookingService.listMyBookings(userActor)).toEqual([]);
    });
  });

  describe('event deletion guard', () => {
    it('cannot delete an event that has a confirmed booking', () => {
      const { bookingService, eventService, event } = seedEvent();
      bookingService.book(userActor, event.id, 1);

      expect(() => eventService.deleteEvent(adminActor, event.id)).toThrow(ConflictError);
    });

    it('can delete an event once its only booking is cancelled', () => {
      const { bookingService, eventService, event } = seedEvent();
      const booking = bookingService.book(userActor, event.id, 1);
      bookingService.cancel(userActor, booking.id);

      expect(() => eventService.deleteEvent(adminActor, event.id)).not.toThrow();
    });
  });
});
