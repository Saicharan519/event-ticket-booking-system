import { useEffect, useState, type FormEvent } from 'react';
import { createEventApi, updateEventApi } from '../../api/events.api';
import { ApiError } from '../../api/client';
import {
  EVENT_CATEGORIES,
  type EventCategory,
  type EventItem,
} from '../../types';
import { Button } from '../common/Button';
import { Input } from '../common/Input';
import { Modal } from '../common/Modal';

interface EventFormModalProps {
  open: boolean;
  editingEvent: EventItem | null;
  onClose: () => void;
  onSaved: (message: string) => void;
}

function toDatetimeLocalValue(iso?: string): string {
  const date = iso ? new Date(iso) : new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate()
  )}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function EventFormModal({
  open,
  editingEvent,
  onClose,
  onSaved,
}: EventFormModalProps) {
  const isEdit = Boolean(editingEvent);

  const [eventCode, setEventCode] = useState('');
  const [name, setName] = useState('');
  const [venue, setVenue] = useState('');
  const [category, setCategory] = useState<EventCategory>('CONCERT');
  const [eventDate, setEventDate] = useState('');
  const [price, setPrice] = useState('');
  const [availableSeats, setAvailableSeats] = useState('100');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (editingEvent) {
      setEventCode(editingEvent.eventCode);
      setName(editingEvent.name);
      setVenue(editingEvent.venue);
      setCategory(editingEvent.category);
      setEventDate(toDatetimeLocalValue(editingEvent.eventDate));
      setPrice(editingEvent.price);
    } else {
      setEventCode('');
      setName('');
      setVenue('');
      setCategory('CONCERT');
      setEventDate(toDatetimeLocalValue());
      setPrice('50.00');
      setAvailableSeats('100');
    }
  }, [open, editingEvent]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const parsedPrice = Number(price);
    if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
      setError('Price must be a non-negative number.');
      return;
    }

    const isoDate = new Date(eventDate).toISOString();
    setSubmitting(true);

    try {
      if (editingEvent) {
        // Intentionally omits availableSeats on PUT (inventory changes use Add Seats).
        await updateEventApi(editingEvent.id, {
          eventCode: eventCode.trim().toUpperCase(),
          name: name.trim(),
          venue: venue.trim(),
          category,
          eventDate: isoDate,
          price: parsedPrice,
        });
        onSaved(`Updated event "${name.trim()}".`);
      } else {
        const parsedSeats = Number(availableSeats);
        if (!Number.isInteger(parsedSeats) || parsedSeats < 0) {
          setError('Available seats must be a non-negative whole number.');
          setSubmitting(false);
          return;
        }
        await createEventApi({
          eventCode: eventCode.trim().toUpperCase(),
          name: name.trim(),
          venue: venue.trim(),
          category,
          eventDate: isoDate,
          price: parsedPrice,
          availableSeats: parsedSeats,
        });
        onSaved(`Created event "${name.trim()}".`);
      }
      onClose();
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Unable to save event. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      title={isEdit ? 'Edit Event' : 'Create Event'}
      onClose={onClose}
    >
      {error && (
        <div
          role="alert"
          className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700"
        >
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-3.5">
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <Input
            label="Event code"
            value={eventCode}
            onChange={(e) => setEventCode(e.target.value)}
            placeholder="CONC-2027-01"
            required
          />
          <div className="space-y-1.5">
            <label
              htmlFor="event-category"
              className="block text-sm font-medium text-slate-700"
            >
              Category
            </label>
            <select
              id="event-category"
              value={category}
              onChange={(e) => setCategory(e.target.value as EventCategory)}
              className="block w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
            >
              {EVENT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </div>

        <Input
          label="Event name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Summer Rock Festival"
          required
        />

        <Input
          label="Venue"
          value={venue}
          onChange={(e) => setVenue(e.target.value)}
          placeholder="Grand Arena"
          required
        />

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <Input
            label="Date & time"
            type="datetime-local"
            value={eventDate}
            onChange={(e) => setEventDate(e.target.value)}
            required
          />
          <Input
            label="Ticket price ($)"
            type="number"
            min="0"
            step="0.01"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            required
          />
        </div>

        {!isEdit ? (
          <Input
            label="Available seats"
            type="number"
            min="0"
            step="1"
            value={availableSeats}
            onChange={(e) => setAvailableSeats(e.target.value)}
            required
          />
        ) : (
          <p className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-500">
            Seat inventory cannot be overwritten here. Use{' '}
            <strong className="text-slate-700">Add Seats</strong> to increase
            available seats safely. Event date/time cannot be changed once any
            booking exists.
          </p>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={submitting}>
            {isEdit ? 'Save changes' : 'Create event'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
