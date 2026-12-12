import { demoStartAt } from '../../src/seed/demo';

/**
 * The seed has to produce the same instants wherever it runs. The bug this
 * guards against: a server running in UTC stored "19:30" as 19:30 UTC, so every
 * attendee in India saw the sample events at half past midnight.
 */
describe('demo seed times', () => {
  const istTime = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });

  const istDay = (date: Date): string =>
    new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Kolkata',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(date);

  it('puts a sample event at 7:30 pm India time', () => {
    expect(istTime.format(new Date(demoStartAt(9)))).toBe('19:30');
  });

  it('keeps 7:30 pm India time for every offset in the sample set', () => {
    for (const offset of [9, 14, 21, 35]) {
      expect(istTime.format(new Date(demoStartAt(offset)))).toBe('19:30');
    }
  });

  it('lands on the day that is the requested number of days from today in India', () => {
    const nineDaysAhead = new Date(Date.now() + 9 * 24 * 3600_000);
    expect(istDay(new Date(demoStartAt(9)))).toBe(istDay(nineDaysAhead));
  });

  it('stores the instant in UTC rather than the wall clock', () => {
    expect(demoStartAt(9)).toMatch(/T14:00:00\.000Z$/);
  });
});
