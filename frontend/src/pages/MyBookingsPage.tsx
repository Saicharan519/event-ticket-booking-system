import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, CheckCircle2, MapPin, Ticket } from 'lucide-react';
import { cancelBookingApi, getMyBookingsApi } from '../api/bookings.api';
import { ApiError } from '../api/client';
import type { BookingItem } from '../types';
import { formatCurrency, formatDateTime, isEventPast } from '../utils/format';
import { Button } from '../components/common/Button';
import { EmptyState } from '../components/common/EmptyState';
import { EventPoster } from '../components/common/EventPoster';
import { Modal } from '../components/common/Modal';

type BookingTab = 'ALL' | 'UPCOMING' | 'CANCELLED';

function BookingSkeleton() {
  return (
    <div className="flex flex-col overflow-hidden rounded-xl border border-hairline bg-surface sm:flex-row" aria-hidden="true">
      <div className="ep-skeleton h-28 w-full sm:h-auto sm:w-40" />
      <div className="flex flex-1 flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
        <div className="space-y-2">
          <div className="ep-skeleton h-4 w-24 rounded-full" />
          <div className="ep-skeleton h-5 w-56 rounded" />
          <div className="ep-skeleton h-3.5 w-44 rounded" />
        </div>
        <div className="space-y-2 sm:items-end">
          <div className="ep-skeleton h-6 w-24 rounded" />
          <div className="ep-skeleton h-8 w-28 rounded-lg" />
        </div>
      </div>
    </div>
  );
}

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
    <main className="mx-auto max-w-[1440px] px-4 py-10 sm:px-8 lg:px-12">
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-ink">
            My bookings
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Your ticket history with locked-in prices at the time of booking.
          </p>
        </div>

        <div className="flex gap-1 rounded-lg border border-hairline bg-surface p-1">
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
              className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition ${
                activeTab === tab
                  ? 'bg-ink text-white'
                  : 'text-ink-muted hover:bg-slate-100 hover:text-ink'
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
          className="mb-6 flex items-center gap-2 rounded-xl border border-teal-200 bg-teal-50 px-4 py-3 text-sm font-medium text-teal-900"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-status-open" aria-hidden="true" />
          <span>{successMessage}</span>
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

      {loading ? (
        <div className="space-y-4">
          <BookingSkeleton />
          <BookingSkeleton />
        </div>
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
              <Button>Browse events</Button>
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {filteredBookings.map((booking) => {
            const canCancel =
              booking.status === 'CONFIRMED' &&
              !isEventPast(booking.event.eventDate);
            const isConfirmed = booking.status === 'CONFIRMED';

            return (
              <article
                key={booking.id}
                className="flex flex-col overflow-hidden rounded-xl border border-hairline bg-surface transition hover:border-slate-300 sm:flex-row"
              >
                <div className="h-32 w-full shrink-0 sm:h-auto sm:w-44">
                  <EventPoster
                    posterUrl={booking.event.posterUrl}
                    category={booking.event.category}
                    title={booking.event.name}
                  />
                </div>

                <div className="flex flex-1 flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span
                        className={`rounded-full px-2.5 py-0.5 font-semibold ${
                          isConfirmed
                            ? 'bg-teal-50 text-status-open'
                            : 'bg-slate-100 text-status-closed'
                        }`}
                      >
                        {isConfirmed ? 'Confirmed' : 'Cancelled'}
                      </span>
                      {booking.event.deletedAt && (
                        <span className="rounded-full bg-amber-50 px-2.5 py-0.5 font-semibold text-status-low">
                          Event removed
                        </span>
                      )}
                      <span className="text-ink-subtle">
                        {booking.event.eventCode}
                      </span>
                    </div>

                    <h2 className="text-lg font-bold text-ink">
                      {booking.event.name}
                    </h2>

                    <p className="flex items-center gap-1.5 text-sm text-ink-muted">
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-marquee" aria-hidden="true" />
                      <span>
                        {booking.event.venue}, {booking.event.city},{' '}
                        {booking.event.state}
                      </span>
                    </p>

                    <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-muted">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                        {formatDateTime(booking.event.eventDate)}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Ticket className="h-3.5 w-3.5" aria-hidden="true" />
                        {booking.ticketCount} ticket
                        {booking.ticketCount > 1 ? 's' : ''} ×{' '}
                        {formatCurrency(booking.unitPriceAtBooking)}
                      </span>
                    </p>
                  </div>

                  {/* Ticket stub price & action */}
                  <div className="ticket-divider flex items-center justify-between gap-4 border-t border-hairline pt-3 sm:min-w-[168px] sm:flex-col sm:items-end sm:border-t-0 sm:pl-5 sm:pt-0">
                    <div className="text-left sm:text-right">
                      <p className="text-xs text-ink-muted">Total paid</p>
                      <p className="font-display text-xl font-extrabold tabular-nums text-ink">
                        {formatCurrency(booking.totalPrice)}
                      </p>
                    </div>

                    {canCancel && (
                      <Button
                        variant="secondary"
                        size="sm"
                        className="border-rose-200 text-marquee hover:bg-marquee-soft"
                        onClick={() => setCancellingBooking(booking)}
                      >
                        Cancel booking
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
        title="Cancel booking?"
        onClose={() => setCancellingBooking(null)}
      >
        {cancellingBooking && (
          <div className="space-y-4">
            <p className="text-sm leading-relaxed text-ink-muted">
              Cancel your reservation for{' '}
              <span className="font-semibold text-ink">
                {cancellingBooking.event.name}
              </span>{' '}
              ({cancellingBooking.ticketCount} ticket
              {cancellingBooking.ticketCount > 1 ? 's' : ''},{' '}
              {formatCurrency(cancellingBooking.totalPrice)})? Those seats will
              return to public availability immediately.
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
