import type { EventItem } from '../types';
import { categoryTheme, formatDateTime, formatMoney, hasStarted, isSoldOut } from '../lib/format';
import { CategoryIcon } from './icons';

interface EventCardProps {
  event: EventItem;
  onBook: (event: EventItem) => void;
  /** Admins get a manage shortcut straight from the card. */
  onManage?: (event: EventItem) => void;
}

/**
 * One event in the dashboard grid.
 *
 * The card is a sheet of paper with hairlines: micro caps for the metadata,
 * condensed caps for the name, and the serif carrying the details.
 */
export function EventCard({ event, onBook, onManage }: EventCardProps) {
  const soldOut = isSoldOut(event.seatsAvailable);
  const started = hasStarted(event.startsAt);
  const bookable = !soldOut && !started;
  const theme = categoryTheme(event.category);

  return (
    <article className="group flex flex-col border border-ink/25 bg-cream transition-colors duration-200 ease-editorial hover:border-ink">
      <div className="flex items-center justify-between gap-2 border-b border-ink/20 px-4 py-2.5">
        <span className="flex items-center gap-1.5 font-display text-[10px] uppercase tracking-micro text-ink/70">
          <CategoryIcon category={event.category} className="h-3 w-3" />
          {event.category}
        </span>
        <span className="font-display text-[10px] uppercase tracking-micro text-ink/40">{event.code}</span>
      </div>

      <div className="flex flex-1 flex-col gap-5 p-5">
        <h3 className="font-display text-[26px] uppercase leading-[0.92] tracking-tightest text-ink">
          {event.name}
        </h3>

        <p className="font-serif text-base italic text-ink/70">{event.venue}</p>

        <div className="mt-auto space-y-3">
          <div className="flex items-baseline justify-between gap-3 border-t border-ink/15 pt-3">
            <span className="font-display text-[10px] uppercase tracking-micro text-ink/45">When</span>
            <span className="font-serif text-sm text-ink/85">{formatDateTime(event.startsAt)}</span>
          </div>
          <div className="flex items-baseline justify-between gap-3">
            <span className="font-display text-[10px] uppercase tracking-micro text-ink/45">Price</span>
            <span className="font-serif text-sm text-ink/85">{formatMoney(event.ticketPrice)} per seat</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-ink/20 pt-4">
          <span
            className={`font-display text-[10px] uppercase tracking-micro ${
              started ? 'text-ink/40' : soldOut ? 'text-oxblood' : 'text-ink'
            }`}
          >
            {started ? 'Already started' : soldOut ? 'Sold out' : `${event.seatsAvailable} seats left`}
          </span>

          <div className="flex items-center gap-2">
            {onManage ? (
              <button type="button" className="btn-ghost px-3 py-2" onClick={() => onManage(event)}>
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
      <span className={`block h-1 w-full ${theme.accent}`} aria-hidden="true" />
    </article>
  );
}
