import { toPaise, toRupees, bookingTotalPaise, bookingTotalRupees } from '../../src/domain/money';

/**
 * Money is stored in paise (integer minor units) so that ticket totals never
 * pick up floating point drift. These tests pin the conversion boundaries.
 */
describe('money helpers', () => {
  it('converts whole rupee amounts to paise', () => {
    expect(toPaise(250)).toBe(25000);
  });

  it('rounds sub-paise floating point noise instead of truncating it', () => {
    expect(toPaise(19.99)).toBe(1999);
    expect(toPaise(0.1 + 0.2)).toBe(30);
  });

  it('converts paise back to rupees for API responses', () => {
    expect(toRupees(1999)).toBe(19.99);
  });

  it('multiplies the price captured at booking time by the ticket count', () => {
    expect(bookingTotalPaise(150000, 3)).toBe(450000);
    expect(bookingTotalRupees(150000, 3)).toBe(4500);
  });

  it('keeps fractional rupee totals exact for awkward prices', () => {
    // 19.99 * 3 is 59.97, which a naive float multiply renders as 59.970000000000006
    expect(bookingTotalRupees(1999, 3)).toBe(59.97);
  });
});
