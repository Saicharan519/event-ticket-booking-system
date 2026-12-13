import { useEffect, useState, type FormEvent } from 'react';
import { createEventApi, updateEventApi } from '../../api/events.api';
import { ApiError } from '../../api/client';
import {
  EVENT_CATEGORIES,
  INDIAN_CITIES,
  type EventCategory,
  type EventItem,
} from '../../types';
import { Button } from '../common/Button';
import { EventPoster } from '../common/EventPoster';
import { Input } from '../common/Input';
import { Modal } from '../common/Modal';

interface EventFormModalProps {
  open: boolean;
  editingEvent: EventItem | null;
  onClose: () => void;
  onSaved: (message: string) => void;
}

function toDatetimeLocalValue(iso?: string): string {
  const date = iso
    ? new Date(iso)
    : new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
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
  const [city, setCity] = useState('Mumbai');
  const [stateName, setStateName] = useState('Maharashtra');
  const [country, setCountry] = useState('India');
  const [posterUrl, setPosterUrl] = useState('');
  const [description, setDescription] = useState('');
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
      setCity(editingEvent.city);
      setStateName(editingEvent.state);
      setCountry(editingEvent.country);
      setPosterUrl(editingEvent.posterUrl ?? '');
      setDescription(editingEvent.description ?? '');
      setCategory(editingEvent.category);
      setEventDate(toDatetimeLocalValue(editingEvent.eventDate));
      setPrice(editingEvent.price);
    } else {
      setEventCode('');
      setName('');
      setVenue('');
      setCity('Mumbai');
      setStateName('Maharashtra');
      setCountry('India');
      setPosterUrl('');
      setDescription('');
      setCategory('CONCERT');
      setEventDate(toDatetimeLocalValue());
      setPrice('999.00');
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

    const trimmedPoster = posterUrl.trim();
    if (
      trimmedPoster &&
      !trimmedPoster.startsWith('https://') &&
      !/^\/posters\/events\/[a-z0-9-]+\.webp$/i.test(trimmedPoster)
    ) {
      setError(
        'Use an https:// poster URL or a local /posters/events/*.webp path.'
      );
      return;
    }

    const isoDate = new Date(eventDate).toISOString();
    setSubmitting(true);

    try {
      if (editingEvent) {
        // Intentionally omits availableSeats on PUT (inventory changes use Add seats).
        await updateEventApi(editingEvent.id, {
          eventCode: eventCode.trim().toUpperCase(),
          name: name.trim(),
          venue: venue.trim(),
          city: city.trim(),
          state: stateName.trim(),
          country: country.trim() || 'India',
          posterUrl: trimmedPoster || null,
          description: description.trim() || null,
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
          city: city.trim(),
          state: stateName.trim(),
          country: country.trim() || 'India',
          posterUrl: trimmedPoster || null,
          description: description.trim() || null,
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
      title={isEdit ? 'Edit event' : 'Create event'}
      onClose={onClose}
    >
      {error && (
        <div
          role="alert"
          className="mb-4 rounded-lg border border-rose-200 bg-marquee-soft px-3.5 py-2.5 text-sm text-marquee"
        >
          {error}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="max-h-[75vh] space-y-3.5 overflow-y-auto pr-1"
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Input
            label="Event code"
            value={eventCode}
            onChange={(e) => setEventCode(e.target.value)}
            placeholder="CONC-MUM-01"
            required
          />
          <div className="space-y-1.5">
            <label
              htmlFor="event-category"
              className="block text-sm font-medium text-ink"
            >
              Category
            </label>
            <select
              id="event-category"
              value={category}
              onChange={(e) => setCategory(e.target.value as EventCategory)}
              className="block w-full rounded-lg border border-hairline bg-surface px-3.5 py-2 text-sm text-ink shadow-sm focus:border-marquee"
            >
              {EVENT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat.charAt(0) + cat.slice(1).toLowerCase()}
                </option>
              ))}
            </select>
          </div>
        </div>

        <Input
          label="Event name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Indie Echoes Live"
          required
        />

        <Input
          label="Venue"
          value={venue}
          onChange={(e) => setVenue(e.target.value)}
          placeholder="Mahalaxmi Racecourse Arena"
          required
        />

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <Input
              label="City"
              list="indian-cities-list"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Mumbai"
              required
            />
            <datalist id="indian-cities-list">
              {INDIAN_CITIES.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </div>
          <Input
            label="State"
            value={stateName}
            onChange={(e) => setStateName(e.target.value)}
            placeholder="Maharashtra"
            required
          />
          <Input
            label="Country"
            value={country}
            onChange={(e) => setCountry(e.target.value)}
            placeholder="India"
            required
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="event-description" className="block text-sm font-medium text-ink">
            About the event
          </label>
          <textarea
            id="event-description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            maxLength={5000}
            rows={5}
            placeholder="Describe what guests can expect. Add confirmed program, performer, or entry details when available."
            className="block w-full resize-y rounded-lg border border-hairline bg-surface px-3.5 py-2.5 text-sm text-ink shadow-sm placeholder:text-ink-subtle focus:border-marquee focus:outline-none focus:ring-2 focus:ring-marquee/20"
          />
          <p className="text-right text-xs text-ink-subtle">{description.length}/5000</p>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Input
            label="Date & time"
            type="datetime-local"
            value={eventDate}
            onChange={(e) => setEventDate(e.target.value)}
            required
          />
          <Input
            label="Ticket price (₹)"
            type="number"
            min="0"
            step="0.01"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            required
          />
        </div>

        <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <Input
              label="Poster URL or local path (optional)"
              type="text"
              value={posterUrl}
              onChange={(e) => setPosterUrl(e.target.value)}
              placeholder="/posters/events/event-name.webp or https://…"
            />
          </div>
          <div className="space-y-1">
            <div className="h-20 overflow-hidden rounded-lg border border-hairline">
              <EventPoster
                posterUrl={posterUrl.trim() || null}
                category={category}
                title={name || 'Preview'}
              />
            </div>
            <p className="text-[11px] text-ink-subtle">
              Category poster used if blank
            </p>
          </div>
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
          <p className="rounded-lg border border-hairline bg-canvas px-3 py-2 text-xs text-ink-muted">
            Seat inventory cannot be overwritten here. Use{' '}
            <strong className="text-ink">Add seats</strong> to increase
            availability safely. Event date cannot be changed once any booking
            exists.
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
