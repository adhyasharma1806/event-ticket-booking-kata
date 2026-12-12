import { ConflictError, ValidationError } from './errors';

/**
 * Enforces the ticket count rule from the specification: a whole number of at
 * least one that never exceeds the seats available.
 *
 * Kept separate from the booking service because both the read path and the
 * write path need it, and because the error messages are user facing.
 */
export function assertValidTicketCount(tickets: number, seatsAvailable: number): void {
  if (typeof tickets !== 'number' || !Number.isFinite(tickets) || !Number.isInteger(tickets)) {
    throw new ValidationError('Tickets must be a whole number.', { tickets });
  }
  if (tickets < 1) {
    throw new ValidationError('Tickets must be at least 1.', { tickets });
  }
  if (tickets > seatsAvailable) {
    throw new ConflictError(
      'NOT_ENOUGH_SEATS',
      seatsAvailable === 0
        ? 'This event is sold out, so no tickets can be booked.'
        : `Only ${seatsAvailable} seat(s) are available for this event.`,
      { requested: tickets, seatsAvailable },
    );
  }
}
