import { adminActor, buildContext, eventInput, userActor } from '../helpers/fixtures';
import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from '../../src/domain/errors';
import { NOW } from '../helpers/fixtures';

describe('EventService', () => {
  describe('createEvent', () => {
    it('creates an event with a normalised code and a UTC start time', () => {
      const { eventService } = buildContext();

      const created = eventService.createEvent(adminActor, eventInput({ code: ' kata-2027 ', startsAt: '2026-12-22T18:30:00+05:30' }));

      expect(created.code).toBe('KATA-2027');
      expect(created.startsAt).toBe('2026-12-22T13:00:00.000Z');
      expect(created.pricePaise).toBe(150000);
      expect(created.seatsAvailable).toBe(100);
      expect(created.createdAt).toBe(NOW);
    });

    it('refuses a duplicate event code, ignoring case', () => {
      const { eventService } = buildContext();
      eventService.createEvent(adminActor, eventInput({ code: 'KATA-2027' }));

      expect(() => eventService.createEvent(adminActor, eventInput({ code: 'kata-2027' }))).toThrow(ConflictError);
    });

    it('refuses a non-admin caller', () => {
      const { eventService } = buildContext();
      expect(() => eventService.createEvent(userActor, eventInput())).toThrow(ForbiddenError);
    });

    it.each([
      ['a blank name', { name: '   ' }],
      ['a blank venue', { venue: '' }],
      ['a blank category', { category: ' ' }],
      ['a negative price', { ticketPrice: -1 }],
      ['a fractional price', { ticketPrice: 10.005 }],
      ['fractional seats', { seatsAvailable: 10.5 }],
      ['negative seats', { seatsAvailable: -5 }],
      ['an unparseable start time', { startsAt: 'next tuesday' }],
      ['a malformed event code', { code: 'bad code!' }],
    ])('rejects %s', (_label, overrides) => {
      const { eventService } = buildContext();
      expect(() => eventService.createEvent(adminActor, eventInput(overrides as never))).toThrow(ValidationError);
    });
  });

  describe('updateEvent', () => {
    it('updates the fields that were sent and leaves the rest alone', () => {
      const { eventService } = buildContext();
      const created = eventService.createEvent(adminActor, eventInput());

      const updated = eventService.updateEvent(adminActor, created.id, { name: 'Kata Live Reloaded', ticketPrice: 2000 });

      expect(updated.name).toBe('Kata Live Reloaded');
      expect(updated.pricePaise).toBe(200000);
      expect(updated.venue).toBe(created.venue);
      expect(updated.code).toBe(created.code);
    });

    it('allows keeping its own code', () => {
      const { eventService } = buildContext();
      const created = eventService.createEvent(adminActor, eventInput());

      expect(() => eventService.updateEvent(adminActor, created.id, { code: 'kata-2027' })).not.toThrow();
    });

    it('refuses a code that belongs to another event', () => {
      const { eventService } = buildContext();
      eventService.createEvent(adminActor, eventInput({ code: 'FIRST-1' }));
      const second = eventService.createEvent(adminActor, eventInput({ code: 'SECOND-2' }));

      expect(() => eventService.updateEvent(adminActor, second.id, { code: 'first-1' })).toThrow(ConflictError);
    });

    it('refuses to change seats, which is what add-seats is for', () => {
      const { eventService } = buildContext();
      const created = eventService.createEvent(adminActor, eventInput());

      expect(() => eventService.updateEvent(adminActor, created.id, { seatsAvailable: 5 } as never)).toThrow(
        ValidationError,
      );
    });

    it('reports a missing event as not found', () => {
      const { eventService } = buildContext();
      expect(() => eventService.updateEvent(adminActor, 'nope', { name: 'x' })).toThrow(NotFoundError);
    });

    it('refuses a non-admin caller', () => {
      const { eventService } = buildContext();
      const created = eventService.createEvent(adminActor, eventInput());
      expect(() => eventService.updateEvent(userActor, created.id, { name: 'x' })).toThrow(ForbiddenError);
    });
  });

  describe('deleteEvent', () => {
    it('deletes an event nobody has booked', () => {
      const { eventService } = buildContext();
      const created = eventService.createEvent(adminActor, eventInput());

      eventService.deleteEvent(adminActor, created.id);

      expect(() => eventService.getEvent(created.id)).toThrow(NotFoundError);
    });

    it('reports a missing event as not found', () => {
      const { eventService } = buildContext();
      expect(() => eventService.deleteEvent(adminActor, 'nope')).toThrow(NotFoundError);
    });
  });

  describe('addSeats', () => {
    it('adds seats and returns the updated event', () => {
      const { eventService } = buildContext();
      const created = eventService.createEvent(adminActor, eventInput({ seatsAvailable: 10 }));

      expect(eventService.addSeats(adminActor, created.id, 50).seatsAvailable).toBe(60);
    });

    it.each([0, -3, 2.5])('rejects the seat count %p', (seats) => {
      const { eventService } = buildContext();
      const created = eventService.createEvent(adminActor, eventInput());
      expect(() => eventService.addSeats(adminActor, created.id, seats)).toThrow(ValidationError);
    });

    it('refuses a non-admin caller', () => {
      const { eventService } = buildContext();
      const created = eventService.createEvent(adminActor, eventInput());
      expect(() => eventService.addSeats(userActor, created.id, 5)).toThrow(ForbiddenError);
    });
  });

  describe('listing and searching', () => {
    function seedTwoEvents() {
      const context = buildContext();
      context.eventService.createEvent(
        adminActor,
        eventInput({ code: 'PAST-1', name: 'Past Gala', startsAt: '2026-12-01T10:00:00.000Z' }),
      );
      context.eventService.createEvent(
        adminActor,
        eventInput({ code: 'FUTURE-1', name: 'Future Gala', venue: 'Delhi Arena', category: 'conference' }),
      );
      return context;
    }

    it('lists only upcoming events, soonest first', () => {
      const { eventService } = seedTwoEvents();

      const events = eventService.listEvents(userActor);

      expect(events.map((event) => event.code)).toEqual(['FUTURE-1']);
    });

    it('lets an admin include past events', () => {
      const { eventService } = seedTwoEvents();

      const events = eventService.listEvents(adminActor, { includePast: true });

      expect(events.map((event) => event.code)).toEqual(['PAST-1', 'FUTURE-1']);
    });

    it('refuses includePast for a regular user', () => {
      const { eventService } = seedTwoEvents();
      expect(() => eventService.listEvents(userActor, { includePast: true })).toThrow(ForbiddenError);
    });

    it('searches by partial name, ignoring case', () => {
      const { eventService } = seedTwoEvents();
      expect(eventService.searchEvents({ name: 'future' }).map((e) => e.code)).toEqual(['FUTURE-1']);
    });

    it('searches by venue and category', () => {
      const { eventService } = seedTwoEvents();
      expect(eventService.searchEvents({ venue: 'delhi' }).map((e) => e.code)).toEqual(['FUTURE-1']);
      expect(eventService.searchEvents({ category: 'CONFERENCE' }).map((e) => e.code)).toEqual(['FUTURE-1']);
    });

    it('searches by date range', () => {
      const { eventService } = seedTwoEvents();
      const events = eventService.searchEvents({ from: '2026-12-20T00:00:00.000Z', to: '2026-12-31T00:00:00.000Z' });
      expect(events.map((e) => e.code)).toEqual(['FUTURE-1']);
    });

    it('searches by price range in rupees', () => {
      const { eventService } = seedTwoEvents();
      expect(eventService.searchEvents({ minPrice: 1000, maxPrice: 2000 }).map((e) => e.code)).toEqual(['FUTURE-1']);
      expect(eventService.searchEvents({ minPrice: 2000 })).toEqual([]);
    });

    it('combines filters', () => {
      const { eventService } = seedTwoEvents();
      expect(eventService.searchEvents({ name: 'gala', venue: 'delhi', category: 'conference' })).toHaveLength(1);
      expect(eventService.searchEvents({ name: 'gala', category: 'concert' })).toEqual([]);
    });

    it('rejects a reversed date range and a reversed price range', () => {
      const { eventService } = seedTwoEvents();
      expect(() =>
        eventService.searchEvents({ from: '2027-01-01T00:00:00.000Z', to: '2026-01-01T00:00:00.000Z' }),
      ).toThrow(ValidationError);
      expect(() => eventService.searchEvents({ minPrice: 500, maxPrice: 100 })).toThrow(ValidationError);
    });

    it('returns a single event by id and reports a missing one', () => {
      const { eventService } = seedTwoEvents();
      const all = eventService.listEvents(userActor);
      expect(eventService.getEvent(all[0]!.id).code).toBe('FUTURE-1');
      expect(() => eventService.getEvent('missing')).toThrow(NotFoundError);
    });
  });
});
