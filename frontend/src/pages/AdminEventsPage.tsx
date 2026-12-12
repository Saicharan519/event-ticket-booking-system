import { useCallback, useEffect, useState } from 'react';
import { deleteEventApi, listEventsApi } from '../api/events.api';
import { ApiError } from '../api/client';
import type { EventItem } from '../types';
import { formatCurrency, formatDateTime } from '../utils/format';
import { Badge } from '../components/common/Badge';
import { Button } from '../components/common/Button';
import { EmptyState } from '../components/common/EmptyState';
import { Modal } from '../components/common/Modal';
import { Spinner } from '../components/common/Spinner';
import { EventFormModal } from '../components/events/EventFormModal';
import { AddSeatsModal } from '../components/events/AddSeatsModal';

export function AdminEventsPage() {
  const [events, setEvents] = useState<EventItem[]>([]);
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
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Manage Events
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Create, edit, add seats, and remove upcoming events.
          </p>
        </div>
        <Button onClick={handleOpenCreate}>+ Create Event</Button>
      </div>

      {successMessage && (
        <div
          role="status"
          className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
        >
          {successMessage}
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          {error}
        </div>
      )}

      {loading ? (
        <Spinner label="Loading events..." />
      ) : events.length === 0 ? (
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
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Date &amp; Time</th>
                  <th className="px-4 py-3">Price</th>
                  <th className="px-4 py-3">Seats</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {events.map((event) => (
                  <tr key={event.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-slate-900">
                        {event.name}
                      </p>
                      <p className="text-xs text-slate-500">
                        {event.eventCode} · {event.venue}
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <Badge tone="indigo">{event.category}</Badge>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-slate-600">
                      {formatDateTime(event.eventDate)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 font-medium text-slate-900">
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
