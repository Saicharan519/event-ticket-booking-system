import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  Calendar,
  ChevronRight,
  MapPin,
  ShieldCheck,
  Ticket,
} from 'lucide-react';
import { listEventsApi } from '../api/events.api';
import { bookTicketsApi } from '../api/bookings.api';
import { ApiError } from '../api/client';
import { useToast } from '../context/ToastContext';
import type { BookingItem, EventItem } from '../types';
import {
  formatCurrency,
  formatDateTime,
  isEventPast,
  stripSoldOutTag,
} from '../utils/format';
import { Badge } from '../components/common/Badge';
import { Button } from '../components/common/Button';
import { EventPoster } from '../components/common/EventPoster';
import { EmptyState } from '../components/common/EmptyState';
import { Modal } from '../components/common/Modal';
import { Skeleton } from '../components/common/Skeleton';
import { SeatGrid } from '../components/events/SeatGrid';
import { BookingSummary } from '../components/events/BookingSummary';

const STAMP_PARTICLES = [
  { x: -38, y: -28, color: '#E53E4A' },
  { x: 38, y: -26, color: '#0F766E' },
  { x: -46, y: 4, color: '#F59E0B' },
  { x: 46, y: 6, color: '#3B82F6' },
  { x: -24, y: -38, color: '#0F766E' },
  { x: 26, y: -36, color: '#E53E4A' },
];

export function EventDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const { showToast } = useToast();
  const stateEvent =
    (location.state as { event?: EventItem } | null)?.event ?? null;

  const [event, setEvent] = useState<EventItem | null>(stateEvent);
  const [loading, setLoading] = useState(!stateEvent);
  const [error, setError] = useState<string | null>(null);
  const [selectedSeats, setSelectedSeats] = useState<string[]>(['A1']);
  const [submitting, setSubmitting] = useState(false);
  const [confirmedBooking, setConfirmedBooking] = useState<BookingItem | null>(
    null
  );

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
      } else if (found.availableSeats === 0) {
        setSelectedSeats([]);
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

  const handleToggleSeat = (seatId: string) => {
    setSelectedSeats((prev) =>
      prev.includes(seatId)
        ? prev.filter((s) => s !== seatId)
        : [...prev, seatId]
    );
  };

  const handleConfirmBooking = async () => {
    if (!event || selectedSeats.length < 1) return;
    setSubmitting(true);
    try {
      const res = await bookTicketsApi(event.id, selectedSeats.length);
      setConfirmedBooking(res.booking);
      showToast(
        `Confirmed ${res.booking.ticketCount} ticket${
          res.booking.ticketCount > 1 ? 's' : ''
        } for ${stripSoldOutTag(event.name)}!`,
        'success'
      );
      setSelectedSeats([]);
      void fetchEvent();
    } catch (err) {
      if (err instanceof ApiError) {
        showToast(err.message, 'error');
        if (err.status === 409) {
          void fetchEvent();
        }
      } else {
        showToast('Unable to complete booking. Please try again.', 'error');
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <main className="mx-auto max-w-[1440px] px-4 py-10 sm:px-8 lg:px-12">
        <Skeleton className="mb-5 h-5 w-48" />
        <Skeleton className="h-72 w-full rounded-hero" />
        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-8">
            <Skeleton className="h-44 rounded-card" />
            <Skeleton className="h-64 rounded-card" />
          </div>
          <Skeleton className="h-80 rounded-card lg:col-span-4" />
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
  const displayTitle = stripSoldOutTag(event.name);

  return (
    <main className="mx-auto max-w-[1440px] px-4 py-8 sm:px-8 lg:px-12">
      {/* Breadcrumb navigation */}
      <nav
        aria-label="Breadcrumb"
        className="mb-5 flex flex-wrap items-center gap-2 text-sm text-ink-muted"
      >
        <Link
          to="/events"
          className="inline-flex items-center gap-1.5 font-medium transition hover:text-ink"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Events</span>
        </Link>
        <ChevronRight className="h-3.5 w-3.5 text-ink-subtle" aria-hidden="true" />
        <span className="truncate font-medium text-ink">{displayTitle}</span>
      </nav>

      {/* Cinematic Banner */}
      <div className="relative overflow-hidden rounded-hero border border-hairline bg-ink shadow-card">
        <div className="aspect-[16/9] max-h-[420px] w-full sm:aspect-[21/9]">
          <EventPoster
            posterUrl={event.posterUrl}
            category={event.category}
            title={displayTitle}
          />
        </div>
        <div className="absolute inset-0 bg-gradient-to-t from-ink/90 via-ink/35 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 p-6 text-white sm:p-8 lg:p-10">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="accent">
              {event.category.charAt(0) + event.category.slice(1).toLowerCase()}
            </Badge>
            {soldOut && <Badge tone="dark">Sold out</Badge>}
            {!soldOut && event.availableSeats <= 10 && (
              <Badge tone="low" pulse>
                Selling fast
              </Badge>
            )}
          </div>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl lg:text-5xl">
            {displayTitle}
          </h1>
          <p className="mt-2.5 flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-slate-200">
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

      {/* Main content + Sticky checkout summary */}
      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          {/* Interactive Seat Selection */}
          <section className="rounded-card border border-hairline bg-surface p-6 shadow-card">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-xl font-bold text-ink">Select your seats</h2>
                <p className="mt-0.5 text-sm text-ink-muted">
                  Tap seats below to pick how many tickets to reserve.
                </p>
              </div>
              {selectedSeats.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSelectedSeats([])}
                  className="text-xs font-semibold text-marquee hover:text-marquee-hover"
                >
                  Clear selection
                </button>
              )}
            </div>

            <SeatGrid
              availableSeats={event.availableSeats}
              selectedSeats={selectedSeats}
              onToggleSeat={handleToggleSeat}
              disabled={soldOut || started}
            />
          </section>

          {/* Event Info */}
          <section className="rounded-card border border-hairline bg-surface p-6 shadow-card">
            <h2 className="text-xl font-bold text-ink">About this event</h2>
            <dl className="mt-4 grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
              <div className="rounded-xl bg-canvas p-3.5">
                <dt className="text-xs text-ink-muted">Venue</dt>
                <dd className="mt-1 font-semibold text-ink">{event.venue}</dd>
              </div>
              <div className="rounded-xl bg-canvas p-3.5">
                <dt className="text-xs text-ink-muted">City &amp; State</dt>
                <dd className="mt-1 font-semibold text-ink">
                  {event.city}, {event.state}
                </dd>
              </div>
              <div className="rounded-xl bg-canvas p-3.5">
                <dt className="text-xs text-ink-muted">Date &amp; time</dt>
                <dd className="mt-1 font-semibold text-ink">
                  {formatDateTime(event.eventDate)}
                </dd>
              </div>
              <div className="rounded-xl bg-canvas p-3.5">
                <dt className="text-xs text-ink-muted">Event reference</dt>
                <dd className="mt-1 font-semibold text-ink">{event.eventCode}</dd>
              </div>
            </dl>
          </section>

          {/* Booking guarantees */}
          <section className="rounded-card border border-hairline bg-surface p-6 shadow-card">
            <h2 className="text-lg font-bold text-ink">Booking guarantees</h2>
            <ul className="mt-3 space-y-2.5 text-sm text-ink-muted">
              <li className="flex items-start gap-2.5">
                <ShieldCheck
                  className="mt-0.5 h-4 w-4 shrink-0 text-status-open"
                  aria-hidden="true"
                />
                <span>
                  Seats are reserved the moment you confirm—simultaneous
                  bookings can never oversell available inventory.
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
          <BookingSummary
            unitPrice={event.price}
            availableSeats={event.availableSeats}
            selectedSeats={selectedSeats}
            ticketCount={selectedSeats.length}
            soldOut={soldOut}
            started={started}
            loading={submitting}
            onConfirm={() => void handleConfirmBooking()}
          />
        </aside>
      </div>

      {/* Confirmation Modal with checkmark draw + ticket stamp burst */}
      <Modal
        open={Boolean(confirmedBooking)}
        title="Booking confirmed"
        onClose={() => setConfirmedBooking(null)}
      >
        {confirmedBooking && (
          <div className="space-y-4">
            <div className="relative flex flex-col items-center overflow-hidden rounded-xl border border-teal-200 bg-status-open-soft px-5 py-7 text-center">
              <div className="relative">
                {STAMP_PARTICLES.map((p, idx) => (
                  <motion.span
                    key={idx}
                    initial={{ opacity: 1, x: 0, y: 0, scale: 0 }}
                    animate={{ opacity: 0, x: p.x, y: p.y, scale: 1.2 }}
                    transition={{ duration: 0.65, delay: 0.12 }}
                    className="pointer-events-none absolute left-1/2 top-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full"
                    style={{ backgroundColor: p.color }}
                  />
                ))}
                <motion.span
                  initial={{ scale: 0.7, rotate: -10 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ type: 'spring', stiffness: 360, damping: 20 }}
                  className="flex h-14 w-14 items-center justify-center rounded-full bg-status-open text-white shadow-md"
                >
                  <svg
                    viewBox="0 0 24 24"
                    className="h-7 w-7"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path className="ep-check-stroke" d="M5 13l4 4L19 7" />
                  </svg>
                </motion.span>
              </div>
              <h3 className="mt-4 text-lg font-bold text-ink">
                You&apos;re going to {displayTitle}
              </h3>
              <p className="mt-1 text-xs text-ink-muted">
                Booking ID{' '}
                <span className="font-mono font-semibold text-ink">
                  {confirmedBooking.id}
                </span>
              </p>
            </div>

            <dl className="space-y-2 rounded-xl border border-hairline bg-canvas p-4 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-ink-muted">Tickets</dt>
                <dd className="font-semibold tabular-nums text-ink">
                  {confirmedBooking.ticketCount} ×{' '}
                  {formatCurrency(confirmedBooking.unitPriceAtBooking)}
                </dd>
              </div>
              <div className="flex justify-between border-t border-hairline pt-2.5 text-base font-bold text-ink">
                <dt>Total paid</dt>
                <dd className="font-display tabular-nums text-marquee">
                  {formatCurrency(confirmedBooking.totalPrice)}
                </dd>
              </div>
            </dl>

            <div className="flex justify-end gap-2 pt-1">
              <Link to="/my-bookings" onClick={() => setConfirmedBooking(null)}>
                <Button variant="secondary">View ticket wallet</Button>
              </Link>
              <Button onClick={() => setConfirmedBooking(null)}>Done</Button>
            </div>
          </div>
        )}
      </Modal>
    </main>
  );
}
