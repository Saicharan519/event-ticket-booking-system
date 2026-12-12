import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { cancelBookingApi, getMyBookingsApi } from '../api/bookings.api';
import { ApiError } from '../api/client';
import type { BookingItem } from '../types';
import { formatCurrency, formatDateTime, isEventPast } from '../utils/format';
import { Badge } from '../components/common/Badge';
import { Button } from '../components/common/Button';
import { EmptyState } from '../components/common/EmptyState';
import { Modal } from '../components/common/Modal';
import { Spinner } from '../components/common/Spinner';

export function MyBookingsPage() {
  const [bookings, setBookings] = useState<BookingItem[]>([]);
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

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          My Bookings
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Review your ticket history with locked-in booking prices and cancel
          upcoming bookings before the event starts.
        </p>
      </div>

      {successMessage && (
        <div
          role="status"
          className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
        >
          {successMessage}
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

      {loading ? (
        <Spinner label="Loading your bookings..." />
      ) : bookings.length === 0 ? (
        <EmptyState
          title="No bookings yet"
          description="You haven't booked any tickets yet. Explore upcoming events to reserve your spot."
          action={
            <Link to="/events">
              <Button>Browse Events</Button>
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {bookings.map((booking) => {
            const canCancel =
              booking.status === 'CONFIRMED' &&
              !isEventPast(booking.event.eventDate);

            return (
              <article
                key={booking.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center"
              >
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
                    <span className="font-mono text-xs text-slate-400">
                      {booking.event.eventCode}
                    </span>
                  </div>

                  <h2 className="text-lg font-semibold text-slate-900">
                    {booking.event.name}
                  </h2>

                  <p className="text-sm text-slate-600">
                    {booking.event.venue} ·{' '}
                    {formatDateTime(booking.event.eventDate)}
                  </p>

                  <p className="text-xs text-slate-500">
                    Booked on {formatDateTime(booking.bookedAt)} ·{' '}
                    {booking.ticketCount} ticket
                    {booking.ticketCount > 1 ? 's' : ''} ×{' '}
                    {formatCurrency(booking.unitPriceAtBooking)}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-4 border-t border-slate-100 pt-3 sm:flex-col sm:items-end sm:border-t-0 sm:pt-0">
                  <div className="text-left sm:text-right">
                    <p className="text-xs uppercase tracking-wide text-slate-400">
                      Total paid
                    </p>
                    <p className="text-xl font-bold text-slate-900">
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
