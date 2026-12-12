import { useCallback, useEffect, useMemo, useState } from 'react';
import { deleteEventApi, listEventsApi } from '../api/events.api';
import { ApiError } from '../api/client';
import type { EventItem } from '../types';
import { formatCurrency, formatDateTime } from '../utils/format';
import { Badge } from '../components/common/Badge';
import { Button } from '../components/common/Button';
import { EmptyState } from '../components/common/EmptyState';
import { EventPoster } from '../components/common/EventPoster';
import { Modal } from '../components/common/Modal';
import { Spinner } from '../components/common/Spinner';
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
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Manage Events
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Create, edit locations &amp; pricing (₹), add seats, and manage
            upcoming shows.
          </p>
        </div>
        <Button onClick={handleOpenCreate}>+ Create Event</Button>
      </div>

      {/* KPI Strip */}
      <section className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-medium text-slate-500">Upcoming Events</p>
          <p className="mt-1 font-display text-2xl font-extrabold text-slate-900">
            {stats.total}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-medium text-slate-500">Available Seats</p>
          <p className="mt-1 font-display text-2xl font-extrabold text-emerald-700">
            {stats.totalSeats.toLocaleString('en-IN')}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-medium text-slate-500">Sold Out</p>
          <p className="mt-1 font-display text-2xl font-extrabold text-rose-600">
            {stats.soldOutCount}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="text-xs font-medium text-slate-500">Cities Covered</p>
          <p className="mt-1 font-display text-2xl font-extrabold text-indigo-700">
            {stats.citiesCount}
          </p>
        </div>
      </section>

      {successMessage && (
        <div
          role="status"
          className="mb-5 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800"
        >
          {successMessage}
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="mb-5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          {error}
        </div>
      )}

      <div className="mb-4">
        <input
          type="search"
          aria-label="Filter events"
          placeholder="Filter by event name, code, city, or venue..."
          value={searchText}
          onChange={(e) => setSearchText(e.target.value)}
          className="block w-full max-w-md rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm text-slate-900 shadow-sm placeholder:text-slate-400 focus:border-rose-400 focus:outline-none focus:ring-2 focus:ring-rose-100"
        />
      </div>

      {loading ? (
        <Spinner label="Loading events..." />
      ) : filteredEvents.length === 0 ? (
        <EmptyState
          title="No upcoming events"
          description="Create your first event to open ticket bookings."
          action={<Button onClick={handleOpenCreate}>+ Create Event</Button>}
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-3">Event</th>
                  <th className="px-4 py-3">Location</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Date &amp; Time</th>
                  <th className="px-4 py-3">Price</th>
                  <th className="px-4 py-3">Seats</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredEvents.map((event) => (
                  <tr key={event.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-14 shrink-0 overflow-hidden rounded-lg">
                          <EventPoster
                            posterUrl={event.posterUrl}
                            category={event.category}
                            title={event.name}
                          />
                        </div>
                        <div>
                          <p className="font-semibold text-slate-900">
                            {event.name}
                          </p>
                          <p className="font-mono text-[11px] text-slate-400">
                            {event.eventCode}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-medium text-slate-800">
                        {event.city}, {event.state}
                      </p>
                      <p className="text-xs text-slate-500">{event.venue}</p>
                    </td>
                    <td className="px-4 py-3.5">
                      <Badge tone="indigo">{event.category}</Badge>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-slate-600">
                      {formatDateTime(event.eventDate)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 font-semibold tabular-nums text-slate-900">
                      {formatCurrency(event.price)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5">
                      <Badge
                        tone={event.availableSeats === 0 ? 'rose' : 'emerald'}
                      >
                        {event.availableSeats}
                      </Badge>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-right">
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => handleOpenEdit(event)}
                        >
                          Edit
                        </Button>
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => setSeatsEvent(event)}
                        >
                          Add Seats
                        </Button>
                        <Button
                          variant="danger"
                          size="sm"
                          onClick={() => setDeletingEvent(event)}
                        >
                          Delete
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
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
        title="Delete Event"
        onClose={() => setDeletingEvent(null)}
      >
        {deletingEvent && (
          <div className="space-y-4">
            <p className="text-sm text-slate-600">
              Delete{' '}
              <span className="font-semibold text-slate-900">
                {deletingEvent.name}
              </span>
              ? The event will be hidden from upcoming listings, while existing
              booking history will be preserved.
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
