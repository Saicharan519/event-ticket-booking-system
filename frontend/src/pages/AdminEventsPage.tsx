import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Armchair,
  CheckCircle2,
  MapPin,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { deleteEventApi, listEventsApi } from '../api/events.api';
import { ApiError } from '../api/client';
import type { EventItem } from '../types';
import { formatCurrency, formatDateTime } from '../utils/format';
import { Button } from '../components/common/Button';
import { EmptyState } from '../components/common/EmptyState';
import { EventPoster } from '../components/common/EventPoster';
import { Modal } from '../components/common/Modal';
import { EventFormModal } from '../components/events/EventFormModal';
import { AddSeatsModal } from '../components/events/AddSeatsModal';

export function AdminEventsPage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [searchText, setSearchText] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<EventItem | null>(null);
  const [seatsEvent, setSeatsEvent] = useState<EventItem | null>(null);
  const [deletingEvent, setDeletingEvent] = useState<EventItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadEvents = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await listEventsApi();
      setEvents(response.events);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Failed to load events.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadEvents();
  }, [loadEvents]);

  const stats = useMemo(() => {
    const totalSeats = events.reduce((sum, e) => sum + e.availableSeats, 0);
    const soldOutCount = events.filter((e) => e.availableSeats === 0).length;
    const citiesCount = new Set(events.map((e) => e.city.toLowerCase())).size;
    return { total: events.length, totalSeats, soldOutCount, citiesCount };
  }, [events]);

  const filteredEvents = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    if (!q) return events;
    return events.filter(
      (e) =>
        e.name.toLowerCase().includes(q) ||
        e.eventCode.toLowerCase().includes(q) ||
        e.city.toLowerCase().includes(q) ||
        e.venue.toLowerCase().includes(q)
    );
  }, [events, searchText]);

  const handleOpenCreate = () => {
    setEditingEvent(null);
    setFormOpen(true);
  };

  const handleOpenEdit = (event: EventItem) => {
    setEditingEvent(event);
    setFormOpen(true);
  };

  const handleSaved = (message: string) => {
    setSuccessMessage(message);
    void loadEvents();
  };

  const handleConfirmDelete = async () => {
    if (!deletingEvent) return;
    setDeleting(true);
    setError(null);
    try {
      await deleteEventApi(deletingEvent.id);
      setSuccessMessage(`Deleted event "${deletingEvent.name}".`);
      setDeletingEvent(null);
      await loadEvents();
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Failed to delete event.'
      );
      setDeletingEvent(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <main className="mx-auto max-w-[1600px] px-4 py-10 sm:px-8 lg:px-12">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-ink">
            Manage events
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Create upcoming shows, update locations and ₹ pricing, and add
            seats safely.
          </p>
        </div>
        <Button onClick={handleOpenCreate}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Create event</span>
        </Button>
      </div>

      {/* Compact single-row summary strip */}
      <section className="mb-6 grid grid-cols-2 divide-x divide-hairline overflow-hidden rounded-xl border border-hairline bg-surface lg:grid-cols-4">
        <div className="p-4 sm:p-5">
          <p className="text-xs font-medium text-ink-muted">Upcoming events</p>
          <p className="mt-1 font-display text-2xl font-extrabold tabular-nums text-ink">
            {stats.total}
          </p>
        </div>
        <div className="p-4 sm:p-5">
          <p className="text-xs font-medium text-ink-muted">Available seats</p>
          <p className="mt-1 font-display text-2xl font-extrabold tabular-nums text-status-open">
            {stats.totalSeats.toLocaleString('en-IN')}
          </p>
        </div>
        <div className="border-t border-hairline p-4 sm:p-5 lg:border-t-0">
          <p className="text-xs font-medium text-ink-muted">Sold out</p>
          <p className="mt-1 font-display text-2xl font-extrabold tabular-nums text-marquee">
            {stats.soldOutCount}
          </p>
        </div>
        <div className="border-t border-hairline p-4 sm:p-5 lg:border-t-0">
          <p className="text-xs font-medium text-ink-muted">Cities covered</p>
          <p className="mt-1 font-display text-2xl font-extrabold tabular-nums text-ink">
            {stats.citiesCount}
          </p>
        </div>
      </section>

      {successMessage && (
        <div
          role="status"
          className="mb-5 flex items-center gap-2 rounded-xl border border-teal-200 bg-teal-50 px-4 py-3 text-sm font-medium text-teal-900"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-status-open" aria-hidden="true" />
          <span>{successMessage}</span>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="mb-5 rounded-xl border border-rose-200 bg-marquee-soft px-4 py-3 text-sm text-marquee"
        >
          {error}
        </div>
      )}

      <div className="relative mb-4 max-w-md">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-subtle"
          aria-hidden="true"
        />
        <input
          type="search"
          aria-label="Filter events"
          placeholder="Filter by name, code, city, or venue..."
          value={searchText}
          onChange={(e) => setSearchText(e.target.value)}
          className="block w-full rounded-lg border border-hairline bg-surface py-2 pl-9 pr-3.5 text-sm text-ink placeholder:text-ink-subtle focus:border-marquee"
        />
      </div>

      {loading ? (
        <div className="space-y-3 rounded-xl border border-hairline bg-surface p-5">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="ep-skeleton h-12 w-full rounded-lg" />
          ))}
        </div>
      ) : filteredEvents.length === 0 ? (
        <EmptyState
          title="No upcoming events"
          description="Create your first event to open ticket bookings."
          action={
            <Button onClick={handleOpenCreate}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Create event</span>
            </Button>
          }
        />
      ) : (
        <>
          {/* Mobile stacked cards */}
          <div className="space-y-3 md:hidden">
            {filteredEvents.map((event) => (
              <article
                key={event.id}
                className="rounded-xl border border-hairline bg-surface p-4"
              >
                <div className="flex gap-3">
                  <div className="h-14 w-20 shrink-0 overflow-hidden rounded-lg">
                    <EventPoster
                      posterUrl={event.posterUrl}
                      category={event.category}
                      title={event.name}
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold text-ink">{event.name}</p>
                    <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-ink-muted">
                      <MapPin className="h-3 w-3 shrink-0 text-marquee" aria-hidden="true" />
                      {event.city}, {event.state}
                    </p>
                    <p className="mt-0.5 text-xs text-ink-subtle">
                      {formatDateTime(event.eventDate)}
                    </p>
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between border-t border-hairline pt-2.5 text-sm">
                  <span className="font-bold tabular-nums text-ink">
                    {formatCurrency(event.price)}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold tabular-nums ${
                      event.availableSeats === 0
                        ? 'bg-slate-100 text-status-closed'
                        : event.availableSeats <= 10
                          ? 'bg-amber-50 text-status-low'
                          : 'bg-teal-50 text-status-open'
                    }`}
                  >
                    {event.availableSeats} seats
                  </span>
                </div>

                <div className="mt-3 flex flex-wrap gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => handleOpenEdit(event)}
                  >
                    <Pencil className="h-3 w-3" aria-hidden="true" />
                    <span>Edit</span>
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setSeatsEvent(event)}
                  >
                    <Armchair className="h-3 w-3" aria-hidden="true" />
                    <span>Add seats</span>
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-marquee hover:bg-marquee-soft hover:text-marquee"
                    onClick={() => setDeletingEvent(event)}
                  >
                    <Trash2 className="h-3 w-3" aria-hidden="true" />
                    <span>Delete</span>
                  </Button>
                </div>
              </article>
            ))}
          </div>

          {/* Desktop management table */}
          <div className="hidden overflow-hidden rounded-xl border border-hairline bg-surface md:block">
            <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-hairline text-left text-sm">
              <thead className="bg-canvas text-xs font-semibold text-ink-muted">
                <tr>
                  <th className="px-4 py-3">Event</th>
                  <th className="px-4 py-3">Location</th>
                  <th className="px-4 py-3">Date &amp; time</th>
                  <th className="px-4 py-3">Price</th>
                  <th className="px-4 py-3 text-center">Seats</th>
                  <th className="px-6 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {filteredEvents.map((event) => (
                  <tr key={event.id} className="transition hover:bg-canvas/70">
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-14 shrink-0 overflow-hidden rounded-md">
                          <EventPoster
                            posterUrl={event.posterUrl}
                            category={event.category}
                            title={event.name}
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-ink">{event.name}</p>
                          <p className="text-xs text-ink-subtle">
                            {event.eventCode} ·{' '}
                            {event.category.charAt(0) +
                              event.category.slice(1).toLowerCase()}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="flex items-center gap-1 font-medium text-ink">
                        <MapPin className="h-3 w-3 shrink-0 text-marquee" aria-hidden="true" />
                        <span>
                          {event.city}, {event.state}
                        </span>
                      </p>
                      <p className="text-xs text-ink-muted">{event.venue}</p>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-ink-muted">
                      {formatDateTime(event.eventDate)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 font-semibold tabular-nums text-ink">
                      {formatCurrency(event.price)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-center">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold tabular-nums ${
                          event.availableSeats === 0
                            ? 'bg-slate-100 text-status-closed'
                            : event.availableSeats <= 10
                              ? 'bg-amber-50 text-status-low'
                              : 'bg-teal-50 text-status-open'
                        }`}
                      >
                        {event.availableSeats}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-6 py-3.5 text-right">
                      <div className="flex justify-end gap-1.5">
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => handleOpenEdit(event)}
                        >
                          <Pencil className="h-3 w-3" aria-hidden="true" />
                          <span>Edit</span>
                        </Button>
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => setSeatsEvent(event)}
                        >
                          <Armchair className="h-3 w-3" aria-hidden="true" />
                          <span>Add seats</span>
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-marquee hover:bg-marquee-soft hover:text-marquee"
                          onClick={() => setDeletingEvent(event)}
                        >
                          <Trash2 className="h-3 w-3" aria-hidden="true" />
                          <span>Delete</span>
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        </>
      )}

      <EventFormModal
        open={formOpen}
        editingEvent={editingEvent}
        onClose={() => setFormOpen(false)}
        onSaved={handleSaved}
      />

      <AddSeatsModal
        event={seatsEvent}
        onClose={() => setSeatsEvent(null)}
        onAdded={handleSaved}
      />

      <Modal
        open={Boolean(deletingEvent)}
        title="Delete event?"
        onClose={() => setDeletingEvent(null)}
      >
        {deletingEvent && (
          <div className="space-y-4">
            <p className="text-sm leading-relaxed text-ink-muted">
              Remove{' '}
              <span className="font-semibold text-ink">
                {deletingEvent.name}
              </span>{' '}
              from upcoming listings? Existing booking history will be preserved.
            </p>
            <div className="flex justify-end gap-2">
              <Button
                variant="secondary"
                onClick={() => setDeletingEvent(null)}
              >
                Cancel
              </Button>
              <Button
                variant="danger"
                loading={deleting}
                onClick={() => void handleConfirmDelete()}
              >
                Confirm delete
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </main>
  );
}
