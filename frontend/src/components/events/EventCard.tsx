import { Link } from 'react-router-dom';
import { MapPin } from 'lucide-react';
import type { EventItem } from '../../types';
import { formatCurrency, formatShortDate, isEventPast } from '../../utils/format';
import { Button } from '../common/Button';
import { EventPoster } from '../common/EventPoster';

interface EventCardProps {
  event: EventItem;
  onBook: (event: EventItem) => void;
}

export function EventCard({ event, onBook }: EventCardProps) {
  const soldOut = event.availableSeats === 0;
  const started = isEventPast(event.eventDate);
  const lowSeats = !soldOut && event.availableSeats <= 10;
  const { day, month } = formatShortDate(event.eventDate);

  const buttonLabel = started
    ? 'Started'
    : soldOut
      ? 'Sold out'
      : 'Book tickets';

  const statusText = soldOut
    ? 'Sold out'
    : lowSeats
      ? `Only ${event.availableSeats} left`
      : `${event.availableSeats} seats left`;

  const statusColor = soldOut
    ? 'text-status-closed'
    : lowSeats
      ? 'text-status-low'
      : 'text-status-open';

  return (
    <article className="group flex flex-col">
      <Link
        to={`/events/${event.id}`}
        state={{ event }}
        className="relative block aspect-[16/10] w-full overflow-hidden rounded-lg bg-slate-200"
      >
        <EventPoster
          posterUrl={event.posterUrl}
          category={event.category}
          title={event.name}
          className="transition duration-500 ease-out group-hover:scale-[1.04]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-ink/35 via-transparent to-transparent opacity-0 transition group-hover:opacity-100" />

        {/* Tactile printed date stamp */}
        <div className="absolute left-3 top-3 flex min-w-[44px] flex-col items-center rounded-md bg-surface/95 px-2 py-1 text-center shadow-sm">
          <span className="text-[10px] font-bold tracking-wide text-marquee">
            {month}
          </span>
          <span className="font-display text-base font-extrabold leading-tight text-ink">
            {day}
          </span>
        </div>

        {lowSeats && (
          <span className="absolute bottom-2.5 right-2.5 rounded-full bg-amber-50/95 px-2.5 py-0.5 text-[11px] font-semibold text-status-low shadow-sm">
            Selling fast
          </span>
        )}
      </Link>

      {/* Typography directly on #FAFAFA canvas */}
      <div className="flex flex-1 flex-col justify-between pt-3">
        <div>
          <p className="flex items-center gap-1 text-xs font-medium text-ink-muted">
            <MapPin className="h-3 w-3 shrink-0 text-marquee" aria-hidden="true" />
            <span className="truncate">
              {event.city}, {event.state}
            </span>
          </p>

          <Link to={`/events/${event.id}`} state={{ event }}>
            <h3 className="mt-1 line-clamp-2 text-[17px] font-bold leading-snug text-ink transition group-hover:text-marquee">
              {event.name}
            </h3>
          </Link>

          <p className="mt-0.5 truncate text-sm text-ink-muted">{event.venue}</p>
        </div>

        <div className="mt-3 flex items-end justify-between gap-3 border-t border-hairline pt-3">
          <div>
            <p className="font-display text-lg font-bold tabular-nums text-ink">
              {formatCurrency(event.price)}
            </p>
            <p className={`text-xs font-medium ${statusColor}`}>{statusText}</p>
          </div>

          <Button
            size="sm"
            variant={soldOut || started ? 'secondary' : 'primary'}
            disabled={soldOut || started}
            onClick={() => onBook(event)}
          >
            {buttonLabel}
          </Button>
        </div>
      </div>
    </article>
  );
}
