import type { EventItem } from '../../types';
import { formatCurrency, formatShortDate, isEventPast } from '../../utils/format';
import { Badge } from '../common/Badge';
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
  const { day, month, weekday } = formatShortDate(event.eventDate);

  const buttonLabel = started
    ? 'Started'
    : soldOut
      ? 'Sold Out'
      : 'Book Tickets';

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-lg">
      {/* Poster Banner */}
      <div className="relative aspect-[16/10] w-full overflow-hidden">
        <EventPoster
          posterUrl={event.posterUrl}
          category={event.category}
          title={event.name}
          className="transition duration-300 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/60 via-transparent to-transparent" />

        {/* Date tile */}
        <div className="absolute left-3 top-3 flex flex-col items-center rounded-xl bg-white/95 px-2.5 py-1.5 text-center shadow-sm backdrop-blur-sm">
          <span className="text-[10px] font-bold tracking-wider text-rose-600">
            {month}
          </span>
          <span className="font-display text-lg font-extrabold leading-none text-slate-900">
            {day}
          </span>
          <span className="mt-0.5 text-[9px] font-medium text-slate-500">
            {weekday}
          </span>
        </div>

        {/* Category pill */}
        <div className="absolute right-3 top-3">
          <span className="rounded-full bg-slate-950/60 px-2.5 py-1 text-[10px] font-semibold tracking-wider text-white backdrop-blur-sm">
            {event.category}
          </span>
        </div>

        {/* Seats status overlay */}
        <div className="absolute bottom-3 left-3">
          <Badge tone={soldOut ? 'rose' : lowSeats ? 'amber' : 'emerald'}>
            {soldOut ? 'Sold out' : `${event.availableSeats} seats left`}
          </Badge>
        </div>
      </div>

      {/* Card Body */}
      <div className="flex flex-1 flex-col justify-between p-4">
        <div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-rose-600">
              {event.city}, {event.state}
            </span>
            <span className="font-mono text-[10px] text-slate-400">
              {event.eventCode}
            </span>
          </div>

          <h3 className="mt-1.5 line-clamp-2 text-base font-bold leading-snug text-slate-900">
            {event.name}
          </h3>

          <p className="mt-1 truncate text-xs text-slate-500">{event.venue}</p>
        </div>

        <div className="mt-4 flex items-center justify-between gap-3 border-t border-slate-100 pt-3">
          <div>
            <p className="text-[10px] font-medium uppercase tracking-wide text-slate-400">
              Starting from
            </p>
            <p className="font-display text-lg font-extrabold tabular-nums text-slate-900">
              {formatCurrency(event.price)}
            </p>
          </div>

          <Button
            size="sm"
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
