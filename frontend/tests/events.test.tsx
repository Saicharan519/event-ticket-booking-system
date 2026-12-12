import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { EventsPage } from '../src/pages/EventsPage';
import type { EventItem } from '../src/types';

function makeEvent(overrides: Partial<EventItem> = {}): EventItem {
  const future = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
  return {
    id: 'evt-1',
    eventCode: 'CONC-2027-01',
    name: 'Summer Rock Fest',
    venue: 'Grand Arena',
    category: 'CONCERT',
    eventDate: future,
    price: '75.00',
    availableSeats: 20,
    createdAt: future,
    updatedAt: future,
    ...overrides,
  };
}

function renderEventsPage() {
  localStorage.setItem('eventpass_token', 'fake.token');
  return render(
    <MemoryRouter>
      <EventsPage />
    </MemoryRouter>
  );
}

describe('EventsPage & Booking Flow', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('displays upcoming events and disables Book button for sold-out and started events', async () => {
    const pastIso = new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString();
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          events: [
            makeEvent({ id: 'e1', name: 'Open Show', availableSeats: 10 }),
            makeEvent({ id: 'e2', name: 'Sold Out Show', availableSeats: 0 }),
            makeEvent({ id: 'e3', name: 'Started Show', eventDate: pastIso, availableSeats: 5 }),
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    );

    renderEventsPage();

    expect(await screen.findByText('Open Show')).toBeInTheDocument();
    expect(screen.getByText('Sold Out Show')).toBeInTheDocument();
    expect(screen.getByText('Started Show')).toBeInTheDocument();

    const bookBtn = screen.getByRole('button', { name: /^book tickets$/i });
    expect(bookBtn).toBeEnabled();
    expect(screen.getByRole('button', { name: /sold out/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: /started/i })).toBeDisabled();
  });

  it('calls /api/events/search with filters and shows empty state when no events match', async () => {
    const user = userEvent.setup();
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ events: [makeEvent()] }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ events: [] }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })
      );

    renderEventsPage();
    await screen.findByText('Summer Rock Fest');

    await user.type(screen.getByLabelText(/event name/i), 'jazz');
    await user.selectOptions(screen.getByLabelText(/category/i), 'CONCERT');
    await user.click(screen.getByRole('button', { name: /search/i }));

    await waitFor(() => {
      expect(fetchSpy).toHaveBeenLastCalledWith(
        expect.stringContaining('/events/search?name=jazz&category=CONCERT'),
        expect.anything()
      );
    });
    expect(await screen.findByText(/no events match/i)).toBeInTheDocument();
  });

  it('opens Book modal, previews total price, books tickets, and refreshes events', async () => {
    const user = userEvent.setup();
    const event = makeEvent({ price: '25.50', availableSeats: 10 });

    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ events: [event] }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            booking: {
              id: 'b1',
              eventId: event.id,
              ticketCount: 3,
              unitPriceAtBooking: '25.50',
              totalPrice: '76.50',
              status: 'CONFIRMED',
              bookedAt: new Date().toISOString(),
              cancelledAt: null,
              event: { ...event, availableSeats: 7 },
            },
          }),
          { status: 201, headers: { 'Content-Type': 'application/json' } }
        )
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ events: [{ ...event, availableSeats: 7 }] }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })
      );

    renderEventsPage();
    await user.click(await screen.findByRole('button', { name: /^book tickets$/i }));

    const qtyInput = screen.getByLabelText(/number of tickets/i);
    await user.clear(qtyInput);
    await user.type(qtyInput, '3');

    expect(screen.getByText(/\$76\.50/)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /confirm booking/i }));

    expect(await screen.findByText(/booked 3 ticket/i)).toBeInTheDocument();
    expect(await screen.findByText(/7 seats left/i)).toBeInTheDocument();
  });
});
