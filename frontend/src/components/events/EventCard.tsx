import type { EventItem } from '../../types';
import { formatCurrency, formatDateTime, isEventPast } from '../../utils/format';
import { Badge } from '../common/Badge';
import { Button } from '../common/Button';

interface EventCardProps {
  event: EventItem;
  onBook: (event: EventItem) => void;
}

export function EventCard({ event, onBook }: EventCardProps) {
  const soldOut = event.availableSeats === 0;
  const started = isEventPast(event.eventDate);
  const lowSeats = !soldOut && event.availableSeats <= 10;

  const buttonLabel = started
    ? 'Started'
    : soldOut
      ? 'Sold Out'
      : 'Book Tickets';

  return (
    <article className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow-md">
      <div>
        <div className="flex items-start justify-between gap-2">
          <Badge tone="indigo">{event.category}</Badge>
          <span className="font-mono text-xs text-slate-400">
            {event.eventCode}
          </span>
        </div>

        <h3 className="mt-3 text-lg font-semibold leading-snug text-slate-900">
          {event.name}
        </h3>

        <dl className="mt-3 space-y-1.5 text-sm text-slate-600">
          <div className="flex items-center gap-2">
            <dt className="sr-only">Venue</dt>
            <dd className="truncate">{event.venue}</dd>
          </div>
          <div className="flex items-center gap-2">
            <dt className="sr-only">Date</dt>
            <dd className="text-slate-500">{formatDateTime(event.eventDate)}</dd>
          </div>
        </dl>
      </div>

      <div className="mt-5 border-t border-slate-100 pt-4">
        <div className="mb-3 flex items-baseline justify-between">
          <span className="text-xl font-bold text-slate-900">
            {formatCurrency(event.price)}
          </span>
          <Badge tone={soldOut ? 'rose' : lowSeats ? 'amber' : 'emerald'}>
            {soldOut ? 'Sold out' : `${event.availableSeats} seats left`}
          </Badge>
        </div>

        <Button
          className="w-full"
          disabled={soldOut || started}
          onClick={() => onBook(event)}
        >
          {buttonLabel}
        </Button>
      </div>
    </article>
  );
}
