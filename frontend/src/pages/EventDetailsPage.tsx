import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  MapPin,
  ShieldCheck,
  Ticket,
  Users,
} from 'lucide-react';
import { listEventsApi } from '../api/events.api';
import { ApiError } from '../api/client';
import type { EventItem } from '../types';
import { formatCurrency, formatDateTime, isEventPast } from '../utils/format';
import { Button } from '../components/common/Button';
import { EventPoster } from '../components/common/EventPoster';
import { EmptyState } from '../components/common/EmptyState';
import { BookTicketModal } from '../components/events/BookTicketModal';

export function EventDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const stateEvent = (location.state as { event?: EventItem } | null)?.event ?? null;

  const [event, setEvent] = useState<EventItem | null>(stateEvent);
  const [loading, setLoading] = useState(!stateEvent);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  const fetchEvent = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const response = await listEventsApi();
      const found = response.events.find((item) => item.id === id) ?? null;
      setEvent(found);
      if (!found) {
        setError('This event could not be found or is no longer upcoming.');
      }
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Unable to load event details.'
      );
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void fetchEvent();
  }, [fetchEvent]);

  if (loading) {
    return (
      <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <div className="ep-skeleton h-72 w-full rounded-xl" />
        <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-3">
          <div className="space-y-3 md:col-span-2">
            <div className="ep-skeleton h-8 w-3/4 rounded" />
            <div className="ep-skeleton h-4 w-1/2 rounded" />
          </div>
          <div className="ep-skeleton h-44 rounded-xl" />
        </div>
      </main>
    );
  }

  if (error || !event) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <EmptyState
          title="Event unavailable"
          description={error ?? 'This event may have ended or been removed.'}
          action={
            <Link to="/events">
              <Button variant="secondary">Back to events</Button>
            </Link>
          }
        />
      </main>
    );
  }

  const soldOut = event.availableSeats === 0;
  const started = isEventPast(event.eventDate);
  const lowSeats = !soldOut && event.availableSeats <= 10;

  return (
    <main className="mx-auto max-w-[1440px] px-4 py-8 sm:px-8 lg:px-12">
      <Link
        to="/events"
        className="mb-5 inline-flex items-center gap-1.5 text-sm font-medium text-ink-muted transition hover:text-ink"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        <span>Back to all events</span>
      </Link>

      {/* Cinematic Banner */}
      <div className="relative overflow-hidden rounded-xl border border-hairline bg-ink">
        <div className="aspect-[21/9] w-full">
          <EventPoster
            posterUrl={event.posterUrl}
            category={event.category}
            title={event.name}
          />
        </div>
        <div className="absolute inset-0 bg-gradient-to-t from-ink/90 via-ink/30 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 p-6 text-white sm:p-8">
          <span className="inline-flex rounded-full bg-surface/15 px-3 py-1 text-xs font-medium backdrop-blur-sm">
            {event.category.charAt(0) + event.category.slice(1).toLowerCase()}
          </span>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">
            {event.name}
          </h1>
          <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-200">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-4 w-4 text-marquee" aria-hidden="true" />
              {event.venue}, {event.city}, {event.state}, {event.country}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="h-4 w-4" aria-hidden="true" />
              {formatDateTime(event.eventDate)}
            </span>
          </p>
        </div>
      </div>

      {/* Details + Sticky Booking Card */}
      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          <section className="rounded-xl border border-hairline bg-surface p-6">
            <h2 className="text-xl font-bold text-ink">Event details</h2>
            <dl className="mt-4 grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
              <div className="rounded-lg bg-canvas p-3.5">
                <dt className="text-xs text-ink-muted">Venue</dt>
                <dd className="mt-1 font-semibold text-ink">{event.venue}</dd>
              </div>
              <div className="rounded-lg bg-canvas p-3.5">
                <dt className="text-xs text-ink-muted">City &amp; State</dt>
                <dd className="mt-1 font-semibold text-ink">
                  {event.city}, {event.state}
                </dd>
              </div>
              <div className="rounded-lg bg-canvas p-3.5">
                <dt className="text-xs text-ink-muted">Starts</dt>
                <dd className="mt-1 font-semibold text-ink">
                  {formatDateTime(event.eventDate)}
                </dd>
              </div>
              <div className="rounded-lg bg-canvas p-3.5">
                <dt className="text-xs text-ink-muted">Event reference</dt>
                <dd className="mt-1 font-semibold text-ink">{event.eventCode}</dd>
              </div>
            </dl>
          </section>

          <section className="rounded-xl border border-hairline bg-surface p-6">
            <h2 className="text-lg font-bold text-ink">Booking guarantees</h2>
            <ul className="mt-3 space-y-2.5 text-sm text-ink-muted">
              <li className="flex items-start gap-2.5">
                <ShieldCheck
                  className="mt-0.5 h-4 w-4 shrink-0 text-status-open"
                  aria-hidden="true"
                />
                <span>
                  Seats are reserved atomically—concurrent bookings can never
                  oversell available inventory.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <Ticket
                  className="mt-0.5 h-4 w-4 shrink-0 text-status-open"
                  aria-hidden="true"
                />
                <span>
                  Your ₹ ticket price is locked permanently at the moment of
                  booking, even if event pricing changes later.
                </span>
              </li>
            </ul>
          </section>
        </div>

        <aside className="lg:col-span-4">
          <div className="sticky top-24 rounded-xl border border-hairline bg-surface p-6 shadow-sm">
            <p className="text-xs font-medium text-ink-muted">Ticket price</p>
            <p className="mt-1 font-display text-3xl font-extrabold tabular-nums text-ink">
              {formatCurrency(event.price)}
            </p>

            <div className="mt-4 flex items-center gap-2 text-sm">
              <Users className="h-4 w-4 text-ink-muted" aria-hidden="true" />
              <span
                className={`font-semibold ${
                  soldOut
                    ? 'text-status-closed'
                    : lowSeats
                      ? 'text-status-low'
                      : 'text-status-open'
                }`}
              >
                {soldOut
                  ? 'Sold out'
                  : lowSeats
                    ? `Only ${event.availableSeats} seats left`
                    : `${event.availableSeats} seats available`}
              </span>
            </div>

            <Button
              size="lg"
              className="mt-6 w-full"
              disabled={soldOut || started}
              onClick={() => setModalOpen(true)}
            >
              {started
                ? 'Event started'
                : soldOut
                  ? 'Sold out'
                  : 'Book tickets'}
            </Button>
          </div>
        </aside>
      </div>

      <BookTicketModal
        event={modalOpen ? event : null}
        onClose={() => setModalOpen(false)}
        onSuccess={() => void fetchEvent()}
        onConflictRefresh={() => void fetchEvent()}
      />
    </main>
  );
}
