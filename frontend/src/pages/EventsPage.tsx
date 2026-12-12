import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  CalendarDays,
  Drama,
  MapPin,
  Mic2,
  Music2,
  Sparkles,
  Tag,
  Trophy,
  type LucideIcon,
} from 'lucide-react';
import {
  listEventsApi,
  searchEventsApi,
  type EventSearchParams,
} from '../api/events.api';
import { ApiError } from '../api/client';
import { useCity } from '../context/CityContext';
import { useToast } from '../context/ToastContext';
import { EASE_MARQUEE } from '../lib/motion';
import { type EventCategory, type EventItem } from '../types';
import { isEventPast, isThisWeekend } from '../utils/format';
import { CategoryChip } from '../components/events/CategoryChip';
import { EventCard } from '../components/events/EventCard';
import { EventCardSkeleton } from '../components/common/Skeleton';
import { FeaturedEventsSlider } from '../components/events/FeaturedEventsSlider';
import { SearchFilterBar } from '../components/events/SearchFilterBar';
import { BookTicketModal } from '../components/events/BookTicketModal';
import { EmptyState } from '../components/common/EmptyState';
import { Button } from '../components/common/Button';

type QuickFilter = 'all' | 'weekend' | 'under999';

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

const QUICK_CHIPS: Array<{ value: QuickFilter; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'weekend', label: 'This Weekend' },
  { value: 'under999', label: 'Under ₹999' },
];

function hasActiveFilters(filters: EventSearchParams): boolean {
  return Object.values(filters).some((v) => Boolean(v && v.trim()));
}

export function EventsPage() {
  const { selectedCity, setSelectedCity } = useCity();
  const { showToast } = useToast();
  const [searchParams] = useSearchParams();
  const initialCategory = (searchParams.get('category') ?? '') as
    | EventCategory
    | '';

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
  const [quickFilter, setQuickFilter] = useState<QuickFilter>('all');
  const [activeFeaturedId, setActiveFeaturedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);

  const isFirstCitySync = useRef(true);
  const debounceTimer = useRef<number | null>(null);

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

  // Debounced search on name typing
  const handleFilterChange = (next: EventSearchParams) => {
    const nameChanged = next.name !== filters.name;
    setFilters(next);
    if (nameChanged) {
      if (debounceTimer.current) window.clearTimeout(debounceTimer.current);
      debounceTimer.current = window.setTimeout(() => {
        setAppliedFilters(next);
      }, 300);
    }
  };

  useEffect(() => {
    return () => {
      if (debounceTimer.current) window.clearTimeout(debounceTimer.current);
    };
  }, []);

  const handleSearch = () => {
    if (debounceTimer.current) window.clearTimeout(debounceTimer.current);
    setSelectedCity(filters.city ?? '');
    setAppliedFilters({ ...filters });
  };

  const handleClear = () => {
    if (debounceTimer.current) window.clearTimeout(debounceTimer.current);
    setSelectedCity('');
    setQuickFilter('all');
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
    showToast(message, 'success');
    void loadEvents(appliedFilters);
  };

  const featuredSlides = useMemo(() => {
    const bookable = events.filter(
      (e) => e.availableSeats > 0 && !isEventPast(e.eventDate)
    );
    return bookable.length > 0 ? bookable : events;
  }, [events]);

  const visibleEvents = useMemo(() => {
    let list = events;
    if (quickFilter === 'weekend') {
      list = list.filter((e) => isThisWeekend(e.eventDate));
    } else if (quickFilter === 'under999') {
      list = list.filter((e) => Number.parseFloat(e.price) <= 999);
    }
    if (
      !hasActiveFilters(appliedFilters) &&
      quickFilter === 'all' &&
      activeFeaturedId &&
      list.length > 1
    ) {
      const idx = list.findIndex((e) => e.id === activeFeaturedId);
      if (idx === 0) {
        return [...list.slice(1), list[0]];
      }
    }
    return list;
  }, [events, quickFilter, appliedFilters, activeFeaturedId]);

  const cityCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const event of events) {
      map.set(event.city, (map.get(event.city) ?? 0) + 1);
    }
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
  }, [events]);

  return (
    <div className="pb-16">
      {/* Section 1: Cinematic Featured Hero Carousel */}
      {loading && events.length === 0 ? (
        <section className="bg-ink">
          <div className="mx-auto max-w-[1600px] px-4 pb-10 pt-6 sm:px-8 lg:px-12 lg:pb-12 lg:pt-8">
            <div className="ep-skeleton h-[340px] w-full rounded-hero opacity-20" />
          </div>
        </section>
      ) : featuredSlides.length > 0 ? (
        <FeaturedEventsSlider
          events={featuredSlides}
          onBook={setSelectedEvent}
          onActiveChange={setActiveFeaturedId}
        />
      ) : (
        <section className="bg-ink text-white">
          <div className="mx-auto max-w-[1600px] px-4 py-12 sm:px-8 lg:px-12">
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
        {/* Sticky glassmorphic Filter Bar */}
        <div className="sticky top-[72px] z-30 -mt-6 mb-7">
          <SearchFilterBar
            filters={filters}
            onChange={handleFilterChange}
            onSearch={handleSearch}
            onClear={handleClear}
            loading={loading}
          />
        </div>

        {/* Animated Category Chips + Quick Filters */}
        <div className="mb-7 flex flex-wrap items-center justify-between gap-3">
          <div
            role="group"
            aria-label="Filter by category"
            className="flex items-center gap-2 overflow-x-auto pb-1"
          >
            {CATEGORY_TABS.map(({ value, label, Icon }) => (
              <CategoryChip
                key={label}
                label={label}
                Icon={Icon}
                active={(appliedFilters.category ?? '') === value}
                layoutGroupId="ep-category-pill"
                onClick={() => handleCategoryPick(value)}
              />
            ))}
          </div>

          <div
            role="group"
            aria-label="Quick filters"
            className="flex items-center gap-1.5"
          >
            {QUICK_CHIPS.map(({ value, label }) => {
              const active = quickFilter === value;
              return (
                <button
                  key={value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setQuickFilter(value)}
                  className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                    active
                      ? 'bg-marquee-soft text-marquee ring-1 ring-marquee/25'
                      : 'border border-hairline bg-surface text-ink-muted hover:border-slate-300 hover:text-ink'
                  }`}
                >
                  {value === 'under999' && (
                    <Tag className="h-3 w-3" aria-hidden="true" />
                  )}
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-6 rounded-xl border border-rose-200 bg-marquee-soft px-4 py-3 text-sm text-marquee"
          >
            {error}
          </div>
        )}

        {/* Section heading with animated result count */}
        <div className="mb-6 flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="text-2xl font-bold text-ink sm:text-[26px]">
              {appliedFilters.city
                ? `Events in ${appliedFilters.city}`
                : 'Upcoming events'}
            </h2>
            {!loading && (
              <AnimatePresence mode="wait">
                <motion.p
                  key={`${visibleEvents.length}-${appliedFilters.city}-${appliedFilters.category}-${quickFilter}`}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.2, ease: EASE_MARQUEE }}
                  className="mt-0.5 text-sm text-ink-muted"
                >
                  {visibleEvents.length}{' '}
                  {visibleEvents.length === 1 ? 'event' : 'events'} available to
                  browse
                </motion.p>
              </AnimatePresence>
            )}
          </div>
        </div>

        {/* Loading skeletons / Animated Empty / 1-2-3-4 Poster Grid */}
        {loading ? (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <EventCardSkeleton key={i} />
            ))}
          </div>
        ) : visibleEvents.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.25, ease: EASE_MARQUEE }}
          >
            <EmptyState
              title="No events match your criteria"
              description="Try adjusting your search terms, picking another city, or clearing filters."
              action={
                hasActiveFilters(appliedFilters) || quickFilter !== 'all' ? (
                  <Button variant="secondary" onClick={handleClear}>
                    Clear filters
                  </Button>
                ) : undefined
              }
            />
          </motion.div>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {visibleEvents.map((event, index) => (
              <EventCard
                key={event.id}
                event={event}
                index={index}
                onBook={setSelectedEvent}
              />
            ))}
          </div>
        )}

        {/* Explore by city */}
        {!loading &&
          !hasActiveFilters(appliedFilters) &&
          quickFilter === 'all' &&
          cityCounts.length > 1 && (
            <section className="mt-16 border-t border-hairline pt-10">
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
                    className="inline-flex items-center gap-2 rounded-lg border border-hairline bg-surface px-4 py-2.5 text-sm font-medium text-ink shadow-sm transition hover:border-marquee/40 hover:text-marquee hover:shadow-card"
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
