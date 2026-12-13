import { forwardRef } from 'react';
import { motion } from 'framer-motion';
import { Calendar, MapPin, QrCode, Ticket } from 'lucide-react';
import type { BookingItem } from '../../types';
import {
  formatCurrency,
  formatDateTime,
  isEventPast,
  stripSoldOutTag,
} from '../../utils/format';
import { EASE_MARQUEE } from '../../lib/motion';
import { Badge } from '../common/Badge';
import { Button } from '../common/Button';
import { EventPoster } from '../common/EventPoster';

interface TicketCardProps {
  booking: BookingItem;
  onCancel: (booking: BookingItem) => void;
}

export const TicketCard = forwardRef<HTMLElement, TicketCardProps>(
  function TicketCard({ booking, onCancel }, ref) {
  const isConfirmed = booking.status === 'CONFIRMED';
  const isRemoved = Boolean(booking.event.deletedAt);
  const isPast = isEventPast(booking.event.eventDate);
  const displayTitle = stripSoldOutTag(booking.event.name);

  // Per requested UX rule: hide Cancel button and mute style for cancelled or removed events
  const canCancel = isConfirmed && !isRemoved && !isPast;
  const muted = !isConfirmed || isRemoved;

  return (
    <motion.article
      ref={ref}
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8, scale: 0.98 }}
      transition={{ duration: 0.26, ease: EASE_MARQUEE }}
      className={`relative flex flex-col overflow-hidden rounded-card border bg-surface shadow-card transition-shadow sm:flex-row ${
        muted
          ? 'border-hairline opacity-75'
          : 'border-hairline hover:shadow-card-hover'
      }`}
    >
      {/* Left poster strip */}
      <div className="relative h-36 w-full shrink-0 sm:h-auto sm:w-44">
        <EventPoster
          posterUrl={booking.event.posterUrl}
          category={booking.event.category}
          title={displayTitle}
          className={muted ? 'grayscale-[0.45]' : ''}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-ink/45 via-transparent to-transparent" />
      </div>

      {/* Middle ticket info */}
      <div className="flex flex-1 flex-col justify-between gap-3 p-5">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            {isConfirmed && !isRemoved ? (
              <Badge tone="open" pulse={!isPast}>
                Confirmed
              </Badge>
            ) : !isConfirmed ? (
              <Badge tone="closed">Cancelled</Badge>
            ) : (
              <Badge tone="open">Confirmed</Badge>
            )}
            {isRemoved && <Badge tone="low">Event removed</Badge>}
            <span className="text-xs font-medium text-ink-subtle">
              {booking.event.eventCode}
            </span>
          </div>

          <h2 className="text-lg font-bold leading-snug text-ink">
            {displayTitle}
          </h2>

          <div className="space-y-1 text-xs text-ink-muted">
            <p className="flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-marquee" aria-hidden="true" />
              <span>
                {booking.event.venue}, {booking.event.city}, {booking.event.state}
              </span>
            </p>
            <p className="flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 shrink-0 text-ink-subtle" aria-hidden="true" />
              <span>{formatDateTime(booking.event.eventDate)}</span>
            </p>
            <p className="flex items-center gap-1.5 tabular-nums">
              <Ticket className="h-3.5 w-3.5 shrink-0 text-ink-subtle" aria-hidden="true" />
              <span>
                {booking.ticketCount} ticket{booking.ticketCount === 1 ? '' : 's'}{' '}
                × {formatCurrency(booking.unitPriceAtBooking)}
              </span>
            </p>
          </div>
        </div>

        {/* Clear explanation message when cancelled or removed */}
        {isRemoved ? (
          <p className="rounded-lg bg-status-low-soft px-3 py-1.5 text-xs font-medium text-status-low">
            This event was removed by the organiser. Your booking record and
            paid price are preserved here for reference.
          </p>
        ) : !isConfirmed ? (
          <p className="rounded-lg bg-status-closed-soft px-3 py-1.5 text-xs text-status-closed">
            This booking was cancelled and your tickets were returned to
            availability.
          </p>
        ) : null}
      </div>

      {/* Right perforated ticket stub */}
      <div className="ticket-divider relative flex flex-row items-center justify-between gap-4 border-t-2 border-dashed border-hairline bg-canvas/70 p-5 sm:w-52 sm:flex-col sm:items-end sm:justify-center sm:border-t-0">
        {/* Punch notches on desktop */}
        <span
          aria-hidden="true"
          className="absolute -left-2.5 -top-2.5 hidden h-5 w-5 rounded-full border border-hairline bg-canvas sm:block"
        />
        <span
          aria-hidden="true"
          className="absolute -bottom-2.5 -left-2.5 hidden h-5 w-5 rounded-full border border-hairline bg-canvas sm:block"
        />

        <div className="sm:text-right">
          <p className="text-[11px] font-medium text-ink-subtle">Total paid</p>
          <p className="font-display text-2xl font-extrabold tabular-nums text-ink">
            {formatCurrency(booking.totalPrice)}
          </p>
        </div>

        {canCancel ? (
          <Button
            variant="secondary"
            size="sm"
            className="border-rose-200 text-marquee hover:bg-marquee-soft"
            onClick={() => onCancel(booking)}
          >
            Cancel booking
          </Button>
        ) : (
          <div className="flex h-11 w-11 items-center justify-center rounded-lg border border-hairline bg-surface text-ink-subtle">
            <QrCode className="h-6 w-6 opacity-60" aria-hidden="true" />
          </div>
        )}
      </div>
    </motion.article>
  );
  }
);
