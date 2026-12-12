/** Shared formatting helpers so dates and money read the same everywhere. */

const dateFormatter = new Intl.DateTimeFormat('en-IN', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
});

const shortDateFormatter = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short' });

export function formatDateTime(iso: string): string {
  return dateFormatter.format(new Date(iso));
}

export function formatShortDate(iso: string): string {
  return shortDateFormatter.format(new Date(iso));
}

export function formatMoney(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: amount % 1 === 0 ? 0 : 2,
  }).format(amount);
}

export function hasStarted(startsAt: string): boolean {
  return new Date(startsAt).getTime() <= Date.now();
}

export function isSoldOut(seatsAvailable: number): boolean {
  return seatsAvailable <= 0;
}

/** A single flat accent bar per category, in the reference's restrained palette. */
export function categoryTheme(category: string): { accent: string } {
  const themes: Record<string, string> = {
    concert: 'bg-flame',
    conference: 'bg-sky',
    sports: 'bg-moss',
    theatre: 'bg-clay',
  };
  return { accent: themes[category.toLowerCase()] ?? 'bg-oxblood' };
}

/** Formats a local datetime input value for the API (ISO 8601 with offset). */
export function toIsoFromLocalInput(value: string): string {
  return new Date(value).toISOString();
}

/** Turns an ISO timestamp into the value a datetime-local input expects. */
export function toLocalInputValue(iso: string): string {
  const date = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}
