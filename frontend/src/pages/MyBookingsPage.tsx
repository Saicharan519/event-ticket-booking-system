import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { cancelBookingApi, getMyBookingsApi } from '../api/bookings.api';
import { ApiError } from '../api/client';
import type { BookingItem } from '../types';
import { formatCurrency, formatDateTime, isEventPast } from '../utils/format';
import { Badge } from '../components/common/Badge';
import { Button } from '../components/common/Button';
import { EmptyState } from '../components/common/EmptyState';
import { EventPoster } from '../components/common/EventPoster';
import { Modal } from '../components/common/Modal';
import { Spinner } from '../components/common/Spinner';

type BookingTab = 'ALL' | 'UPCOMING' | 'CANCELLED';

export function MyBookingsPage() {
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [activeTab, setActiveTab] = useState<BookingTab>('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [cancellingBooking, setCancellingBooking] =
    useState<BookingItem | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const loadBookings = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await getMyBookingsApi();
      setBookings(response.bookings);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Failed to load your bookings.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadBookings();
  }, [loadBookings]);

  const handleConfirmCancel = async () => {
    if (!cancellingBooking) return;
    setSubmitting(true);
    setError(null);
    setSuccessMessage(null);
    try {
      await cancelBookingApi(cancellingBooking.id);
      setSuccessMessage(
        `Booking cancelled for "${cancellingBooking.event.name}". Tickets have been returned to available seats.`
      );
      setCancellingBooking(null);
      await loadBookings();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Unable to cancel booking. Please try again.'
      );
      setCancellingBooking(null);
    } finally {
      setSubmitting(false);
    }
  };

  const filteredBookings = bookings.filter((b) => {
    if (activeTab === 'CANCELLED') return b.status === 'CANCELLED';
    if (activeTab === 'UPCOMING') {
      return b.status === 'CONFIRMED' && !isEventPast(b.event.eventDate);
    }
    return true;
  });

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            My Bookings
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Your ticket history with locked-in INR booking prices.
          </p>
        </div>

        <div className="flex gap-1.5 rounded-xl bg-white p-1 shadow-sm ring-1 ring-slate-200">
          {(
            [
              ['ALL', 'All'],
              ['UPCOMING', 'Upcoming'],
              ['CANCELLED', 'Cancelled'],
            ] as const
          ).map(([tab, label]) => (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                activeTab === tab
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {successMessage && (
        <div
          role="status"
          className="mb-5 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800"
        >
          {successMessage}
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

      {loading ? (
        <Spinner label="Loading your bookings..." />
      ) : filteredBookings.length === 0 ? (
        <EmptyState
          title={
            activeTab === 'ALL'
              ? 'No bookings yet'
              : `No ${activeTab.toLowerCase()} bookings`
          }
          description="Explore upcoming live events across India to reserve your seats."
          action={
            <Link to="/events">
              <Button>Browse Events</Button>
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {filteredBookings.map((booking) => {
            const canCancel =
              booking.status === 'CONFIRMED' &&
              !isEventPast(booking.event.eventDate);

            return (
              <article
                key={booking.id}
                className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:shadow-md sm:flex-row"
              >
                <div className="h-32 w-full shrink-0 sm:h-auto sm:w-40">
                  <EventPoster
                    posterUrl={booking.event.posterUrl}
                    category={booking.event.category}
                    title={booking.event.name}
                  />
                </div>

                <div className="flex flex-1 flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge
                        tone={
                          booking.status === 'CONFIRMED' ? 'emerald' : 'slate'
                        }
                      >
                        {booking.status}
                      </Badge>
                      <Badge tone="indigo">{booking.event.category}</Badge>
                      {booking.event.deletedAt && (
                        <Badge tone="amber">Event removed</Badge>
                      )}
                      <span className="font-mono text-[11px] text-slate-400">
                        {booking.event.eventCode}
                      </span>
                    </div>

                    <h2 className="text-lg font-bold text-slate-900">
                      {booking.event.name}
                    </h2>

                    <p className="text-sm text-slate-600">
                      {booking.event.venue} · {booking.event.city},{' '}
                      {booking.event.state}
                    </p>

                    <p className="text-xs text-slate-500">
                      {formatDateTime(booking.event.eventDate)} ·{' '}
                      {booking.ticketCount} ticket
                      {booking.ticketCount > 1 ? 's' : ''} ×{' '}
                      {formatCurrency(booking.unitPriceAtBooking)}
                    </p>
                  </div>

                  <div className="ticket-divider flex items-center justify-between gap-4 border-t border-slate-100 pt-3 sm:min-w-[160px] sm:flex-col sm:items-end sm:border-t-0 sm:pl-5 sm:pt-0">
                    <div className="text-left sm:text-right">
                      <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                        Total paid
                      </p>
                      <p className="font-display text-xl font-extrabold tabular-nums text-slate-900">
                        {formatCurrency(booking.totalPrice)}
                      </p>
                    </div>

                    {canCancel && (
                      <Button
                        variant="danger"
                        size="sm"
                        onClick={() => setCancellingBooking(booking)}
                      >
                        Cancel Booking
                      </Button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <Modal
        open={Boolean(cancellingBooking)}
        title="Confirm Cancellation"
        onClose={() => setCancellingBooking(null)}
      >
        {cancellingBooking && (
          <div className="space-y-4">
            <p className="text-sm text-slate-600">
              Are you sure you want to cancel your booking for{' '}
              <span className="font-semibold text-slate-900">
                {cancellingBooking.event.name}
              </span>{' '}
              ({cancellingBooking.ticketCount} ticket
              {cancellingBooking.ticketCount > 1 ? 's' : ''})? This cannot be
              undone.
            </p>
            <div className="flex justify-end gap-2">
              <Button
                variant="secondary"
                onClick={() => setCancellingBooking(null)}
              >
                Keep booking
              </Button>
              <Button
                variant="danger"
                loading={submitting}
                onClick={() => void handleConfirmCancel()}
              >
                Yes, cancel booking
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </main>
  );
}
