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
    <div className="enter space-y-10">
      <header className="border-b border-ink/25 pb-6">
        <p className="font-display text-[10px] uppercase tracking-micro text-ink/50">Admin only</p>
        <h1 className="mt-2 font-display text-[clamp(2.25rem,5vw,4rem)] uppercase leading-[0.85] tracking-tightest text-ink">
          Manage events
        </h1>
        <p className="mt-3 max-w-lg font-serif text-lg text-ink/65">
          Create an event, edit its details, add seats, or remove it. Seats move through the add-seats control so the
          change is always explicit.
        </p>
      </header>

      <section className="border border-ink/25 bg-cream">
        <div className="flex items-center justify-between border-b border-ink/20 px-6 py-4">
          <h2 className="font-display text-xl uppercase leading-none tracking-tightest text-ink">
            {editingId ? 'Edit event' : 'New event'}
          </h2>
          {editingId ? (
            <button
              type="button"
              className="btn-ghost px-3 py-2"
              onClick={() => {
                setEditingId(null);
                setForm(EMPTY_FORM);
              }}
            >
              Cancel edit
            </button>
          ) : null}
        </div>

        <form className="grid gap-x-8 gap-y-6 p-6 sm:grid-cols-2" onSubmit={submit}>
          <div>
            <label className="label" htmlFor="code">
              Event code
            </label>
            <input
              id="code"
              className="field font-display uppercase tracking-micro"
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
          <div className="grid grid-cols-2 gap-6">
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

          <div className="flex flex-wrap items-center gap-4 sm:col-span-2">
            <button type="submit" className="btn-primary" disabled={saving}>
              {saving ? 'Saving' : editingId ? 'Save changes' : 'Create event'}
            </button>
            {editingId ? (
              <span className="font-serif text-sm italic text-ink/50">
                Seats are changed with the add seats control below.
              </span>
            ) : null}
          </div>
        </form>
      </section>

      <section className="space-y-4">
        <div className="flex items-baseline justify-between border-b border-ink/20 pb-3">
          <h2 className="font-display text-xl uppercase leading-none tracking-tightest text-ink">All events</h2>
          <span className="font-display text-[10px] uppercase tracking-micro text-ink/45">
            {events.length} total
          </span>
        </div>

        {loading ? (
          <Spinner label="Loading events" />
        ) : events.length === 0 ? (
          <EmptyState title="No events yet" hint="Create the first one with the form above." />
        ) : (
          <ul className="divide-y divide-ink/20 border-y border-ink/25">
            {events.map((event) => (
              <li key={event.id} className="py-5">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline gap-3">
                      <span className="font-display text-[10px] uppercase tracking-micro text-ink/45">
                        {event.code}
                      </span>
                      <h3 className="font-display text-xl uppercase leading-none tracking-tightest text-ink">
                        {event.name}
                      </h3>
                      <span className="badge border-ink/30 text-ink/60">{event.category}</span>
                    </div>
                    <p className="mt-1.5 font-serif text-base italic text-ink/65">
                      {event.venue} · {formatDateTime(event.startsAt)} · {formatMoney(event.ticketPrice)}
                    </p>
                    <p className="mt-1 font-display text-[10px] uppercase tracking-micro text-ink/45">
                      {event.seatsAvailable} seats available
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <div className="flex items-center gap-2">
                      <input
                        className="field w-20 py-1.5 text-base"
                        type="number"
                        min={1}
                        placeholder="Seats"
                        aria-label={`Seats to add to ${event.name}`}
                        value={seatDrafts[event.id] ?? ''}
                        onChange={(changeEvent) =>
                          setSeatDrafts((current) => ({ ...current, [event.id]: changeEvent.target.value }))
                        }
                      />
                      <button type="button" className="btn-ghost px-3 py-2" onClick={() => void addSeats(event)}>
                        Add seats
                      </button>
                    </div>
                    <button type="button" className="btn-ghost px-3 py-2" onClick={() => startEdit(event)}>
                      Edit
                    </button>
                    <button type="button" className="btn-danger px-3 py-2" onClick={() => void remove(event)}>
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
