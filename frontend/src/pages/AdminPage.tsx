import { useCallback, useEffect, useState } from 'react';
import { api, ApiError, type EventPayload } from '../api/client';
import { EmptyState, Spinner } from '../components/Spinner';
import { useToast } from '../context/ToastContext';
import { formatDateTime, formatMoney, toIsoFromLocalInput, toLocalInputValue } from '../lib/format';
import type { EventItem } from '../types';

interface FormState {
  code: string;
  name: string;
  venue: string;
  category: string;
  startsAt: string;
  ticketPrice: string;
  seatsAvailable: string;
}

const EMPTY_FORM: FormState = {
  code: '',
  name: '',
  venue: '',
  category: 'concert',
  startsAt: '',
  ticketPrice: '',
  seatsAvailable: '',
};

function toForm(event: EventItem): FormState {
  return {
    code: event.code,
    name: event.name,
    venue: event.venue,
    category: event.category,
    startsAt: toLocalInputValue(event.startsAt),
    ticketPrice: String(event.ticketPrice),
    seatsAvailable: String(event.seatsAvailable),
  };
}

/** Admin console: create, update and delete events, and add seats. */
export function AdminPage() {
  const toast = useToast();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [seatDrafts, setSeatDrafts] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await api.listEvents(true);
      setEvents(response.events);
    } catch (error) {
      toast.push(error instanceof ApiError ? error.message : 'Could not load events.', 'error');
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    void load();
  }, [load]);

  const setField = (field: keyof FormState, value: string) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const submit = async (submitEvent: React.FormEvent) => {
    submitEvent.preventDefault();
    setSaving(true);
    const payload: EventPayload = {
      code: form.code.trim(),
      name: form.name.trim(),
      venue: form.venue.trim(),
      category: form.category.trim(),
      startsAt: toIsoFromLocalInput(form.startsAt),
      ticketPrice: Number(form.ticketPrice),
      seatsAvailable: Number(form.seatsAvailable),
    };

    try {
      if (editingId) {
        // Seats are deliberately not part of the update payload.
        const { seatsAvailable: _seats, ...rest } = payload;
        await api.updateEvent(editingId, rest);
        toast.push('Event updated.', 'success');
      } else {
        await api.createEvent(payload);
        toast.push('Event created.', 'success');
      }
      setForm(EMPTY_FORM);
      setEditingId(null);
      await load();
    } catch (error) {
      toast.push(error instanceof ApiError ? error.message : 'Could not save the event.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (event: EventItem) => {
    setEditingId(event.id);
    setForm(toForm(event));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const remove = async (event: EventItem) => {
    try {
      await api.deleteEvent(event.id);
      toast.push(`Deleted ${event.name}.`, 'success');
      if (editingId === event.id) {
        setEditingId(null);
        setForm(EMPTY_FORM);
      }
      await load();
    } catch (error) {
      toast.push(error instanceof ApiError ? error.message : 'Could not delete the event.', 'error');
    }
  };

  const addSeats = async (event: EventItem) => {
    const seats = Number(seatDrafts[event.id] ?? '');
    if (!Number.isInteger(seats) || seats < 1) {
      toast.push('Enter a whole number of seats to add.', 'error');
      return;
    }
    try {
      const response = await api.addSeats(event.id, seats);
      toast.push(`${event.name} now has ${response.event.seatsAvailable} seats available.`, 'success');
      setSeatDrafts((current) => ({ ...current, [event.id]: '' }));
      await load();
    } catch (error) {
      toast.push(error instanceof ApiError ? error.message : 'Could not add seats.', 'error');
    }
  };

  return (
    <div className="space-y-8">
      <header>
        <h1 className="font-display text-3xl font-semibold text-white">Admin console</h1>
        <p className="mt-1 text-sm text-slate-400">Create events, edit details, add seats and remove events.</p>
      </header>

      <section className="card p-6">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl font-semibold text-white">
            {editingId ? 'Edit event' : 'New event'}
          </h2>
          {editingId ? (
            <button
              type="button"
              className="btn-ghost px-3 py-2 text-xs"
              onClick={() => {
                setEditingId(null);
                setForm(EMPTY_FORM);
              }}
            >
              Cancel edit
            </button>
          ) : null}
        </div>

        <form className="mt-5 grid gap-4 sm:grid-cols-2" onSubmit={submit}>
          <div>
            <label className="label" htmlFor="code">
              Event code
            </label>
            <input
              id="code"
              className="field font-mono uppercase"
              required
              placeholder="ARENA-2027"
              value={form.code}
              onChange={(event) => setField('code', event.target.value)}
            />
          </div>
          <div>
            <label className="label" htmlFor="name">
              Name
            </label>
            <input
              id="name"
              className="field"
              required
              placeholder="Arena Nights Live"
              value={form.name}
              onChange={(event) => setField('name', event.target.value)}
            />
          </div>
          <div>
            <label className="label" htmlFor="venue">
              Venue
            </label>
            <input
              id="venue"
              className="field"
              required
              placeholder="Jaipur Exhibition Centre"
              value={form.venue}
              onChange={(event) => setField('venue', event.target.value)}
            />
          </div>
          <div>
            <label className="label" htmlFor="category">
              Category
            </label>
            <select
              id="category"
              className="field"
              value={form.category}
              onChange={(event) => setField('category', event.target.value)}
            >
              {['concert', 'conference', 'sports', 'theatre'].map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="startsAt">
              Date and time
            </label>
            <input
              id="startsAt"
              className="field"
              type="datetime-local"
              required
              value={form.startsAt}
              onChange={(event) => setField('startsAt', event.target.value)}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label" htmlFor="ticketPrice">
                Price (₹)
              </label>
              <input
                id="ticketPrice"
                className="field"
                type="number"
                min={0}
                step="0.01"
                required
                placeholder="1500"
                value={form.ticketPrice}
                onChange={(event) => setField('ticketPrice', event.target.value)}
              />
            </div>
            <div>
              <label className="label" htmlFor="seatsAvailable">
                Seats
              </label>
              <input
                id="seatsAvailable"
                className="field"
                type="number"
                min={0}
                required
                placeholder="120"
                disabled={Boolean(editingId)}
                value={form.seatsAvailable}
                onChange={(event) => setField('seatsAvailable', event.target.value)}
              />
            </div>
          </div>

          <div className="sm:col-span-2 flex flex-wrap items-center gap-3">
            <button type="submit" className="btn-primary" disabled={saving}>
              {saving ? 'Saving...' : editingId ? 'Save changes' : 'Create event'}
            </button>
            {editingId ? <span className="text-xs text-slate-500">Seats are changed with the Add seats control below.</span> : null}
          </div>
        </form>
      </section>

      <section className="space-y-4">
        <h2 className="font-display text-xl font-semibold text-white">All events</h2>

        {loading ? (
          <Spinner label="Loading events" />
        ) : events.length === 0 ? (
          <EmptyState title="No events yet" hint="Create the first event with the form above." />
        ) : (
          <ul className="space-y-3">
            {events.map((event) => (
              <li key={event.id} className="card p-4">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-md bg-white/5 px-2 py-0.5 font-mono text-[11px] uppercase tracking-wider text-slate-400">
                        {event.code}
                      </span>
                      <h3 className="font-display text-base font-semibold text-white">{event.name}</h3>
                      <span className="badge border-white/15 text-slate-300">{event.category}</span>
                    </div>
                    <p className="mt-1 text-sm text-slate-400">
                      {event.venue} · {formatDateTime(event.startsAt)} · {formatMoney(event.ticketPrice)}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">{event.seatsAvailable} seats available</p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <div className="flex items-center gap-2">
                      <input
                        className="field w-24 py-2 text-sm"
                        type="number"
                        min={1}
                        placeholder="Seats"
                        aria-label={`Seats to add to ${event.name}`}
                        value={seatDrafts[event.id] ?? ''}
                        onChange={(changeEvent) =>
                          setSeatDrafts((current) => ({ ...current, [event.id]: changeEvent.target.value }))
                        }
                      />
                      <button type="button" className="btn-ghost px-3 py-2 text-xs" onClick={() => void addSeats(event)}>
                        Add seats
                      </button>
                    </div>
                    <button type="button" className="btn-ghost px-3 py-2 text-xs" onClick={() => startEdit(event)}>
                      Edit
                    </button>
                    <button type="button" className="btn-danger px-3 py-2 text-xs" onClick={() => void remove(event)}>
                      Delete
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
