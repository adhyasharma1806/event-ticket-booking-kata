import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, ApiError } from '../api/client';
import { EmptyState, Spinner } from '../components/Spinner';
import { CategoryIcon } from '../components/icons';
import { useToast } from '../context/ToastContext';
import { formatDateTime, formatMoney } from '../lib/format';
import type { Booking } from '../types';

/** Everything the signed-in user has booked, laid out like a ledger. */
export function MyBookingsPage() {
  const toast = useToast();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await api.myBookings();
      setBookings(response.bookings);
    } catch (error) {
      toast.push(error instanceof ApiError ? error.message : 'Could not load your bookings.', 'error');
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    void load();
  }, [load]);

  const cancel = async (booking: Booking) => {
    setCancellingId(booking.id);
    try {
      await api.cancelBooking(booking.id);
      toast.push(`Cancelled ${booking.tickets} ticket(s) for ${booking.event.name}. Seats returned.`, 'success');
      await load();
    } catch (error) {
      toast.push(error instanceof ApiError ? error.message : 'Could not cancel the booking.', 'error');
    } finally {
      setCancellingId(null);
    }
  };

  if (loading) {
    return <Spinner label="Loading your bookings" />;
  }

  return (
    <div className="enter space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-ink/25 pb-6">
        <div>
          <p className="font-display text-[10px] uppercase tracking-micro text-ink/50">Your account</p>
          <h1 className="mt-2 font-display text-[clamp(2.25rem,5vw,4rem)] uppercase leading-[0.85] tracking-tightest text-ink">
            My bookings
          </h1>
        </div>
        <div className="flex items-center gap-4">
          <p className="font-serif text-sm italic text-ink/60">
            {bookings.length} booking{bookings.length === 1 ? '' : 's'}
          </p>
          <Link to="/" className="btn-ghost">
            Browse events
          </Link>
        </div>
      </header>

      {bookings.length === 0 ? (
        <EmptyState
          title="No bookings yet"
          hint="Pick something from the dashboard and your tickets will appear here."
          action={
            <Link to="/" className="btn-primary">
              Find an event
            </Link>
          }
        />
      ) : (
        <ul className="divide-y divide-ink/20 border-y border-ink/25">
          {bookings.map((booking) => {
            const cancelled = booking.status === 'cancelled';
            return (
              <li key={booking.id} className="py-6">
                <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-3">
                      <CategoryIcon category={booking.event.category} className="h-3.5 w-3.5 text-ink/50" />
                      <h2
                        className={`font-display text-2xl uppercase leading-none tracking-tightest ${
                          cancelled ? 'text-ink/40' : 'text-ink'
                        }`}
                      >
                        {booking.event.name}
                      </h2>
                      <span
                        className={`badge ${
                          cancelled ? 'border-ink/30 text-ink/45' : 'border-flame text-flame'
                        }`}
                      >
                        {booking.status}
                      </span>
                    </div>
                    <p className="mt-2 font-serif text-base italic text-ink/65">
                      {booking.event.venue} · {formatDateTime(booking.event.startsAt)}
                    </p>
                    <p className="mt-1 font-display text-[10px] uppercase tracking-micro text-ink/45">
                      Booked {formatDateTime(booking.bookedAt)} · {booking.tickets} ticket
                      {booking.tickets === 1 ? '' : 's'} · {formatMoney(booking.pricePerTicket)} each
                    </p>
                  </div>

                  <div className="flex items-end justify-between gap-6 sm:flex-col sm:items-end">
                    <div className="text-right">
                      <p className="font-display text-[10px] uppercase tracking-micro text-ink/45">Total paid</p>
                      <p className="font-display text-3xl uppercase leading-none tracking-tightest text-ink">
                        {formatMoney(booking.totalPrice)}
                      </p>
                    </div>
                    {booking.canCancel ? (
                      <button
                        type="button"
                        className="btn-danger px-3 py-2"
                        onClick={() => void cancel(booking)}
                        disabled={cancellingId === booking.id}
                      >
                        {cancellingId === booking.id ? 'Cancelling' : 'Cancel booking'}
                      </button>
                    ) : (
                      <span className="font-display text-[10px] uppercase tracking-micro text-ink/40">
                        {cancelled ? 'Seats returned' : 'Cancellation closed'}
                      </span>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
