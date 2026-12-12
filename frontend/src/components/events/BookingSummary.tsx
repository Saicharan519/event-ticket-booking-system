import { ShieldCheck, Ticket, Users } from 'lucide-react';
import { formatCurrency } from '../../utils/format';
import { Button } from '../common/Button';

interface BookingSummaryProps {
  unitPrice: string;
  availableSeats: number;
  selectedSeats: string[];
  ticketCount: number;
  soldOut: boolean;
  started: boolean;
  loading?: boolean;
  onConfirm: () => void;
}

export function BookingSummary({
  unitPrice,
  availableSeats,
  selectedSeats,
  ticketCount,
  soldOut,
  started,
  loading = false,
  onConfirm,
}: BookingSummaryProps) {
  const lowSeats = !soldOut && availableSeats <= 10;
  const numericUnit = Number.parseFloat(unitPrice);
  const total = Number.isFinite(numericUnit) ? numericUnit * ticketCount : 0;
  const disabled = soldOut || started || ticketCount < 1;

  return (
    <div className="sticky top-24 overflow-hidden rounded-card border border-hairline bg-surface shadow-card">
      <div className="bg-ink p-5 text-white">
        <p className="text-xs font-medium text-slate-300">Ticket price</p>
        <p className="mt-1 font-display text-3xl font-extrabold tabular-nums">
          {formatCurrency(unitPrice)}
          <span className="ml-1.5 text-sm font-normal text-slate-300">
            / seat
          </span>
        </p>
      </div>

      <div className="space-y-4 p-5">
        <div className="flex items-center gap-2 text-sm">
          <Users className="h-4 w-4 text-ink-muted" aria-hidden="true" />
          <span
            className={`font-semibold ${
              soldOut
                ? 'text-status-closed'
                : lowSeats
                  ? 'text-status-low'
                  : 'text-status-open'
            }`}
          >
            {soldOut
              ? 'Sold out'
              : lowSeats
                ? `Only ${availableSeats} seats left`
                : `${availableSeats} seats available`}
          </span>
        </div>

        <div className="space-y-2 rounded-xl border border-hairline bg-canvas p-3.5 text-sm">
          <div className="flex items-center justify-between text-ink-muted">
            <span className="inline-flex items-center gap-1.5">
              <Ticket className="h-3.5 w-3.5" aria-hidden="true" />
              Selected seats
            </span>
            <span className="font-semibold text-ink">
              {selectedSeats.length > 0 ? selectedSeats.join(', ') : 'None yet'}
            </span>
          </div>
          <div className="flex justify-between text-ink-muted">
            <span>
              {formatCurrency(unitPrice)} × {ticketCount} ticket
              {ticketCount === 1 ? '' : 's'}
            </span>
            <span className="tabular-nums text-ink">{formatCurrency(total)}</span>
          </div>
          <div className="flex items-center justify-between border-t border-hairline pt-2.5 text-base font-bold text-ink">
            <span>Total payable</span>
            <span className="font-display text-xl font-extrabold tabular-nums text-marquee">
              {formatCurrency(total)}
            </span>
          </div>
        </div>

        <Button
          size="lg"
          className="w-full"
          disabled={disabled}
          loading={loading}
          onClick={onConfirm}
        >
          {started
            ? 'Event started'
            : soldOut
              ? 'Sold out'
              : ticketCount < 1
                ? 'Select at least 1 seat'
                : `Confirm ${ticketCount} ticket${ticketCount === 1 ? '' : 's'} · ${formatCurrency(total)}`}
        </Button>

        <p className="flex items-center justify-center gap-1.5 text-[11px] text-ink-subtle">
          <ShieldCheck className="h-3.5 w-3.5 text-status-open" aria-hidden="true" />
          Locked-in ₹ price · Cancel before showtime
        </p>
      </div>
    </div>
  );
}
