import { assertValidTicketCount } from '../../src/domain/ticket-count';
import { ValidationError, ConflictError } from '../../src/domain/errors';

/**
 * Ticket counts are the most error prone input in the kata, so the rule is
 * extracted from the service and tested on its own.
 */
describe('ticket count rules', () => {
  it('accepts a whole number of at least one that fits the seats left', () => {
    expect(() => assertValidTicketCount(2, 10)).not.toThrow();
    expect(() => assertValidTicketCount(10, 10)).not.toThrow();
  });

  it.each([0, -1, -5])('rejects the non-positive count %p', (tickets) => {
    expect(() => assertValidTicketCount(tickets, 10)).toThrow(ValidationError);
  });

  it.each([1.5, 2.0001, NaN, Infinity])('rejects the fractional or non-finite count %p', (tickets) => {
    expect(() => assertValidTicketCount(tickets, 10)).toThrow(ValidationError);
  });

  it('rejects a count larger than the seats available with a conflict', () => {
    expect(() => assertValidTicketCount(11, 10)).toThrow(ConflictError);
  });

  it('explains which numbers were involved when the request is too large', () => {
    expect(() => assertValidTicketCount(11, 10)).toThrow(/Only 10 seat/);
  });

  it('rejects any count once the event is sold out', () => {
    expect(() => assertValidTicketCount(1, 0)).toThrow(ConflictError);
  });
});
