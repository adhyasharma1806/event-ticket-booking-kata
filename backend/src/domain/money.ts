/**
 * Money helpers.
 *
 * Ticket prices are stored as integer paise so that a booking total is exact.
 * Multiplying a float rupee price by a ticket count drifts (19.99 * 3 becomes
 * 59.970000000000006), which is unacceptable for anything a user is charged.
 */

/** Rupees (as sent over the API) to integer paise. */
export function toPaise(rupees: number): number {
  return Math.round(rupees * 100);
}

/** Integer paise back to rupees for API responses. */
export function toRupees(paise: number): number {
  return Math.round(paise) / 100;
}

/** Total charged for a booking, captured at the price in force when it was made. */
export function bookingTotalPaise(pricePaise: number, tickets: number): number {
  return pricePaise * tickets;
}

/** Booking total in rupees, rounded once at the end. */
export function bookingTotalRupees(pricePaise: number, tickets: number): number {
  return toRupees(bookingTotalPaise(pricePaise, tickets));
}
