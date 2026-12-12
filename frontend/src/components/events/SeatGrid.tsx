import { motion } from 'framer-motion';

interface SeatGridProps {
  availableSeats: number;
  selectedSeats: string[];
  onToggleSeat: (seatId: string) => void;
  disabled?: boolean;
}

const ROWS = ['A', 'B', 'C', 'D'];
const COLS = [1, 2, 3, 4, 5, 6];
const MAX_SELECTABLE = 10;

export function SeatGrid({
  availableSeats,
  selectedSeats,
  onToggleSeat,
  disabled = false,
}: SeatGridProps) {
  const maxPick = Math.min(availableSeats, MAX_SELECTABLE);
  const allSeatIds = ROWS.flatMap((row) => COLS.map((col) => `${row}${col}`));
  // When very few seats remain, reflect only the remaining count as selectable
  const unavailableCount = Math.max(0, allSeatIds.length - availableSeats);

  return (
    <div className="space-y-4">
      {/* Stage visual curve */}
      <div className="mx-auto max-w-md text-center">
        <div className="mx-auto h-2.5 w-4/5 rounded-b-full bg-gradient-to-r from-ink-soft via-marquee/70 to-ink-soft opacity-85" />
        <p className="mt-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-ink-subtle">
          Stage / Screen
        </p>
      </div>

      {/* Seat grid */}
      <div className="mx-auto max-w-md space-y-2.5">
        {ROWS.map((row, rowIdx) => (
          <div key={row} className="flex items-center justify-center gap-2">
            <span className="w-5 text-center text-xs font-bold text-ink-subtle">
              {row}
            </span>
            <div className="grid grid-cols-6 gap-2">
              {COLS.map((col, colIdx) => {
                const seatId = `${row}${col}`;
                const flatIndex = rowIdx * COLS.length + colIdx;
                const isTaken = flatIndex < unavailableCount;
                const isSelected = selectedSeats.includes(seatId);
                const limitReached =
                  !isSelected && selectedSeats.length >= maxPick;
                const seatDisabled = disabled || isTaken || limitReached;

                return (
                  <motion.button
                    key={seatId}
                    type="button"
                    aria-label={`Seat ${seatId}${
                      isTaken
                        ? ' unavailable'
                        : isSelected
                          ? ' selected'
                          : ' available'
                    }`}
                    aria-pressed={isSelected}
                    disabled={seatDisabled}
                    whileTap={seatDisabled ? undefined : { scale: 0.9 }}
                    onClick={() => onToggleSeat(seatId)}
                    className={`flex h-9 w-9 items-center justify-center rounded-lg border text-[11px] font-bold transition ${
                      isTaken
                        ? 'cursor-not-allowed border-hairline bg-slate-100 text-slate-300'
                        : isSelected
                          ? 'border-marquee bg-marquee text-white shadow-sm'
                          : limitReached
                            ? 'cursor-not-allowed border-hairline bg-canvas text-ink-subtle opacity-60'
                            : 'border-hairline bg-surface text-ink hover:border-marquee/60 hover:bg-marquee-soft hover:text-marquee'
                    }`}
                  >
                    {col}
                  </motion.button>
                );
              })}
            </div>
            <span className="w-5 text-center text-xs font-bold text-ink-subtle">
              {row}
            </span>
          </div>
        ))}
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center justify-center gap-4 border-t border-hairline pt-3 text-xs text-ink-muted">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3.5 w-3.5 rounded border border-hairline bg-surface" />
          Available
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3.5 w-3.5 rounded bg-marquee" />
          Selected
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3.5 w-3.5 rounded bg-slate-100 ring-1 ring-hairline" />
          Unavailable
        </span>
      </div>

      <p className="text-center text-[11px] text-ink-subtle">
        Interactive preview picker — selects your ticket count (max {maxPick} per
        booking). Exact seat numbers are assigned at venue entry.
      </p>
    </div>
  );
}
