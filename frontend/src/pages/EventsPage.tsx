import { useCallback, useEffect, useRef, useState } from 'react';
import {
  listEventsApi,
  searchEventsApi,
  type EventSearchParams,
} from '../api/events.api';
import { ApiError } from '../api/client';
import { useCity } from '../context/CityContext';
import { EVENT_CATEGORIES, type EventCategory, type EventItem } from '../types';
import { formatCurrency, formatDateTime, isEventPast } from '../utils/format';
import { EventCard } from '../components/events/EventCard';
import { SearchFilterBar } from '../components/events/SearchFilterBar';
import { BookTicketModal } from '../components/events/BookTicketModal';
import { EventPoster } from '../components/common/EventPoster';
import { Spinner } from '../components/common/Spinner';
import { EmptyState } from '../components/common/EmptyState';
import { Button } from '../components/common/Button';

const EMPTY_FILTERS: EventSearchParams = {
  name: '',
  venue: '',
  city: '',
  category: '',
  startDate: '',
  endDate: '',
  minPrice: '',
  maxPrice: '',
};

function hasActiveFilters(filters: EventSearchParams): boolean {
  return Object.values(filters).some((v) => Boolean(v && v.trim()));
}

export function EventsPage() {
  const { selectedCity, setSelectedCity } = useCity();

  const [events, setEvents] = useState<EventItem[]>([]);
  const [filters, setFilters] = useState<EventSearchParams>({
    ...EMPTY_FILTERS,
    city: selectedCity,
  });
  const [appliedFilters, setAppliedFilters] = useState<EventSearchParams>({
    ...EMPTY_FILTERS,
    city: selectedCity,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);

  const isFirstCitySync = useRef(true);

  // Sync navbar city selector changes into active filters (skip initial mount)
  useEffect(() => {
    if (isFirstCitySync.current) {
      isFirstCitySync.current = false;
      return;
    }
    setFilters((prev) => ({ ...prev, city: selectedCity }));
    setAppliedFilters((prev) => ({ ...prev, city: selectedCity }));
  }, [selectedCity]);

  const loadEvents = useCallback(async (active: EventSearchParams) => {
    setLoading(true);
    setError(null);
    try {
      const response = hasActiveFilters(active)
        ? await searchEventsApi(active)
        : await listEventsApi();
      setEvents(Array.isArray(response?.events) ? response.events : []);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Failed to load upcoming events.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadEvents(appliedFilters);
  }, [appliedFilters, loadEvents]);

  const handleSearch = () => {
    setSuccessMessage(null);
    setSelectedCity(filters.city ?? '');
    setAppliedFilters({ ...filters });
  };

  const handleClear = () => {
    setSuccessMessage(null);
    setSelectedCity('');
    setFilters(EMPTY_FILTERS);
    setAppliedFilters(EMPTY_FILTERS);
  };

  const handleCategoryPick = (cat: EventCategory | '') => {
    const next = { ...filters, category: cat };
    setFilters(next);
    setAppliedFilters(next);
  };

  const handleBookSuccess = (message: string) => {
    setSuccessMessage(message);
    void loadEvents(appliedFilters);
  };

  const featuredEvent =
    !hasActiveFilters(appliedFilters) && events.length > 0
      ? events.find((e) => e.availableSeats > 0 && !isEventPast(e.eventDate)) ??
        events[0]
      : null;

  return (
    <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
      {/* Featured Spotlight Hero */}
      {featuredEvent && !loading && (
        <section className="relative mb-8 overflow-hidden rounded-3xl bg-slate-950 text-white shadow-xl">
          <div className="grid grid-cols-1 lg:grid-cols-12">
            <div className="relative z-10 flex flex-col justify-center p-6 sm:p-10 lg:col-span-7">
              <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-rose-600/90 px-3 py-1 text-[11px] font-bold tracking-wider text-white">
                FEATURED SPOTLIGHT
              </span>
              <h2 className="mt-4 text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">
                {featuredEvent.name}
              </h2>
              <p className="mt-2.5 text-sm text-slate-300">
                {featuredEvent.venue} · {featuredEvent.city},{' '}
                {featuredEvent.state}
              </p>
              <p className="mt-1 text-xs text-slate-400">
                {formatDateTime(featuredEvent.eventDate)}
              </p>
              <div className="mt-6 flex flex-wrap items-center gap-4">
                <Button
                  size="lg"
                  disabled={
                    featuredEvent.availableSeats === 0 ||
                    isEventPast(featuredEvent.eventDate)
                  }
                  onClick={() => setSelectedEvent(featuredEvent)}
                >
                  Book Now · {formatCurrency(featuredEvent.price)}
                </Button>
                <span className="text-xs font-medium text-emerald-300">
                  {featuredEvent.availableSeats > 0
                    ? `${featuredEvent.availableSeats} seats available`
                    : 'Sold out'}
                </span>
              </div>
            </div>
            <div className="relative h-56 lg:col-span-5 lg:h-auto">
              <EventPoster
                posterUrl={featuredEvent.posterUrl}
                category={featuredEvent.category}
                title={featuredEvent.name}
              />
              <div className="absolute inset-0 bg-gradient-to-r from-slate-950 via-slate-950/30 to-transparent" />
            </div>
          </div>
        </section>
      )}

      {/* Heading + Category discovery pills */}
      <div className="mb-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Upcoming Events
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {appliedFilters.city
              ? `Showing live events in ${appliedFilters.city}.`
              : 'Discover concerts, summits, sports, and theatre across India.'}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => handleCategoryPick('')}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              !appliedFilters.category
                ? 'bg-slate-900 text-white shadow-sm'
                : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            All
          </button>
          {EVENT_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => handleCategoryPick(cat)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                appliedFilters.category === cat
                  ? 'bg-rose-600 text-white shadow-sm'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              {cat.charAt(0) + cat.slice(1).toLowerCase()}
            </button>
          ))}
        </div>
      </div>

      {successMessage && (
        <div
          role="status"
          className="mb-5 flex items-center justify-between rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800"
        >
          <span>{successMessage}</span>
          <button
            type="button"
            onClick={() => setSuccessMessage(null)}
            className="text-emerald-700 hover:text-emerald-900"
            aria-label="Dismiss notification"
          >
            ✕
          </button>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="mb-5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          {error}
        </div>
      )}

      <SearchFilterBar
        filters={filters}
        onChange={setFilters}
        onSearch={handleSearch}
        onClear={handleClear}
        loading={loading}
      />

      {loading ? (
        <Spinner label="Loading upcoming events..." />
      ) : events.length === 0 ? (
        <EmptyState
          title="No events match your criteria"
          description="Try adjusting or clearing your search filters to see more upcoming events."
          action={
            hasActiveFilters(appliedFilters) ? (
              <Button variant="secondary" onClick={handleClear}>
                Clear filters
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {events.map((event) => (
            <EventCard
              key={event.id}
              event={event}
              onBook={setSelectedEvent}
            />
          ))}
        </div>
      )}

      <BookTicketModal
        event={selectedEvent}
        onClose={() => setSelectedEvent(null)}
        onSuccess={handleBookSuccess}
        onConflictRefresh={() => void loadEvents(appliedFilters)}
      />
    </main>
  );
}
