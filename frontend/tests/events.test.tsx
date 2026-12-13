import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { EventsPage } from '../src/pages/EventsPage';
import { CityProvider } from '../src/context/CityContext';
import { ToastProvider } from '../src/context/ToastContext';
import { formatCurrency } from '../src/utils/format';
import type { EventItem } from '../src/types';

function makeEvent(overrides: Partial<EventItem> = {}): EventItem {
  const future = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
  return {
    id: 'evt-1',
    eventCode: 'CONC-MUM-01',
    name: 'Summer Rock Fest',
    venue: 'Mahalaxmi Arena',
    city: 'Mumbai',
    state: 'Maharashtra',
    country: 'India',
    posterUrl: null,
    category: 'CONCERT',
    eventDate: future,
    price: '1499.00',
    availableSeats: 20,
    createdAt: future,
    updatedAt: future,
    ...overrides,
  };
}

function renderEventsPage() {
  localStorage.setItem('eventpass_token', 'fake.token');
  return render(
    <ToastProvider>
      <MemoryRouter>
        <CityProvider>
          <EventsPage />
        </CityProvider>
      </MemoryRouter>
    </ToastProvider>
  );
}

describe('EventsPage & Booking Flow (INR & Location)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('displays upcoming events with location and disables Book button for sold-out and started events', async () => {
    const pastIso = new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString();
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          events: [
            makeEvent({ id: 'e1', name: 'Open Show', availableSeats: 10, city: 'Mumbai' }),
            makeEvent({ id: 'e2', name: 'Sold Out Show', availableSeats: 0, city: 'Pune' }),
            makeEvent({ id: 'e3', name: 'Started Show', eventDate: pastIso, availableSeats: 5 }),
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    );

    renderEventsPage();

    expect((await screen.findAllByText('Open Show')).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('Sold Out Show')).toBeInTheDocument();
    expect(screen.getByText('Started Show')).toBeInTheDocument();
    expect(screen.getAllByText(/Mumbai, Maharashtra/i).length).toBeGreaterThanOrEqual(1);

    const bookBtn = screen.getByRole('button', { name: /^book tickets$/i });
    expect(bookBtn).toBeEnabled();
    expect(screen.getByRole('button', { name: /sold out/i })).toBeDisabled();
    expect(screen.getByRole('button', { name: /started/i })).toBeDisabled();
  });

  it('calls /api/events/search with name, city, and category filters and shows empty state when no events match', async () => {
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
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ events: [] }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })
      );

    renderEventsPage();
    await screen.findAllByText('Summer Rock Fest');

    await user.type(screen.getByLabelText(/event name/i), 'jazz');
    await user.selectOptions(screen.getByLabelText(/city/i), 'Hyderabad');
    await user.click(screen.getByRole('button', { name: /^music$/i }));
    await user.click(screen.getByRole('button', { name: /^search$/i }));

    await waitFor(() => {
      expect(fetchSpy).toHaveBeenLastCalledWith(
        expect.stringContaining('/events/search?name=jazz&city=Hyderabad&category=CONCERT'),
        expect.anything()
      );
    });
    expect(await screen.findByText(/no events match/i)).toBeInTheDocument();
  });

  it('opens Book modal, increments quantity with stepper, previews INR total, and shows Booking Confirmed receipt', async () => {
    const user = userEvent.setup();
    const event = makeEvent({ price: '500.00', availableSeats: 10 });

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
              id: 'b-confirm-1',
              eventId: event.id,
              ticketCount: 3,
              unitPriceAtBooking: '500.00',
              totalPrice: '1500.00',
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

    await user.click(screen.getByRole('button', { name: /increase tickets/i }));
    await user.click(screen.getByRole('button', { name: /increase tickets/i }));

    expect(screen.getAllByText(formatCurrency(1500)).length).toBeGreaterThanOrEqual(1);

    await user.click(screen.getByRole('button', { name: /confirm booking/i }));

    expect(await screen.findByRole('heading', { name: /booking confirmed/i })).toBeInTheDocument();
    expect(screen.getByText('b-confirm-1')).toBeInTheDocument();
    expect(await screen.findByText(/only 7 tickets left/i)).toBeInTheDocument();
  });

  it('cycles featured events in the slider using next and previous controls', async () => {
    const user = userEvent.setup();
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          events: [
            makeEvent({ id: 'feat-1', name: 'Mumbai Symphony Live', city: 'Mumbai' }),
            makeEvent({ id: 'feat-2', name: 'Bengaluru Tech Gala', city: 'Bengaluru' }),
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    );

    renderEventsPage();

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Mumbai Symphony Live' })
    ).toBeInTheDocument();
    expect(screen.getByText('1 / 2')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /next featured event/i }));

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Bengaluru Tech Gala' })
    ).toBeInTheDocument();
    expect(screen.getByText('2 / 2')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /previous featured event/i }));

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Mumbai Symphony Live' })
    ).toBeInTheDocument();
  });
});
