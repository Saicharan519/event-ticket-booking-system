import { useEffect, useState, type FormEvent } from 'react';
import { bookTicketsApi } from '../../api/bookings.api';
import { ApiError } from '../../api/client';
import type { EventItem } from '../../types';
import { formatCurrency, formatDateTime } from '../../utils/format';
import { Button } from '../common/Button';
import { Modal } from '../common/Modal';

interface BookTicketModalProps {
  event: EventItem | null;
  onClose: () => void;
  onSuccess: (message: string) => void;
  onConflictRefresh: () => void;
}

export function BookTicketModal({
  event,
  onClose,
  onSuccess,
  onConflictRefresh,
}: BookTicketModalProps) {
  const [tickets, setTickets] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setTickets(1);
    setError(null);
  }, [event]);

  if (!event) return null;

  const unitPrice = Number.parseFloat(event.price);
  const totalPreview = Number.isFinite(tickets) && tickets >= 1 ? unitPrice * tickets : 0;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!Number.isInteger(tickets) || tickets < 1) {
      setError('Tickets must be a whole number of at least 1.');
      return;
    }
    if (tickets > event.availableSeats) {
      setError(`Only ${event.availableSeats} seats available.`);
      return;
    }

    setSubmitting(true);
    try {
      const res = await bookTicketsApi(event.id, tickets);
      onSuccess(
        `Booked ${res.booking.ticketCount} ticket${
          res.booking.ticketCount > 1 ? 's' : ''
        } for ${event.name} (${formatCurrency(res.booking.totalPrice)}).`
      );
      onClose();
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
        if (err.status === 409) {
          onConflictRefresh();
        }
      } else {
        setError('Unable to complete booking. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal open={Boolean(event)} title="Book Tickets" onClose={onClose}>
      <div className="mb-4 rounded-xl bg-slate-50 p-4">
        <p className="font-semibold text-slate-900">{event.name}</p>
        <p className="mt-0.5 text-sm text-slate-600">{event.venue}</p>
        <p className="mt-0.5 text-xs text-slate-500">
          {formatDateTime(event.eventDate)}
        </p>
        <div className="mt-2 flex items-center justify-between text-sm">
          <span className="font-medium text-slate-700">
            {formatCurrency(event.price)} / ticket
          </span>
          <span className="text-slate-500">
            {event.availableSeats} seats available
          </span>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700"
        >
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label
            htmlFor="book-ticket-count"
            className="mb-1.5 block text-sm font-medium text-slate-700"
          >
            Number of tickets
          </label>
          <input
            id="book-ticket-count"
            type="number"
            min={1}
            max={event.availableSeats}
            step={1}
            value={tickets}
            onChange={(e) => setTickets(Number(e.target.value))}
            className="block w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
            required
          />
        </div>

        <div className="flex items-center justify-between rounded-xl border border-indigo-100 bg-indigo-50 px-4 py-3">
          <span className="text-sm font-medium text-indigo-900">
            Estimated total
          </span>
          <span className="text-lg font-bold text-indigo-700">
            {formatCurrency(totalPreview)}
          </span>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={submitting}>
            Confirm booking
          </Button>
        </div>
      </form>
    </Modal>
  );
}
