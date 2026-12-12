import { useState } from 'react';
import type { EventItem } from '../types';
import { formatDateTime, formatMoney } from '../lib/format';

interface BookModalProps {
  event: EventItem;
  onClose: () => void;
  onConfirm: (tickets: number) => Promise<void>;
}

/** Ticket picker with a live total, capped at the seats left. */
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
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink-950/80 p-4 backdrop-blur-sm sm:items-center">
      <div role="dialog" aria-modal="true" aria-label={`Book ${event.name}`} className="card w-full max-w-md p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-slate-500">{event.code}</p>
            <h2 className="font-display text-xl font-semibold text-white">{event.name}</h2>
            <p className="mt-1 text-sm text-slate-400">{formatDateTime(event.startsAt)}</p>
          </div>
          <button type="button" className="btn-ghost px-3 py-1.5 text-xs" onClick={onClose} aria-label="Close">
            Esc
          </button>
        </div>

        <div className="mt-6 flex items-center justify-between rounded-xl border border-white/10 bg-ink-900/70 p-4">
          <div>
            <p className="text-sm font-medium text-slate-200">Tickets</p>
            <p className="text-xs text-slate-500">{event.seatsAvailable} seats available</p>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              className="btn-ghost h-9 w-9 rounded-full p-0 text-lg"
              onClick={() => step(-1)}
              disabled={tickets <= 1}
              aria-label="One fewer ticket"
            >
              −
            </button>
            <input
              className="w-14 rounded-lg border border-white/10 bg-ink-950 py-1.5 text-center text-sm font-semibold"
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
              className="btn-ghost h-9 w-9 rounded-full p-0 text-lg"
              onClick={() => step(1)}
              disabled={tickets >= max}
              aria-label="One more ticket"
            >
              +
            </button>
          </div>
        </div>

        <dl className="mt-4 flex items-center justify-between text-sm">
          <dt className="text-slate-400">
            {tickets} × {formatMoney(event.ticketPrice)}
          </dt>
          <dd className="font-display text-xl font-semibold text-white">{formatMoney(total)}</dd>
        </dl>

        {error ? (
          <p role="alert" className="mt-4 rounded-xl border border-rose-400/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-200">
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
  );
}
