import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, ApiError } from '../api/client';
import { EmptyState, Spinner } from '../components/Spinner';
import { useToast } from '../context/ToastContext';
import { categoryTheme, formatDateTime, formatMoney } from '../lib/format';
import type { Booking } from '../types';
import { CategoryIcon } from '../components/icons';

/** Everything the signed-in user has booked, with cancel where the rules allow it. */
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
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-semibold text-white">My bookings</h1>
          <p className="mt-1 text-sm text-slate-400">
            {bookings.length} booking{bookings.length === 1 ? '' : 's'} in total
          </p>
        </div>
        <Link to="/" className="btn-ghost">
          Browse events
        </Link>
      </header>

      {bookings.length === 0 ? (
        <EmptyState
          title="No bookings yet"
          hint="Pick an event from the dashboard and your tickets will show up here."
          action={
            <Link to="/" className="btn-primary">
              Find an event
            </Link>
          }
        />
      ) : (
        <ul className="space-y-4">
          {bookings.map((booking) => {
            const theme = categoryTheme(booking.event.category);
            const cancelled = booking.status === 'cancelled';
            return (
              <li key={booking.id} className={`card overflow-hidden ${cancelled ? 'opacity-70' : ''}`}>
                <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
                  <div className={`hidden h-16 w-16 shrink-0 place-items-center rounded-xl bg-gradient-to-br ${theme.gradient} text-2xl sm:grid`}>
                    <CategoryIcon category={booking.event.category} className="h-6 w-6" />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-display text-lg font-semibold text-white">{booking.event.name}</h2>
                      <span
                        className={`badge ${
                          cancelled
                            ? 'border-slate-500/40 text-slate-400'
                            : 'border-mint/40 text-mint'
                        }`}
                      >
                        {booking.status}
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-slate-400">
                      {booking.event.venue} · {formatDateTime(booking.event.startsAt)}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Booked {formatDateTime(booking.bookedAt)} · {booking.tickets} ticket
                      {booking.tickets === 1 ? '' : 's'} · {formatMoney(booking.pricePerTicket)} each
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end">
                    <div className="text-right">
                      <p className="text-[11px] uppercase tracking-wider text-slate-500">Total paid</p>
                      <p className="font-display text-xl font-semibold text-white">{formatMoney(booking.totalPrice)}</p>
                    </div>
                    {booking.canCancel ? (
                      <button
                        type="button"
                        className="btn-danger px-3 py-2 text-xs"
                        onClick={() => void cancel(booking)}
                        disabled={cancellingId === booking.id}
                      >
                        {cancellingId === booking.id ? 'Cancelling...' : 'Cancel booking'}
                      </button>
                    ) : (
                      <span className="text-xs text-slate-500">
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
