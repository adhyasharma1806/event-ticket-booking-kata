/**
 * Injectable clock.
 *
 * Time is an input to almost every rule in this kata (past events, cancellation
 * windows, booking timestamps), so tests need to move it deliberately instead
 * of sleeping.
 */
export interface Clock {
  now(): Date;
}

export const systemClock: Clock = {
  now: () => new Date(),
};

/** A clock frozen at a given instant, for tests and seeding. */
export function fixedClock(isoInstant: string): Clock {
  const frozen = new Date(isoInstant);
  return { now: () => new Date(frozen.getTime()) };
}
