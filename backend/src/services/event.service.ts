import { randomUUID } from 'node:crypto';
import type { Clock } from '../domain/clock';
import { normalizeEventCode, validateEventCode } from '../domain/event-code';
import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from '../domain/errors';
import { toPaise } from '../domain/money';
import type { Actor, Event, EventSearchFilters } from '../domain/types';
import type { EventRepository } from '../repositories/interfaces';

export interface CreateEventInput {
  code: string;
  name: string;
  venue: string;
  category: string;
  /** ISO 8601 start time; any offset is accepted and stored as UTC. */
  startsAt: string;
  /** Ticket price in rupees. */
  ticketPrice: number;
  seatsAvailable: number;
}

export interface UpdateEventInput {
  code?: string;
  name?: string;
  venue?: string;
  category?: string;
  startsAt?: string;
  ticketPrice?: number;
  /** Rejected on purpose: seats move through addSeats so the audit is explicit. */
  seatsAvailable?: number;
}

export interface SearchEventsQuery {
  name?: string;
  venue?: string;
  category?: string;
  from?: string;
  to?: string;
  minPrice?: number;
  maxPrice?: number;
  includePast?: boolean;
}

/** Small guards shared by create and update, so both report the same errors. */
function assertNonEmptyText(value: string | undefined, field: string): string {
  const trimmed = typeof value === 'string' ? value.trim() : '';
  if (trimmed.length === 0) {
    throw new ValidationError(`${field} is required.`);
  }
  return trimmed;
}

function toPricePaise(rupees: number): number {
  if (typeof rupees !== 'number' || !Number.isFinite(rupees) || rupees < 0) {
    throw new ValidationError('Ticket price must be a number of zero or more.', { ticketPrice: rupees });
  }
  const paise = toPaise(rupees);
  if (Math.abs(paise - rupees * 100) > 1e-6) {
    throw new ValidationError('Ticket price can have at most two decimal places.', { ticketPrice: rupees });
  }
  return paise;
}

function toSeatCount(seats: number): number {
  if (typeof seats !== 'number' || !Number.isInteger(seats) || seats < 0) {
    throw new ValidationError('Seats must be a whole number of zero or more.', { seats });
  }
  return seats;
}

function toUtcInstant(value: string): string {
  const parsed = new Date(value);
  if (typeof value !== 'string' || Number.isNaN(parsed.getTime())) {
    throw new ValidationError('Date and time must be a valid ISO 8601 timestamp.', { startsAt: value });
  }
  return parsed.toISOString();
}

export class EventService {
  constructor(
    private readonly events: EventRepository,
    private readonly clock: Clock,
  ) {}

  async createEvent(actor: Actor, input: CreateEventInput): Promise<Event> {
    this.assertAdmin(actor);

    validateEventCode(input.code);
    const code = normalizeEventCode(input.code);
    await this.assertCodeIsFree(code);

    const now = this.clock.now().toISOString();
    return await this.events.create({
      id: randomUUID(),
      code,
      name: assertNonEmptyText(input.name, 'Event name'),
      venue: assertNonEmptyText(input.venue, 'Venue'),
      category: assertNonEmptyText(input.category, 'Category').toLowerCase(),
      startsAt: toUtcInstant(input.startsAt),
      pricePaise: toPricePaise(input.ticketPrice),
      seatsAvailable: toSeatCount(input.seatsAvailable),
      createdAt: now,
      updatedAt: now,
    });
  }

  async updateEvent(actor: Actor, eventId: string, input: UpdateEventInput): Promise<Event> {
    this.assertAdmin(actor);
    const existing = await this.getEvent(eventId);

    if (input.seatsAvailable !== undefined) {
      throw new ValidationError(
        'Seats cannot be changed here. Use POST /api/events/:id/add-seats to add seats.',
      );
    }

    const patch: Parameters<EventRepository['update']>[1] = { updatedAt: this.clock.now().toISOString() };

    if (input.code !== undefined) {
      validateEventCode(input.code);
      const code = normalizeEventCode(input.code);
      if (code !== existing.code) {
        await this.assertCodeIsFree(code);
        patch.code = code;
      }
    }
    if (input.name !== undefined) patch.name = assertNonEmptyText(input.name, 'Event name');
    if (input.venue !== undefined) patch.venue = assertNonEmptyText(input.venue, 'Venue');
    if (input.category !== undefined) patch.category = assertNonEmptyText(input.category, 'Category').toLowerCase();
    if (input.startsAt !== undefined) patch.startsAt = toUtcInstant(input.startsAt);
    if (input.ticketPrice !== undefined) patch.pricePaise = toPricePaise(input.ticketPrice);

    return await this.events.update(eventId, patch);
  }

  async deleteEvent(actor: Actor, eventId: string): Promise<void> {
    this.assertAdmin(actor);
    await this.getEvent(eventId);

    const confirmed = await this.events.countConfirmedBookings(eventId);
    if (confirmed > 0) {
      throw new ConflictError(
        'EVENT_HAS_BOOKINGS',
        `This event has ${confirmed} confirmed booking(s), so it cannot be deleted. Cancel the bookings first.`,
        { confirmedBookings: confirmed },
      );
    }
    await this.events.delete(eventId);
  }

  async getEvent(eventId: string): Promise<Event> {
    const event = await this.events.findById(eventId);
    if (!event) {
      throw new NotFoundError('Event not found.');
    }
    return event;
  }

  /** Upcoming events for everyone; admins may ask for the past as well. */
  async listEvents(actor: Actor, options: { includePast?: boolean } = {}): Promise<Event[]> {
    if (options.includePast) {
      this.assertAdmin(actor);
      return await this.events.listAll();
    }
    return await this.events.listUpcoming(this.clock.now().toISOString());
  }

  async searchEvents(query: SearchEventsQuery, actor?: Actor): Promise<Event[]> {
    if (query.includePast && actor && actor.role !== 'admin') {
      throw new ForbiddenError('Only an admin can include past events in a search.');
    }

    const filters: EventSearchFilters = {
      includePast: Boolean(query.includePast),
    };
    if (query.name?.trim()) filters.name = query.name.trim();
    if (query.venue?.trim()) filters.venue = query.venue.trim();
    if (query.category?.trim()) filters.category = query.category.trim();

    if (query.from) filters.from = toUtcInstant(query.from);
    if (query.to) filters.to = toUtcInstant(query.to);
    if (filters.from && filters.to && filters.from > filters.to) {
      throw new ValidationError('The start of the date range must be before its end.');
    }

    if (query.minPrice !== undefined) filters.minPricePaise = toPricePaise(query.minPrice);
    if (query.maxPrice !== undefined) filters.maxPricePaise = toPricePaise(query.maxPrice);
    if (
      filters.minPricePaise !== undefined &&
      filters.maxPricePaise !== undefined &&
      filters.minPricePaise > filters.maxPricePaise
    ) {
      throw new ValidationError('The minimum price must be less than or equal to the maximum price.');
    }

    return await this.events.search(filters, this.clock.now().toISOString());
  }

  async addSeats(actor: Actor, eventId: string, seats: number): Promise<Event> {
    this.assertAdmin(actor);
    await this.getEvent(eventId);
    if (typeof seats !== 'number' || !Number.isInteger(seats) || seats < 1) {
      throw new ValidationError('Seats to add must be a whole number of at least 1.', { seats });
    }
    return await this.events.addSeats(eventId, seats);
  }

  private async assertCodeIsFree(code: string): Promise<void> {
    if (await this.events.findByCode(code)) {
      throw new ConflictError('EVENT_CODE_TAKEN', `Event code ${code} is already in use.`, { code });
    }
  }

  private assertAdmin(actor: Actor): void {
    if (actor.role !== 'admin') {
      throw new ForbiddenError('Only an admin can manage events.');
    }
  }
}
