import { useEffect, useState, type FormEvent } from 'react';
import { addSeatsApi } from '../../api/events.api';
import { ApiError } from '../../api/client';
import type { EventItem } from '../../types';
import { Button } from '../common/Button';
import { Input } from '../common/Input';
import { Modal } from '../common/Modal';

interface AddSeatsModalProps {
  event: EventItem | null;
  onClose: () => void;
  onAdded: (message: string) => void;
}

const QUICK_ADD_OPTIONS = [25, 50, 100];

export function AddSeatsModal({ event, onClose, onAdded }: AddSeatsModalProps) {
  const [seats, setSeats] = useState('50');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setSeats('50');
    setError(null);
  }, [event]);

  if (!event) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const parsed = Number(seats);
    if (!Number.isInteger(parsed) || parsed < 1) {
      setError('Seats to add must be a whole number of at least 1.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await addSeatsApi(event.id, parsed);
      onAdded(
        `Added ${parsed} seats to "${event.name}". Available seats: ${res.event.availableSeats}.`
      );
      onClose();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Unable to add seats. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal open={Boolean(event)} title="Add seats" onClose={onClose}>
      <p className="mb-4 text-sm text-ink-muted">
        Adding inventory to{' '}
        <span className="font-semibold text-ink">{event.name}</span> (currently{' '}
        <strong className="tabular-nums text-ink">{event.availableSeats}</strong>{' '}
        seats available).
      </p>

      {error && (
        <div
          role="alert"
          className="mb-4 rounded-lg border border-rose-200 bg-marquee-soft px-3.5 py-2.5 text-sm text-marquee"
        >
          {error}
        </div>
      )}

      <div className="mb-3 flex gap-2">
        {QUICK_ADD_OPTIONS.map((amount) => (
          <button
            key={amount}
            type="button"
            onClick={() => setSeats(String(amount))}
            className={`rounded-lg border px-3 py-1.5 text-xs font-semibold tabular-nums transition ${
              seats === String(amount)
                ? 'border-marquee bg-marquee-soft text-marquee'
                : 'border-hairline bg-surface text-ink-muted hover:border-slate-300 hover:text-ink'
            }`}
          >
            +{amount}
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Seats to add"
          type="number"
          min="1"
          step="1"
          value={seats}
          onChange={(e) => setSeats(e.target.value)}
          required
        />

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={submitting}>
            Confirm add seats
          </Button>
        </div>
      </form>
    </Modal>
  );
}
