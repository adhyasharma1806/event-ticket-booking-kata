import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, ApiError, type SearchParams } from '../api/client';
import { BookModal } from '../components/BookModal';
import { EventCard } from '../components/EventCard';
import { EmptyState, Spinner } from '../components/Spinner';
import { SearchIcon } from '../components/icons';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import type { EventItem } from '../types';

interface FilterState {
  name: string;
  venue: string;
  category: string;
  from: string;
  to: string;
  minPrice: string;
  maxPrice: string;
}

const EMPTY_FILTERS: FilterState = { name: '', venue: '', category: '', from: '', to: '', minPrice: '', maxPrice: '' };

/** The dashboard: upcoming events with search, filters and booking. */
export function EventsPage() {
  const { isAdmin } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<FilterState>(EMPTY_FILTERS);
  const [selected, setSelected] = useState<EventItem | null>(null);
  const [showFilters, setShowFilters] = useState(false);

  const query = useMemo<SearchParams>(() => {
    const params: SearchParams = {};
    if (filters.name.trim()) params.name = filters.name.trim();
    if (filters.venue.trim()) params.venue = filters.venue.trim();
    if (filters.category) params.category = filters.category;
    if (filters.from) params.from = new Date(filters.from).toISOString();
    if (filters.to) params.to = new Date(`${filters.to}T23:59:59`).toISOString();
    if (filters.minPrice) params.minPrice = Number(filters.minPrice);
    if (filters.maxPrice) params.maxPrice = Number(filters.maxPrice);
    return params;
  }, [filters]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = Object.keys(query).length > 0 ? await api.searchEvents(query) : await api.listEvents();
      setEvents(response.events);
    } catch (error) {
      toast.push(error instanceof ApiError ? error.message : 'Could not load events.', 'error');
    } finally {
      setLoading(false);
    }
  }, [query, toast]);

  // Debounced so typing in the search box does not fire a request per key.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      void load();
    }, 250);
    return () => window.clearTimeout(timer);
  }, [load]);

  const book = async (tickets: number) => {
    if (!selected) return;
    const response = await api.book(selected.id, tickets);
    toast.push(`Booked ${response.booking.tickets} ticket(s) for ${response.booking.event.name}.`, 'success');
    setSelected(null);
    await load();
  };

  const categories = useMemo(
    () => Array.from(new Set(events.map((event) => event.category))).sort(),
    [events],
  );

  const activeFilterCount = Object.values(filters).filter((value) => value !== '').length;

  return (
    <div className="enter space-y-10">
      <section className="relative overflow-hidden border-b border-ink/25 pb-8">
        <div
          className="pointer-events-none absolute -right-24 top-0 hidden h-full w-[38%] bg-flame sm:block"
          style={{ clipPath: 'polygon(28% 0, 100% 0, 100% 100%, 0 100%)' }}
          aria-hidden="true"
        />
        <div className="relative">
          <p className="font-display text-[10px] uppercase tracking-micro text-ink/50">Now booking · 2027 season</p>
          <h1 className="mt-3 max-w-3xl font-display text-[clamp(2.75rem,7vw,5.5rem)] uppercase leading-[0.85] tracking-tightest text-ink">
            What is on next?
          </h1>
          <p className="mt-4 max-w-md font-serif text-lg leading-snug text-ink/70">
            Concerts, conferences, sport and theatre. Search by name, venue, category, date or price, and watch the
            seat counts move as people book.
          </p>
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex-1">
            <label className="label" htmlFor="search">
              Search events
            </label>
            <div className="flex items-center gap-3 border-b border-ink/40 focus-within:border-ink">
              <SearchIcon className="h-4 w-4 text-ink/40" />
              <input
                id="search"
                className="w-full border-0 bg-transparent py-2 font-serif text-lg text-ink placeholder:text-ink/35 focus:outline-none"
                placeholder="Name, or part of one"
                value={filters.name}
                onChange={(event) => setFilters((current) => ({ ...current, name: event.target.value }))}
              />
            </div>
          </div>
          <div className="flex gap-2">
            <button type="button" className="btn-ghost" onClick={() => setShowFilters((open) => !open)}>
              Filters{activeFilterCount > 0 ? ` · ${activeFilterCount}` : ''}
            </button>
            {activeFilterCount > 0 ? (
              <button type="button" className="btn-ghost" onClick={() => setFilters(EMPTY_FILTERS)}>
                Clear
              </button>
            ) : null}
          </div>
        </div>

        {showFilters ? (
          <div className="grid gap-x-6 gap-y-4 border border-ink/25 bg-cream p-5 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="label" htmlFor="venue">
                Venue
              </label>
              <input
                id="venue"
                className="field"
                placeholder="Any venue"
                value={filters.venue}
                onChange={(event) => setFilters((current) => ({ ...current, venue: event.target.value }))}
              />
            </div>
            <div>
              <label className="label" htmlFor="category">
                Category
              </label>
              <select
                id="category"
                className="field"
                value={filters.category}
                onChange={(event) => setFilters((current) => ({ ...current, category: event.target.value }))}
              >
                <option value="">All categories</option>
                {categories.map((category) => (
                  <option key={category} value={category}>
                    {category}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label" htmlFor="from">
                  From
                </label>
                <input
                  id="from"
                  className="field"
                  type="date"
                  value={filters.from}
                  onChange={(event) => setFilters((current) => ({ ...current, from: event.target.value }))}
                />
              </div>
              <div>
                <label className="label" htmlFor="to">
                  To
                </label>
                <input
                  id="to"
                  className="field"
                  type="date"
                  value={filters.to}
                  onChange={(event) => setFilters((current) => ({ ...current, to: event.target.value }))}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label" htmlFor="minPrice">
                  Min price
                </label>
                <input
                  id="minPrice"
                  className="field"
                  type="number"
                  min={0}
                  placeholder="0"
                  value={filters.minPrice}
                  onChange={(event) => setFilters((current) => ({ ...current, minPrice: event.target.value }))}
                />
              </div>
              <div>
                <label className="label" htmlFor="maxPrice">
                  Max price
                </label>
                <input
                  id="maxPrice"
                  className="field"
                  type="number"
                  min={0}
                  placeholder="Any"
                  value={filters.maxPrice}
                  onChange={(event) => setFilters((current) => ({ ...current, maxPrice: event.target.value }))}
                />
              </div>
            </div>
          </div>
        ) : null}
      </section>

      <div className="flex items-baseline justify-between border-b border-ink/20 pb-3">
        <p className="font-display text-[11px] uppercase tracking-micro text-ink/60">
          {loading ? 'Loading' : `${events.length} event${events.length === 1 ? '' : 's'}`}
        </p>
        <p className="font-serif text-sm italic text-ink/45">Soonest first</p>
      </div>

      {loading ? (
        <Spinner label="Loading events" />
      ) : events.length === 0 ? (
        <EmptyState
          title="Nothing matches that"
          hint="Try clearing the search, or widening the price and date range."
          action={
            activeFilterCount > 0 ? (
              <button type="button" className="btn-ghost" onClick={() => setFilters(EMPTY_FILTERS)}>
                Clear filters
              </button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {events.map((event) => (
            <EventCard
              key={event.id}
              event={event}
              onBook={setSelected}
              onManage={isAdmin ? () => navigate('/admin') : undefined}
            />
          ))}
        </div>
      )}

      {selected ? <BookModal event={selected} onClose={() => setSelected(null)} onConfirm={book} /> : null}
    </div>
  );
}
