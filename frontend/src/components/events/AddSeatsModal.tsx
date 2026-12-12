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
    <Modal open={Boolean(event)} title="Add Seats" onClose={onClose}>
      <p className="mb-4 text-sm text-slate-600">
        Adding inventory to{' '}
        <span className="font-semibold text-slate-900">{event.name}</span>{' '}
        (currently <strong className="text-slate-900">{event.availableSeats}</strong>{' '}
        seats available).
      </p>

      {error && (
        <div
          role="alert"
          className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700"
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
            className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
              seats === String(amount)
                ? 'border-rose-500 bg-rose-50 text-rose-700'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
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
