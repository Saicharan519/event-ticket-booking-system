import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { bookTicketsApi } from '../../api/bookings.api';
import { ApiError } from '../../api/client';
import type { BookingItem, EventItem } from '../../types';
import { formatCurrency, formatDateTime } from '../../utils/format';
import { Button } from '../common/Button';
import { EventPoster } from '../common/EventPoster';
import { Modal } from '../common/Modal';

interface BookTicketModalProps {
  event: EventItem | null;
  onClose: () => void;
  onSuccess: (message: string) => void;
  onConflictRefresh: () => void;
}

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
      setError(`Only ${event.availableSeats} seats available.`);
      return;
    }

    setSubmitting(true);
    try {
      const res = await bookTicketsApi(event.id, tickets);
      setConfirmedBooking(res.booking);
      onSuccess(
        `Booked ${res.booking.ticketCount} ticket${
          res.booking.ticketCount > 1 ? 's' : ''
        } for ${event.name} (${formatCurrency(res.booking.totalPrice)}).`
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
      title={confirmedBooking ? 'Booking Confirmed' : 'Book Tickets'}
      onClose={onClose}
    >
      {confirmedBooking ? (
        <div className="space-y-4">
          <div className="flex flex-col items-center rounded-2xl bg-emerald-50 px-5 py-6 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-600 text-xl text-white shadow-sm">
              ✓
            </span>
            <h3 className="mt-3 text-lg font-bold text-slate-900">
              You&apos;re going to {event.name}!
            </h3>
            <p className="mt-1 text-xs text-slate-600">
              Booking ID:{' '}
              <span className="font-mono font-medium text-slate-800">
                {confirmedBooking.id}
              </span>
            </p>
          </div>

          <dl className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm">
            <div className="flex justify-between">
              <dt className="text-slate-500">Venue</dt>
              <dd className="font-medium text-slate-900">
                {event.venue}, {event.city}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Date &amp; time</dt>
              <dd className="font-medium text-slate-900">
                {formatDateTime(event.eventDate)}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Tickets</dt>
              <dd className="font-medium text-slate-900">
                {confirmedBooking.ticketCount} ×{' '}
                {formatCurrency(confirmedBooking.unitPriceAtBooking)}
              </dd>
            </div>
            <div className="flex justify-between border-t border-slate-200 pt-2 text-base font-bold text-slate-900">
              <dt>Total paid</dt>
              <dd className="tabular-nums text-rose-600">
                {formatCurrency(confirmedBooking.totalPrice)}
              </dd>
            </div>
          </dl>

          <div className="flex justify-end gap-2 pt-1">
            <Link to="/my-bookings" onClick={onClose}>
              <Button variant="secondary">View My Bookings</Button>
            </Link>
            <Button onClick={onClose}>Done</Button>
          </div>
        </div>
      ) : (
        <>
          <div className="mb-4 flex gap-3 overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 p-3">
            <div className="h-20 w-28 shrink-0 overflow-hidden rounded-xl">
              <EventPoster
                posterUrl={event.posterUrl}
                category={event.category}
                title={event.name}
              />
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate font-bold text-slate-900">{event.name}</p>
              <p className="truncate text-xs text-slate-600">
                {event.venue} · {event.city}, {event.state}
              </p>
              <p className="mt-0.5 text-xs text-slate-500">
                {formatDateTime(event.eventDate)}
              </p>
              <div className="mt-1.5 flex items-center justify-between text-xs">
                <span className="font-bold text-slate-900">
                  {formatCurrency(event.price)} / ticket
                </span>
                <span className="font-medium text-emerald-700">
                  {event.availableSeats} left
                </span>
              </div>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="book-ticket-count"
                className="mb-1.5 block text-sm font-medium text-slate-700"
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
                  −
                </Button>
                <input
                  id="book-ticket-count"
                  type="number"
                  min={1}
                  max={event.availableSeats}
                  step={1}
                  value={tickets}
                  onChange={(e) => setTickets(Number(e.target.value))}
                  className="block w-24 rounded-xl border border-slate-300 px-3 py-2 text-center text-sm font-bold tabular-nums shadow-sm focus:border-rose-500 focus:outline-none focus:ring-2 focus:ring-rose-200"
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
                  +
                </Button>
                <span className="ml-2 text-xs text-slate-500">
                  Max {event.availableSeats}
                </span>
              </div>
            </div>

            <div className="space-y-1.5 rounded-2xl border border-rose-100 bg-rose-50/70 px-4 py-3 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>
                  {formatCurrency(event.price)} × {tickets || 0} ticket
                  {tickets === 1 ? '' : 's'}
                </span>
                <span className="tabular-nums">
                  {formatCurrency(totalPreview)}
                </span>
              </div>
              <div className="flex items-center justify-between border-t border-rose-200/70 pt-2">
                <span className="font-semibold text-slate-900">
                  Estimated total
                </span>
                <span className="font-display text-lg font-extrabold tabular-nums text-rose-700">
                  {formatCurrency(totalPreview)}
                </span>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <Button type="button" variant="secondary" onClick={onClose}>
                Cancel
              </Button>
              <Button type="submit" loading={submitting}>
                Confirm booking
              </Button>
            </div>
          </form>
        </>
      )}
    </Modal>
  );
}
