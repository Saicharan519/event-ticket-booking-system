import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Calendar, MapPin, Minus, Plus } from 'lucide-react';
import { bookTicketsApi } from '../../api/bookings.api';
import { ApiError } from '../../api/client';
import type { BookingItem, EventItem } from '../../types';
import {
  formatCurrency,
  formatDateTime,
  stripSoldOutTag,
} from '../../utils/format';
import { Button } from '../common/Button';
import { EventPoster } from '../common/EventPoster';
import { Modal } from '../common/Modal';

interface BookTicketModalProps {
  event: EventItem | null;
  onClose: () => void;
  onSuccess: (message: string) => void;
  onConflictRefresh: () => void;
}

const STAMP_PARTICLES = [
  { x: -34, y: -24, color: '#D84755' },
  { x: 34, y: -22, color: '#0F766E' },
  { x: -42, y: 6, color: '#F59E0B' },
  { x: 42, y: 4, color: '#3B82F6' },
  { x: -20, y: -34, color: '#0F766E' },
  { x: 22, y: -32, color: '#D84755' },
];

export function BookTicketModal({
  event,
  onClose,
  onSuccess,
  onConflictRefresh,
}: BookTicketModalProps) {
  const [tickets, setTickets] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmedBooking, setConfirmedBooking] = useState<BookingItem | null>(
    null
  );

  useEffect(() => {
    setTickets(1);
    setError(null);
    setConfirmedBooking(null);
  }, [event]);

  if (!event) return null;

  const displayTitle = stripSoldOutTag(event.name);
  const lowSeats = event.availableSeats > 0 && event.availableSeats <= 10;
  const unitPrice = Number.parseFloat(event.price);
  const totalPreview =
    Number.isFinite(tickets) && tickets >= 1 ? unitPrice * tickets : 0;

  const handleStep = (delta: number) => {
    setTickets((prev) => {
      const next = prev + delta;
      if (next < 1) return 1;
      if (next > event.availableSeats) return event.availableSeats;
      return next;
    });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!Number.isInteger(tickets) || tickets < 1) {
      setError('Tickets must be a whole number of at least 1.');
      return;
    }
    if (tickets > event.availableSeats) {
      setError(`Only ${event.availableSeats} tickets available.`);
      return;
    }

    setSubmitting(true);
    try {
      const res = await bookTicketsApi(event.id, tickets);
      setConfirmedBooking(res.booking);
      onSuccess(
        `Booked ${res.booking.ticketCount} ticket${
          res.booking.ticketCount > 1 ? 's' : ''
        } for ${displayTitle} (${formatCurrency(res.booking.totalPrice)}).`
      );
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
        if (err.status === 409) {
          onConflictRefresh();
        }
      } else {
        setError('Unable to complete booking. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={Boolean(event)}
      title={confirmedBooking ? 'Booking confirmed' : 'Book tickets'}
      onClose={onClose}
    >
      {confirmedBooking ? (
        <div className="space-y-4">
          <div className="relative flex flex-col items-center overflow-hidden rounded-xl border border-teal-200 bg-status-open-soft px-5 py-6 text-center">
            <div className="relative">
              {STAMP_PARTICLES.map((p, idx) => (
                <motion.span
                  key={idx}
                  initial={{ opacity: 1, x: 0, y: 0, scale: 0 }}
                  animate={{ opacity: 0, x: p.x, y: p.y, scale: 1.15 }}
                  transition={{ duration: 0.65, delay: 0.12 }}
                  className="pointer-events-none absolute left-1/2 top-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full"
                  style={{ backgroundColor: p.color }}
                />
              ))}
              <motion.span
                initial={{ scale: 0.72, rotate: -10 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ type: 'spring', stiffness: 360, damping: 20 }}
                className="flex h-12 w-12 items-center justify-center rounded-full bg-status-open text-white shadow-md"
              >
                <svg
                  viewBox="0 0 24 24"
                  className="h-6 w-6"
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
            <h3 className="mt-3 text-lg font-bold text-ink">
              Tickets booked for {displayTitle}
            </h3>
            <p className="mt-1 text-xs text-ink-muted">
              Booking ID{' '}
              <span className="font-mono font-medium text-ink">
                {confirmedBooking.id}
              </span>
            </p>
          </div>

          <dl className="space-y-2 rounded-xl border border-hairline bg-canvas p-4 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="text-ink-muted">Venue</dt>
              <dd className="text-right font-medium text-ink">
                {event.venue}, {event.city}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-ink-muted">Date and time</dt>
              <dd className="text-right font-medium text-ink">
                {formatDateTime(event.eventDate)}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-ink-muted">Tickets</dt>
              <dd className="font-medium tabular-nums text-ink">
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
            <Link to="/my-bookings" onClick={onClose}>
              <Button variant="secondary">View my bookings</Button>
            </Link>
            <Button onClick={onClose}>Done</Button>
          </div>
        </div>
      ) : (
        <>
          <div className="mb-4 flex gap-3 overflow-hidden rounded-xl border border-hairline bg-canvas p-3">
            <div className="h-20 w-28 shrink-0 overflow-hidden rounded-lg">
              <EventPoster
                posterUrl={event.posterUrl}
                category={event.category}
                title={displayTitle}
              />
            </div>
            <div className="min-w-0 flex-1 space-y-1">
              <p className="truncate font-display text-base font-bold text-ink">
                {displayTitle}
              </p>
              <p className="flex items-center gap-1 truncate text-xs text-ink-muted">
                <MapPin className="h-3 w-3 shrink-0 text-marquee" aria-hidden="true" />
                {event.venue}, {event.city}
              </p>
              <p className="flex items-center gap-1 text-xs text-ink-muted">
                <Calendar className="h-3 w-3 shrink-0" aria-hidden="true" />
                {formatDateTime(event.eventDate)}
              </p>
              <div className="flex items-center justify-between pt-0.5 text-xs">
                <span className="font-bold tabular-nums text-ink">
                  {formatCurrency(event.price)} per ticket
                </span>
                <span
                  className={`font-semibold ${
                    lowSeats ? 'text-status-low' : 'text-status-open'
                  }`}
                >
                  {lowSeats
                    ? `Only ${event.availableSeats} tickets left`
                    : `${event.availableSeats} tickets left`}
                </span>
              </div>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="mb-4 rounded-lg border border-rose-200 bg-marquee-soft px-3.5 py-2.5 text-sm text-marquee"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="book-ticket-count"
                className="mb-1.5 block text-sm font-medium text-ink"
              >
                Number of tickets
              </label>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  aria-label="Decrease tickets"
                  onClick={() => handleStep(-1)}
                  disabled={tickets <= 1}
                >
                  <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                </Button>
                <input
                  id="book-ticket-count"
                  type="number"
                  min={1}
                  max={event.availableSeats}
                  step={1}
                  value={tickets}
                  onChange={(e) => setTickets(Number(e.target.value))}
                  className="block w-24 rounded-lg border border-hairline bg-surface px-3 py-2 text-center text-sm font-bold tabular-nums text-ink focus:border-marquee"
                  required
                />
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  aria-label="Increase tickets"
                  onClick={() => handleStep(1)}
                  disabled={tickets >= event.availableSeats}
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                </Button>
                <span className="ml-2 text-xs text-ink-muted">
                  Up to {event.availableSeats} tickets
                </span>
              </div>
            </div>

            <div className="space-y-1.5 rounded-xl border border-hairline bg-canvas px-4 py-3 text-sm">
              <div className="flex justify-between text-ink-muted">
                <span>
                  {formatCurrency(event.price)} × {tickets || 0} ticket
                  {tickets === 1 ? '' : 's'}
                </span>
                <span className="tabular-nums">
                  {formatCurrency(totalPreview)}
                </span>
              </div>
              <div className="flex items-center justify-between border-t border-hairline pt-2">
                <span className="font-semibold text-ink">Total</span>
                <span className="font-display text-lg font-extrabold tabular-nums text-ink">
                  {formatCurrency(totalPreview)}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 pt-1">
              <Link
                to={`/events/${event.id}`}
                state={{ event }}
                onClick={onClose}
                className="text-xs font-semibold text-marquee hover:text-marquee-hover"
              >
                View event details
              </Link>
              <div className="flex gap-2">
                <Button type="button" variant="secondary" onClick={onClose}>
                  Cancel
                </Button>
                <Button type="submit" loading={submitting}>
                  Confirm booking
                </Button>
              </div>
            </div>
          </form>
        </>
      )}
    </Modal>
  );
}
