import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  CalendarDays,
  CheckCircle2,
  Drama,
  MapPin,
  Mic2,
  Music2,
  Sparkles,
  Trophy,
  X,
  type LucideIcon,
} from 'lucide-react';
import {
  listEventsApi,
  searchEventsApi,
  type EventSearchParams,
} from '../api/events.api';
import { ApiError } from '../api/client';
import { useCity } from '../context/CityContext';
import { useReveal } from '../hooks/useReveal';
import { type EventCategory, type EventItem } from '../types';
import { isEventPast } from '../utils/format';
import { EventCard } from '../components/events/EventCard';
import { EventCardSkeleton } from '../components/events/EventCardSkeleton';
import { FeaturedEventsSlider } from '../components/events/FeaturedEventsSlider';
import { SearchFilterBar } from '../components/events/SearchFilterBar';
import { BookTicketModal } from '../components/events/BookTicketModal';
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

const CATEGORY_TABS: Array<{
  value: EventCategory | '';
  label: string;
  Icon: LucideIcon;
}> = [
  { value: '', label: 'All events', Icon: CalendarDays },
  { value: 'CONCERT', label: 'Music', Icon: Music2 },
  { value: 'CONFERENCE', label: 'Conferences', Icon: Mic2 },
  { value: 'SPORTS', label: 'Sports', Icon: Trophy },
  { value: 'THEATRE', label: 'Theatre', Icon: Drama },
  { value: 'OTHER', label: 'More', Icon: Sparkles },
];

function hasActiveFilters(filters: EventSearchParams): boolean {
  return Object.values(filters).some((v) => Boolean(v && v.trim()));
}

export function EventsPage() {
  const { selectedCity, setSelectedCity } = useCity();
  const [searchParams] = useSearchParams();
  const initialCategory = (searchParams.get('category') ?? '') as
    | EventCategory
    | '';
  const citySectionReveal = useReveal<HTMLElement>();

  const [events, setEvents] = useState<EventItem[]>([]);
  const [filters, setFilters] = useState<EventSearchParams>({
    ...EMPTY_FILTERS,
    city: selectedCity,
    category: initialCategory,
  });
  const [appliedFilters, setAppliedFilters] = useState<EventSearchParams>({
    ...EMPTY_FILTERS,
    city: selectedCity,
    category: initialCategory,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);

  const isFirstCitySync = useRef(true);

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

  const handleCityPick = (city: string) => {
    setSelectedCity(city);
    const next = { ...filters, city };
    setFilters(next);
    setAppliedFilters(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBookSuccess = (message: string) => {
    setSuccessMessage(message);
    void loadEvents(appliedFilters);
  };

  const featuredSlides = useMemo(() => {
    const bookable = events.filter(
      (e) => e.availableSeats > 0 && !isEventPast(e.eventDate)
    );
    return bookable.length > 0 ? bookable : events;
  }, [events]);

  const cityCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const event of events) {
      map.set(event.city, (map.get(event.city) ?? 0) + 1);
    }
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
  }, [events]);

  return (
    <div className="pb-16">
      {/* Section 1: Featured Events Slider */}
      {loading ? (
        <section className="bg-ink">
          <div className="mx-auto max-w-[1600px] px-4 pb-14 pt-8 sm:px-8 lg:px-12">
            <div className="ep-skeleton h-[360px] w-full rounded-2xl opacity-20" />
          </div>
        </section>
      ) : featuredSlides.length > 0 ? (
        <FeaturedEventsSlider
          events={featuredSlides}
          onBook={setSelectedEvent}
        />
      ) : (
        <section className="bg-ink text-white">
          <div className="mx-auto max-w-[1600px] px-4 py-14 sm:px-8 lg:px-12">
            <h1 className="text-3xl font-extrabold sm:text-4xl">
              Live experiences across India
            </h1>
            <p className="mt-2 text-sm text-slate-300">
              Explore concerts, conferences, sports, and theatre priced in ₹.
            </p>
          </div>
        </section>
      )}

      <main className="mx-auto max-w-[1600px] px-4 sm:px-8 lg:px-12">
        {/* Search bar overlapping slider bottom edge */}
        <div className="-mt-7 mb-8 relative z-20">
          <SearchFilterBar
            filters={filters}
            onChange={setFilters}
            onSearch={handleSearch}
            onClear={handleClear}
            loading={loading}
          />
        </div>

        {/* Category discovery strip */}
        <div className="mb-8 flex items-center gap-2 overflow-x-auto pb-1">
          {CATEGORY_TABS.map(({ value, label, Icon }) => {
            const active = (appliedFilters.category ?? '') === value;
            return (
              <button
                key={label}
                type="button"
                onClick={() => handleCategoryPick(value)}
                className={`inline-flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition ${
                  active
                    ? 'bg-ink text-white'
                    : 'border border-hairline bg-surface text-ink-muted hover:border-slate-300 hover:text-ink'
                }`}
              >
                <Icon className="h-4 w-4" strokeWidth={1.9} aria-hidden="true" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        {successMessage && (
          <div
            role="status"
            className="mb-6 flex items-center justify-between gap-3 rounded-xl border border-teal-200 bg-teal-50 px-4 py-3 text-sm font-medium text-teal-900"
          >
            <span className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-status-open" aria-hidden="true" />
              {successMessage}
            </span>
            <button
              type="button"
              onClick={() => setSuccessMessage(null)}
              className="rounded p-0.5 text-teal-700 hover:bg-teal-100"
              aria-label="Dismiss notification"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="mb-6 rounded-xl border border-rose-200 bg-marquee-soft px-4 py-3 text-sm text-marquee"
          >
            {error}
          </div>
        )}

        {/* Section heading */}
        <div className="mb-6 flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="text-2xl font-bold text-ink sm:text-[26px]">
              {appliedFilters.city
                ? `Events in ${appliedFilters.city}`
                : 'Upcoming events'}
            </h2>
            {!loading && (
              <p className="mt-0.5 text-sm text-ink-muted">
                {events.length} {events.length === 1 ? 'event' : 'events'}{' '}
                available to browse
              </p>
            )}
          </div>
        </div>

        {/* Loading skeletons / Empty / Poster Grid */}
        {loading ? (
          <div className="grid grid-cols-1 gap-x-6 gap-y-9 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <EventCardSkeleton key={i} />
            ))}
          </div>
        ) : events.length === 0 ? (
          <EmptyState
            title="No events match your criteria"
            description="Try adjusting your search terms, picking another city, or clearing filters."
            action={
              hasActiveFilters(appliedFilters) ? (
                <Button variant="secondary" onClick={handleClear}>
                  Clear filters
                </Button>
              ) : undefined
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-x-6 gap-y-9 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {events.map((event) => (
              <EventCard
                key={event.id}
                event={event}
                onBook={setSelectedEvent}
              />
            ))}
          </div>
        )}

        {/* Explore by city (only shown when unfiltered and multiple cities exist) */}
        {!loading && !hasActiveFilters(appliedFilters) && cityCounts.length > 1 && (
          <section
            ref={citySectionReveal.ref}
            className={`ep-reveal mt-16 border-t border-hairline pt-10 ${
              citySectionReveal.visible ? 'is-visible' : ''
            }`}
          >
            <h2 className="text-xl font-bold text-ink">Explore by city</h2>
            <p className="mt-1 text-sm text-ink-muted">
              Filter live shows happening near you.
            </p>
            <div className="mt-5 flex flex-wrap gap-2.5">
              {cityCounts.map(([city, count]) => (
                <button
                  key={city}
                  type="button"
                  onClick={() => handleCityPick(city)}
                  className="inline-flex items-center gap-2 rounded-lg border border-hairline bg-surface px-4 py-2.5 text-sm font-medium text-ink transition hover:border-marquee/50 hover:text-marquee"
                >
                  <MapPin className="h-3.5 w-3.5 text-marquee" aria-hidden="true" />
                  <span>{city}</span>
                  <span className="rounded-full bg-canvas px-2 py-0.5 text-xs text-ink-muted">
                    {count}
                  </span>
                </button>
              ))}
            </div>
          </section>
        )}
      </main>

      <BookTicketModal
        event={selectedEvent}
        onClose={() => setSelectedEvent(null)}
        onSuccess={handleBookSuccess}
        onConflictRefresh={() => void loadEvents(appliedFilters)}
      />
    </div>
  );
}
