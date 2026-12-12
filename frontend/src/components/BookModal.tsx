import { useState } from 'react';
import type { EventItem } from '../types';
import { formatDateTime, formatMoney } from '../lib/format';

interface BookModalProps {
  event: EventItem;
  onClose: () => void;
  onConfirm: (tickets: number) => Promise<void>;
}

/**
 * Ticket picker with a live total.
 *
 * Presented as a hard-edged sheet over a dimmed page, in the reference's
 * language: condensed caps for the event, serif for the numbers, no rounding.
 */
export function BookModal({ event, onClose, onConfirm }: BookModalProps) {
  const [tickets, setTickets] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const max = Math.min(event.seatsAvailable, 10);
  const total = event.ticketPrice * tickets;

  const step = (delta: number) => {
    setTickets((current) => Math.min(max, Math.max(1, current + delta)));
  };

  const confirm = async () => {
    setSubmitting(true);
    setError(null);
    try {
      await onConfirm(tickets);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not complete the booking.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/70 p-0 sm:items-center sm:p-6">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Book ${event.name}`}
        className="enter w-full max-w-lg border border-ink bg-paper"
      >
        <div className="flex items-start justify-between gap-4 border-b border-ink/25 px-6 py-5">
          <div>
            <p className="font-display text-[10px] uppercase tracking-micro text-ink/50">{event.code}</p>
            <h2 className="mt-1 font-display text-3xl uppercase leading-[0.9] tracking-tightest text-ink">
              {event.name}
            </h2>
            <p className="mt-2 font-serif text-sm italic text-ink/70">{formatDateTime(event.startsAt)}</p>
          </div>
          <button type="button" className="btn-ghost px-2.5 py-1.5" onClick={onClose} aria-label="Close">
            Close
          </button>
        </div>

        <div className="px-6 py-6">
          <div className="flex items-center justify-between gap-4 border border-ink/25 px-4 py-4">
            <div>
              <p className="font-display text-[11px] uppercase tracking-micro text-ink">Tickets</p>
              <p className="font-serif text-sm text-ink/60">{event.seatsAvailable} seats available</p>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                className="btn-ghost h-9 w-9 p-0 text-lg"
                onClick={() => step(-1)}
                disabled={tickets <= 1}
                aria-label="One fewer ticket"
              >
                −
              </button>
              <input
                className="w-14 border-0 border-b border-ink bg-transparent py-1 text-center font-display text-xl text-ink focus:outline-none"
                value={tickets}
                onChange={(changeEvent) => {
                  const next = Number(changeEvent.target.value);
                  setTickets(Number.isFinite(next) ? Math.min(max, Math.max(1, Math.floor(next))) : 1);
                }}
                inputMode="numeric"
                aria-label="Number of tickets"
              />
              <button
                type="button"
                className="btn-ghost h-9 w-9 p-0 text-lg"
                onClick={() => step(1)}
                disabled={tickets >= max}
                aria-label="One more ticket"
              >
                +
              </button>
            </div>
          </div>

          <div className="mt-6 flex items-end justify-between gap-4">
            <p className="font-serif text-sm text-ink/70">
              {tickets} × {formatMoney(event.ticketPrice)}
            </p>
            <p className="font-display text-4xl uppercase leading-none tracking-tightest text-ink">
              {formatMoney(total)}
            </p>
          </div>

          {error ? (
            <p role="alert" className="mt-5 border border-oxblood bg-oxblood/5 px-3 py-2 font-serif text-sm text-oxblood">
              {error}
            </p>
          ) : null}

          <div className="mt-6 flex flex-col gap-2 sm:flex-row">
            <button type="button" className="btn-ghost flex-1" onClick={onClose} disabled={submitting}>
              Cancel
            </button>
            <button type="button" className="btn-primary flex-1" onClick={confirm} disabled={submitting}>
              {submitting ? 'Booking...' : `Confirm ${formatMoney(total)}`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
