import { Minus, Plus } from 'lucide-react';

interface TicketQuantitySelectorProps {
  quantity: number;
  availableTickets: number;
  disabled?: boolean;
  onChange: (quantity: number) => void;
}

export function TicketQuantitySelector({
  quantity,
  availableTickets,
  disabled = false,
  onChange,
}: TicketQuantitySelectorProps) {
  const canDecrease = quantity > 1;
  const canIncrease = quantity < availableTickets;

  return (
    <section
      aria-labelledby="ticket-quantity-heading"
      className="rounded-card border border-hairline bg-surface p-6 shadow-card"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 id="ticket-quantity-heading" className="text-xl font-bold text-ink">
            Choose your tickets
          </h2>
          <p className="mt-1 text-sm text-ink-muted">
            Select how many tickets you would like to book.
          </p>
        </div>
        <p className="rounded-full bg-status-open/10 px-3 py-1 text-sm font-semibold text-status-open">
          {availableTickets.toLocaleString()} available
        </p>
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-5 rounded-xl bg-canvas p-4 sm:p-5">
        <div>
          <p className="font-semibold text-ink">General admission</p>
          <p className="mt-1 text-sm text-ink-muted">
            Tickets are counted from the event’s available inventory.
          </p>
        </div>

        <div
          role="group"
          aria-label="Ticket quantity"
          className="inline-flex items-center gap-3 rounded-xl border border-hairline bg-surface p-1.5"
        >
          <button
            type="button"
            aria-label="Decrease ticket quantity"
            disabled={disabled || !canDecrease}
            onClick={() => onChange(quantity - 1)}
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-hairline text-ink transition hover:border-marquee hover:text-marquee disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Minus className="h-4 w-4" aria-hidden="true" />
          </button>
          <output
            aria-live="polite"
            aria-label={`${quantity} ticket${quantity === 1 ? '' : 's'} selected`}
            className="min-w-16 text-center text-lg font-bold tabular-nums text-ink"
          >
            {quantity}
          </output>
          <button
            type="button"
            aria-label="Increase ticket quantity"
            disabled={disabled || !canIncrease}
            onClick={() => onChange(quantity + 1)}
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-hairline text-ink transition hover:border-marquee hover:text-marquee disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>
  );
}
