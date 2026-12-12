import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, ApiError, type SearchParams } from '../api/client';
import { BookModal } from '../components/BookModal';
import { EventCard } from '../components/EventCard';
import { EmptyState, Spinner } from '../components/Spinner';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import type { EventItem } from '../types';
import { SearchIcon } from '../components/icons';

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
    <div className="space-y-6">
      <section className="card relative overflow-hidden p-6 sm:p-8">
        <div className="absolute -right-16 -top-20 h-56 w-56 rounded-full bg-accent-500/20 blur-3xl" />
        <div className="relative">
          <p className="badge border-accent-400/40 text-accent-400">Now booking</p>
          <h1 className="mt-3 font-display text-3xl font-semibold leading-tight text-white sm:text-4xl">
            What is on next?
          </h1>
          <p className="mt-2 max-w-xl text-sm text-slate-400">
            Search by name, venue, category, date or price. Seats update live as people book.
          </p>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-500">
                <SearchIcon />
              </span>
              <input
                className="field pl-10"
                placeholder="Search events by name"
                value={filters.name}
                onChange={(event) => setFilters((current) => ({ ...current, name: event.target.value }))}
                aria-label="Search events by name"
              />
            </div>
            <button type="button" className="btn-ghost" onClick={() => setShowFilters((open) => !open)}>
              Filters{activeFilterCount > 0 ? ` · ${activeFilterCount}` : ''}
            </button>
            {activeFilterCount > 0 ? (
              <button type="button" className="btn-ghost" onClick={() => setFilters(EMPTY_FILTERS)}>
                Clear
              </button>
            ) : null}
          </div>

          {showFilters ? (
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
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
              <div className="grid grid-cols-2 gap-3">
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
              <div className="grid grid-cols-2 gap-3">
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
        </div>
      </section>

      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-400">
          {loading ? 'Loading events' : `${events.length} event${events.length === 1 ? '' : 's'} found`}
        </p>
      </div>

      {loading ? (
        <Spinner label="Loading events" />
      ) : events.length === 0 ? (
        <EmptyState
          title="No events match those filters"
          hint="Try clearing the search or widening the price and date range."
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
