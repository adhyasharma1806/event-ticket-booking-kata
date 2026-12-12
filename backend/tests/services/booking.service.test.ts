import { adminActor, buildContext, eventInput, IN_TEN_DAYS, NOW, otherUserActor, userActor } from '../helpers/fixtures';
import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from '../../src/domain/errors';

describe('BookingService', () => {
  async function seedEvent(overrides = {}) {
    const context = buildContext();
    const event = await context.eventService.createEvent(adminActor, eventInput(overrides));
    return { ...context, event };
  }

  describe('book', () => {
    it('books tickets, decrements seats and freezes the price at booking time', async () => {
      const { bookingService, events, event } = await seedEvent({ seatsAvailable: 10, ticketPrice: 1500 });

      const booking = await bookingService.book(userActor, event.id, 3);

      expect(booking.tickets).toBe(3);
      expect(booking.pricePaiseAtBooking).toBe(150000);
      expect(booking.totalPaise).toBe(450000);
      expect(booking.status).toBe('confirmed');
      expect(booking.bookedAt).toBe(NOW);
      expect((await events.findById(event.id))!.seatsAvailable).toBe(7);
    });

    it('keeps the price it charged when the event price later changes', async () => {
      const { bookingService, eventService, event } = await seedEvent({ ticketPrice: 1500 });

      const booking = await bookingService.book(userActor, event.id, 2);
      await eventService.updateEvent(adminActor, event.id, { ticketPrice: 9000 });

      expect(booking.totalPaise).toBe(300000);
    });

    it('rejects a request for more tickets than are left and leaves the seats untouched', async () => {
      const { bookingService, events, event } = await seedEvent({ seatsAvailable: 4 });

      await expect(bookingService.book(userActor, event.id, 5)).rejects.toThrow(ConflictError);
      expect((await events.findById(event.id))!.seatsAvailable).toBe(4);
    });

    it.each([0, -2, 1.5])('rejects the ticket count %p without changing seats', async (tickets) => {
      const { bookingService, events, event } = await seedEvent({ seatsAvailable: 4 });

      await expect(bookingService.book(userActor, event.id, tickets)).rejects.toThrow(ValidationError);
      expect((await events.findById(event.id))!.seatsAvailable).toBe(4);
    });

    it('refuses to book an event that has already started', async () => {
      const { bookingService, event } = await seedEvent({ startsAt: '2026-12-01T10:00:00.000Z' });

      await expect(bookingService.book(userActor, event.id, 1)).rejects.toThrow(/already started/);
    });

    it('refuses to book an event that starts exactly now', async () => {
      const { bookingService, event } = await seedEvent({ startsAt: NOW });

      await expect(bookingService.book(userActor, event.id, 1)).rejects.toThrow(ConflictError);
    });

    it('reports a missing event', async () => {
      const { bookingService } = await seedEvent();
      await expect(bookingService.book(userActor, 'nope', 1)).rejects.toThrow(NotFoundError);
    });

    it('lets the last seats go, then reports the event as sold out', async () => {
      const { bookingService, event } = await seedEvent({ seatsAvailable: 2 });

      await bookingService.book(userActor, event.id, 2);

      await expect(bookingService.book(otherUserActor, event.id, 1)).rejects.toThrow(/sold out/);
    });
  });

  describe('cancel', () => {
    it('cancels a booking and returns its seats', async () => {
      const { bookingService, events, event } = await seedEvent({ seatsAvailable: 10 });
      const booking = await bookingService.book(userActor, event.id, 3);

      const cancelled = await bookingService.cancel(userActor, booking.id);

      expect(cancelled.status).toBe('cancelled');
      expect(cancelled.cancelledAt).toBe(NOW);
      expect((await events.findById(event.id))!.seatsAvailable).toBe(10);
    });

    it('refuses a second cancellation and does not return the seats twice', async () => {
      const { bookingService, events, event } = await seedEvent({ seatsAvailable: 10 });
      const booking = await bookingService.book(userActor, event.id, 3);
      await bookingService.cancel(userActor, booking.id);

      await expect(bookingService.cancel(userActor, booking.id)).rejects.toThrow(ConflictError);
      expect((await events.findById(event.id))!.seatsAvailable).toBe(10);
    });

    it('refuses cancellation by anyone other than the booking owner', async () => {
      const { bookingService, events, event } = await seedEvent({ seatsAvailable: 10 });
      const booking = await bookingService.book(userActor, event.id, 2);

      await expect(bookingService.cancel(otherUserActor, booking.id)).rejects.toThrow(ForbiddenError);
      expect((await events.findById(event.id))!.seatsAvailable).toBe(8);
    });

    it('refuses cancellation once the event has started', async () => {
      const { bookingService, db, event } = await seedEvent({ seatsAvailable: 10 });
      const booking = await bookingService.book(userActor, event.id, 2);

      // Move the event into the past, as time would.
      db.prepare('UPDATE events SET starts_at = ? WHERE id = ?').run('2026-12-01T10:00:00.000Z', event.id);

      await expect(bookingService.cancel(userActor, booking.id)).rejects.toThrow(/already started/);
    });

    it('reports a missing booking', async () => {
      const { bookingService } = await seedEvent();
      await expect(bookingService.cancel(userActor, 'nope')).rejects.toThrow(NotFoundError);
    });
  });

  describe('listMyBookings', () => {
    it('returns only the caller\'s bookings, newest first, with their events', async () => {
      const { bookingService, event } = await seedEvent({ seatsAvailable: 10 });
      const mine = await bookingService.book(userActor, event.id, 1);
      await bookingService.book(otherUserActor, event.id, 1);

      const bookings = await bookingService.listMyBookings(userActor);

      expect(bookings).toHaveLength(1);
      expect(bookings[0]!.id).toBe(mine.id);
      expect(bookings[0]!.event.code).toBe('KATA-2027');
    });

    it('returns an empty list for a user with no bookings', async () => {
      const { bookingService } = await seedEvent();
      expect(await bookingService.listMyBookings(userActor)).toEqual([]);
    });
  });

  describe('event deletion guard', () => {
    it('cannot delete an event that has a confirmed booking', async () => {
      const { bookingService, eventService, event } = await seedEvent();
      await bookingService.book(userActor, event.id, 1);

      await expect(eventService.deleteEvent(adminActor, event.id)).rejects.toThrow(ConflictError);
    });

    it('can delete an event once its only booking is cancelled', async () => {
      const { bookingService, eventService, event } = await seedEvent();
      const booking = await bookingService.book(userActor, event.id, 1);
      await bookingService.cancel(userActor, booking.id);

      await expect(eventService.deleteEvent(adminActor, event.id)).resolves.toBeUndefined();
    });
  });
});
