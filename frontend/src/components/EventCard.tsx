import type { EventItem } from '../types';
import { categoryTheme, formatDateTime, formatMoney, hasStarted, isSoldOut } from '../lib/format';
import { CategoryIcon } from './icons';

interface EventCardProps {
  event: EventItem;
  onBook: (event: EventItem) => void;
  /** Admins get a manage shortcut straight from the card. */
  onManage?: (event: EventItem) => void;
}

/** One event in the dashboard grid. */
export function EventCard({ event, onBook, onManage }: EventCardProps) {
  const theme = categoryTheme(event.category);
  const soldOut = isSoldOut(event.seatsAvailable);
  const started = hasStarted(event.startsAt);
  const bookable = !soldOut && !started;

  return (
    <article className="card group flex flex-col overflow-hidden">
      <div className={`h-24 bg-gradient-to-br ${theme.gradient} p-4`}>
        <div className="flex items-start justify-between gap-2">
          <span className={`badge bg-ink-950/60 ${theme.chip}`}>
            <CategoryIcon category={event.category} className="h-3.5 w-3.5" />
            {event.category}
          </span>
          <span className="rounded-lg bg-ink-950/70 px-2 py-1 font-mono text-[11px] uppercase tracking-wider text-slate-300">
            {event.code}
          </span>
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-4 p-5">
        <div>
          <h3 className="font-display text-lg font-semibold leading-snug text-white">{event.name}</h3>
          <p className="mt-1 text-sm text-slate-400">{event.venue}</p>
        </div>

        <dl className="grid grid-cols-2 gap-3 text-sm">
          <div>
            <dt className="text-[11px] uppercase tracking-wider text-slate-500">When</dt>
            <dd className="text-slate-200">{formatDateTime(event.startsAt)}</dd>
          </div>
          <div>
            <dt className="text-[11px] uppercase tracking-wider text-slate-500">Price</dt>
            <dd className="text-slate-200">{formatMoney(event.ticketPrice)} <span className="text-slate-500">/ seat</span></dd>
          </div>
        </dl>

        <div className="mt-auto flex flex-wrap items-center justify-between gap-3">
          <span
            className={`badge ${
              started
                ? 'border-slate-500/40 text-slate-400'
                : soldOut
                  ? 'border-rose-400/40 text-rose-300'
                  : 'border-mint/40 text-mint'
            }`}
          >
            {started ? 'Already started' : soldOut ? 'Sold out' : `${event.seatsAvailable} seats left`}
          </span>

          <div className="flex items-center gap-2">
            {onManage ? (
              <button type="button" className="btn-ghost px-3 py-2 text-xs" onClick={() => onManage(event)}>
                Manage
              </button>
            ) : null}
            <button
              type="button"
              className="btn-primary px-4 py-2"
              disabled={!bookable}
              onClick={() => onBook(event)}
              aria-label={`Book tickets for ${event.name}`}
            >
              {soldOut ? 'Sold out' : started ? 'Started' : 'Book'}
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
