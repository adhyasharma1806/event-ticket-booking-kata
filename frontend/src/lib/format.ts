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

/** A colour identity per category keeps the cards scannable. */
export function categoryTheme(category: string): { gradient: string; chip: string } {
  const themes: Record<string, { gradient: string; chip: string }> = {
    concert: { gradient: 'from-accent-500/70 via-fuchsia-500/40 to-transparent', chip: 'border-accent-400/40 text-accent-400' },
    conference: { gradient: 'from-sky-500/60 via-cyan-400/30 to-transparent', chip: 'border-sky-400/40 text-sky-300' },
    sports: { gradient: 'from-mint/60 via-emerald-400/30 to-transparent', chip: 'border-mint/40 text-mint' },
    theatre: { gradient: 'from-amber/60 via-orange-400/30 to-transparent', chip: 'border-amber/40 text-amber' },
  };
  return (
    themes[category.toLowerCase()] ?? {
      gradient: 'from-slate-500/50 via-slate-400/20 to-transparent',
      chip: 'border-slate-400/40 text-slate-300',
    }
  );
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
