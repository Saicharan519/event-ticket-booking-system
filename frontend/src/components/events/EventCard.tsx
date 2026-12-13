import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Calendar, MapPin } from 'lucide-react';
import type { EventItem } from '../../types';
import {
  formatCurrency,
  formatShortDate,
  formatTime,
  isEventPast,
  stripSoldOutTag,
} from '../../utils/format';
import { EASE_MARQUEE } from '../../lib/motion';
import { Badge } from '../common/Badge';
import { Button } from '../common/Button';
import { EventPoster } from '../common/EventPoster';

interface EventCardProps {
  event: EventItem;
  index?: number;
  onBook: (event: EventItem) => void;
}

export function EventCard({ event, index = 0, onBook }: EventCardProps) {
  const soldOut = event.availableSeats === 0;
  const started = isEventPast(event.eventDate);
  const lowSeats = !soldOut && event.availableSeats <= 10;
  const { day, month } = formatShortDate(event.eventDate);
  const displayTitle = stripSoldOutTag(event.name);

  // Visual availability meter scaled safely against a reasonable venue reference
  const capacityRef = Math.max(event.availableSeats, lowSeats ? 40 : 120);
  const fillPct = soldOut
    ? 0
    : Math.max(8, Math.min(100, Math.round((event.availableSeats / capacityRef) * 100)));

  const meterColor = soldOut
    ? 'bg-status-closed'
    : lowSeats
      ? 'bg-status-low'
      : 'bg-status-open';

  const statusText = soldOut
    ? 'Sold out'
    : lowSeats
      ? `Only ${event.availableSeats} tickets left`
      : `${event.availableSeats} tickets left`;

  const statusColor = soldOut
    ? 'text-status-closed'
    : lowSeats
      ? 'text-status-low'
      : 'text-status-open';

  return (
    <motion.article
      initial={{ opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{
        duration: 0.35,
        delay: Math.min(index * 0.045, 0.25),
        ease: EASE_MARQUEE,
      }}
      whileHover={{ y: -4 }}
      className="group flex flex-col overflow-hidden rounded-card border border-hairline bg-surface shadow-card transition-shadow duration-300 hover:shadow-card-hover"
    >
      <Link
        to={`/events/${event.id}`}
        state={{ event }}
        className="ep-card-shine relative block aspect-[16/10] w-full overflow-hidden bg-slate-200"
      >
        <EventPoster
          posterUrl={event.posterUrl}
          category={event.category}
          title={displayTitle}
          className={`transition-transform duration-500 ease-out ${
            soldOut
              ? 'opacity-60 grayscale-[0.3]'
              : 'group-hover:scale-[1.06]'
          }`}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-ink/55 via-ink/10 to-transparent" />

        {/* Animated printed date badge */}
        <motion.div
          whileHover={{ scale: 1.06 }}
          className="absolute left-3 top-3 flex min-w-[46px] flex-col items-center rounded-lg bg-surface/95 px-2 py-1 text-center shadow-sm backdrop-blur-sm transition-transform duration-200 group-hover:-translate-y-0.5"
        >
          <span className="text-[10px] font-bold tracking-wide text-marquee">
            {month}
          </span>
          <span className="font-display text-base font-extrabold leading-tight text-ink">
            {day}
          </span>
        </motion.div>

        <div className="absolute bottom-2.5 right-2.5">
          {soldOut ? (
            <Badge tone="dark">Sold out</Badge>
          ) : lowSeats ? (
            <Badge tone="low" pulse>
              Selling fast
            </Badge>
          ) : null}
        </div>
      </Link>

      <div className="flex flex-1 flex-col justify-between p-4">
        <div>
          <p className="flex items-center gap-1 text-xs font-medium text-ink-muted">
            <MapPin className="h-3 w-3 shrink-0 text-marquee" aria-hidden="true" />
            <span className="truncate">
              {event.city}, {event.state}
            </span>
          </p>

          <Link to={`/events/${event.id}`} state={{ event }}>
            <h3
              className={`mt-1 line-clamp-2 text-[17px] font-bold leading-snug transition ${
                soldOut
                  ? 'text-ink-muted group-hover:text-ink'
                  : 'text-ink group-hover:text-marquee'
              }`}
            >
              {displayTitle}
            </h3>
          </Link>

          <p className="mt-1 flex items-center gap-1.5 truncate text-xs text-ink-muted">
            <Calendar className="h-3 w-3 shrink-0 text-ink-subtle" aria-hidden="true" />
            <span className="truncate">
              {formatTime(event.eventDate)} · {event.venue}
            </span>
          </p>
        </div>

        <div className="mt-4 space-y-2.5 border-t border-hairline pt-3">
          {/* Seat availability meter */}
          <div>
            <div className="mb-1 flex items-center justify-between text-[11px]">
              <span className={`font-semibold ${statusColor}`}>{statusText}</span>
              {!soldOut && !started && (
                <span className="text-ink-subtle">
                  {event.category.charAt(0) + event.category.slice(1).toLowerCase()}
                </span>
              )}
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className={`h-full rounded-full transition-all duration-500 ${meterColor}`}
                style={{ width: `${fillPct}%` }}
              />
            </div>
          </div>

          <div className="flex items-center justify-between gap-3">
            <div>
              <span className="block text-[10px] font-medium uppercase tracking-wide text-ink-subtle">
                From
              </span>
              <span className="font-display text-lg font-extrabold leading-none tabular-nums text-ink">
                {formatCurrency(event.price)}
              </span>
            </div>

            <Button
              size="sm"
              variant={soldOut || started ? 'secondary' : 'primary'}
              disabled={soldOut || started}
              onClick={() => onBook(event)}
            >
              {started ? 'Started' : soldOut ? 'Sold out' : 'Book tickets'}
            </Button>
          </div>
        </div>
      </div>
    </motion.article>
  );
}
