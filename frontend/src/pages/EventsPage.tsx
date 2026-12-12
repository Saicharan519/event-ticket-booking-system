import { useCallback, useEffect, useState } from 'react';
import {
  listEventsApi,
  searchEventsApi,
  type EventSearchParams,
} from '../api/events.api';
import { ApiError } from '../api/client';
import type { EventItem } from '../types';
import { EventCard } from '../components/events/EventCard';
import { SearchFilterBar } from '../components/events/SearchFilterBar';
import { BookTicketModal } from '../components/events/BookTicketModal';
import { Spinner } from '../components/common/Spinner';
import { EmptyState } from '../components/common/EmptyState';
import { Button } from '../components/common/Button';

const EMPTY_FILTERS: EventSearchParams = {
  name: '',
  venue: '',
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
  const [events, setEvents] = useState<EventItem[]>([]);
  const [filters, setFilters] = useState<EventSearchParams>(EMPTY_FILTERS);
  const [appliedFilters, setAppliedFilters] =
    useState<EventSearchParams>(EMPTY_FILTERS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);

  const loadEvents = useCallback(async (active: EventSearchParams) => {
    setLoading(true);
    setError(null);
    try {
      const response = hasActiveFilters(active)
        ? await searchEventsApi(active)
        : await listEventsApi();
      setEvents(response.events);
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
    setAppliedFilters({ ...filters });
  };

  const handleClear = () => {
    setSuccessMessage(null);
    setFilters(EMPTY_FILTERS);
    setAppliedFilters(EMPTY_FILTERS);
  };

  const handleBookSuccess = (message: string) => {
    setSuccessMessage(message);
    void loadEvents(appliedFilters);
  };

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          Upcoming Events
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Browse and book concerts, conferences, sports, and theatre near you.
        </p>
      </div>

      {successMessage && (
        <div
          role="status"
          className="mb-5 flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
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
          className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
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
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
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
