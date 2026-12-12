import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Ticket } from 'lucide-react';
import { cancelBookingApi, getMyBookingsApi } from '../api/bookings.api';
import { ApiError } from '../api/client';
import { useToast } from '../context/ToastContext';
import { SPRING_PILL } from '../lib/motion';
import type { BookingItem } from '../types';
import { isEventPast, stripSoldOutTag } from '../utils/format';
import { Button } from '../components/common/Button';
import { EmptyState } from '../components/common/EmptyState';
import { Modal } from '../components/common/Modal';
import { TicketCardSkeleton } from '../components/common/Skeleton';
import { TicketCard } from '../components/bookings/TicketCard';

type BookingTab = 'ALL' | 'UPCOMING' | 'CANCELLED';

export function MyBookingsPage() {
  const { showToast } = useToast();
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [activeTab, setActiveTab] = useState<BookingTab>('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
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
    try {
      await cancelBookingApi(cancellingBooking.id);
      showToast(
        `Booking cancelled for "${stripSoldOutTag(cancellingBooking.event.name)}". Seats returned to inventory.`,
        'success'
      );
      setCancellingBooking(null);
      await loadBookings();
    } catch (err) {
      const message =
        err instanceof ApiError
          ? err.message
          : 'Unable to cancel booking. Please try again.';
      setError(message);
      showToast(message, 'error');
      setCancellingBooking(null);
    } finally {
      setSubmitting(false);
    }
  };

  const upcomingCount = bookings.filter(
    (b) => b.status === 'CONFIRMED' && !isEventPast(b.event.eventDate)
  ).length;
  const cancelledCount = bookings.filter((b) => b.status === 'CANCELLED').length;

  const filteredBookings = bookings.filter((b) => {
    if (activeTab === 'CANCELLED') return b.status === 'CANCELLED';
    if (activeTab === 'UPCOMING') {
      return b.status === 'CONFIRMED' && !isEventPast(b.event.eventDate);
    }
    return true;
  });

  const tabs: Array<[BookingTab, string]> = [
    ['ALL', `All (${bookings.length})`],
    ['UPCOMING', `Upcoming (${upcomingCount})`],
    ['CANCELLED', `Cancelled (${cancelledCount})`],
  ];

  return (
    <main className="mx-auto max-w-[1440px] px-4 py-10 sm:px-8 lg:px-12">
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="flex items-center gap-2.5 text-3xl font-extrabold tracking-tight text-ink">
            <Ticket className="h-7 w-7 text-marquee" aria-hidden="true" />
            <span>My bookings</span>
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Your ticket wallet with locked-in ₹ prices at the time of booking.
          </p>
        </div>

        {/* Animated sliding tab bar */}
        <div
          role="tablist"
          aria-label="Filter bookings"
          className="flex gap-1 rounded-xl border border-hairline bg-surface p-1 shadow-sm"
        >
          {tabs.map(([tab, label]) => {
            const active = activeTab === tab;
            return (
              <button
                key={tab}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => setActiveTab(tab)}
                className={`relative rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  active ? 'text-white' : 'text-ink-muted hover:text-ink'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="ep-booking-tab"
                    transition={SPRING_PILL}
                    className="absolute inset-0 rounded-lg bg-ink shadow-sm"
                  />
                )}
                <span className="relative z-10">{label}</span>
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

      {loading ? (
        <div className="space-y-4">
          <TicketCardSkeleton />
          <TicketCardSkeleton />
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
          <AnimatePresence mode="popLayout">
            {filteredBookings.map((booking) => (
              <TicketCard
                key={booking.id}
                booking={booking}
                onCancel={setCancellingBooking}
              />
            ))}
          </AnimatePresence>
        </div>
      )}

      <Modal
        open={Boolean(cancellingBooking)}
        title="Cancel booking"
        onClose={() => setCancellingBooking(null)}
      >
        {cancellingBooking && (
          <div className="space-y-4">
            <p className="text-sm text-ink-muted">
              Are you sure you want to cancel your{' '}
              <strong className="text-ink">
                {cancellingBooking.ticketCount} ticket
                {cancellingBooking.ticketCount > 1 ? 's' : ''}
              </strong>{' '}
              for{' '}
              <strong className="text-ink">
                {stripSoldOutTag(cancellingBooking.event.name)}
              </strong>
              ? This action cannot be undone.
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
