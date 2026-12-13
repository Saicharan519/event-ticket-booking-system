import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { MyBookingsPage } from '../src/pages/MyBookingsPage';
import { AdminEventsPage } from '../src/pages/AdminEventsPage';
import { ToastProvider } from '../src/context/ToastContext';
import { formatCurrency } from '../src/utils/format';
import type { BookingItem, EventItem } from '../src/types';

const futureIso = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
const pastIso = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString();

function makeBooking(overrides: Partial<BookingItem> = {}): BookingItem {
  return {
    id: 'b-1',
    eventId: 'e-1',
    ticketCount: 2,
    unitPriceAtBooking: '1000.00',
    totalPrice: '2000.00',
    status: 'CONFIRMED',
    bookedAt: new Date().toISOString(),
    cancelledAt: null,
    event: {
      id: 'e-1',
      eventCode: 'CONC-MUM-1',
      name: 'Rock Live',
      venue: 'Arena',
      city: 'Mumbai',
      state: 'Maharashtra',
      country: 'India',
      posterUrl: null,
      category: 'CONCERT',
      eventDate: futureIso,
      deletedAt: null,
    },
    ...overrides,
  };
}

function makeEvent(overrides: Partial<EventItem> = {}): EventItem {
  return {
    id: 'e-1',
    eventCode: 'CONC-MUM-1',
    name: 'Rock Live',
    venue: 'Arena',
    city: 'Mumbai',
    state: 'Maharashtra',
    country: 'India',
    posterUrl: null,
    category: 'CONCERT',
    eventDate: futureIso,
    price: '1000.00',
    availableSeats: 100,
    createdAt: futureIso,
    updatedAt: futureIso,
    ...overrides,
  };
}

describe('MyBookingsPage (INR & Tabs)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    localStorage.setItem('eventpass_token', 'fake.token');
  });

  it('shows historical INR prices and renders Cancel button only on upcoming CONFIRMED bookings', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          bookings: [
            makeBooking({ id: 'b-upcoming', totalPrice: '2000.00', status: 'CONFIRMED' }),
            makeBooking({
              id: 'b-cancelled',
              totalPrice: '800.00',
              status: 'CANCELLED',
              cancelledAt: new Date().toISOString(),
            }),
            makeBooking({
              id: 'b-past',
              totalPrice: '1200.00',
              status: 'CONFIRMED',
              event: {
                id: 'e-2',
                eventCode: 'PAST-1',
                name: 'Past Show',
                venue: 'Old Hall',
                city: 'Chennai',
                state: 'Tamil Nadu',
                country: 'India',
                posterUrl: null,
                category: 'THEATRE',
                eventDate: pastIso,
                deletedAt: null,
              },
            }),
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    );

    render(
      <ToastProvider>
        <MemoryRouter>
          <MyBookingsPage />
        </MemoryRouter>
      </ToastProvider>
    );

    expect(await screen.findByText(formatCurrency(2000))).toBeInTheDocument();
    expect(screen.getByText(formatCurrency(800))).toBeInTheDocument();
    expect(screen.getByText(formatCurrency(1200))).toBeInTheDocument();

    const cancelButtons = screen.getAllByRole('button', { name: /cancel booking/i });
    expect(cancelButtons).toHaveLength(1);
  });

  it('confirms cancellation and refreshes bookings list', async () => {
    const user = userEvent.setup();
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ bookings: [makeBooking()] }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            booking: { id: 'b-1', status: 'CANCELLED', cancelledAt: new Date().toISOString() },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            bookings: [
              makeBooking({
                status: 'CANCELLED',
                cancelledAt: new Date().toISOString(),
              }),
            ],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        )
      );

    render(
      <ToastProvider>
        <MemoryRouter>
          <MyBookingsPage />
        </MemoryRouter>
      </ToastProvider>
    );

    await user.click(await screen.findByRole('button', { name: /cancel booking/i }));
    await user.click(screen.getByRole('button', { name: /yes, cancel booking/i }));

    expect(await screen.findByText(/booking cancelled/i)).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.queryByRole('button', { name: /^cancel booking$/i })).not.toBeInTheDocument();
    });
  });
});

describe('AdminEventsPage (Location & Inventory)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    localStorage.setItem('eventpass_token', 'admin.token');
  });

  it('shows city/state, omits availableSeats in Edit mode, and allows Add Seats separately', async () => {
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
        new Response(
          JSON.stringify({ event: { id: 'e-1', eventCode: 'CONC-MUM-1', availableSeats: 150 } }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        )
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ events: [makeEvent({ availableSeats: 150 })] }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })
      );

    render(
      <ToastProvider>
        <MemoryRouter>
          <AdminEventsPage />
        </MemoryRouter>
      </ToastProvider>
    );

    expect(await screen.findAllByText('Rock Live')).not.toHaveLength(0);
    expect(screen.getAllByText('Mumbai, Maharashtra')).not.toHaveLength(0);

    // Open Edit modal -> availableSeats must NOT exist
    await user.click(screen.getAllByRole('button', { name: /edit/i })[0]);
    expect(screen.getByRole('heading', { name: /edit event/i })).toBeInTheDocument();
    expect(screen.queryByLabelText(/available seats/i)).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /^cancel$/i }));

    // Open Add Seats modal -> click +50 quick chip and confirm
    await user.click(screen.getAllByRole('button', { name: /add seats/i })[0]);
    await user.click(screen.getByRole('button', { name: '+50' }));
    await user.click(screen.getByRole('button', { name: /confirm add seats/i }));

    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledWith(
        expect.stringContaining('/events/e-1/add-seats'),
        expect.objectContaining({ method: 'POST', body: JSON.stringify({ seats: 50 }) })
      );
    });
    expect(await screen.findByText(/added 50 seats/i)).toBeInTheDocument();
  });
});
