import type { BookingItem } from '../types';
import { apiRequest } from './client';

export function bookTicketsApi(
  eventId: string,
  tickets: number
): Promise<{ booking: BookingItem }> {
  return apiRequest<{ booking: BookingItem }>(`/events/${eventId}/book`, {
    method: 'POST',
    body: JSON.stringify({ tickets }),
  });
}

export function getMyBookingsApi(): Promise<{ bookings: BookingItem[] }> {
  return apiRequest<{ bookings: BookingItem[] }>('/bookings/me');
}

export function cancelBookingApi(
  bookingId: string
): Promise<{ booking: Partial<BookingItem> }> {
  return apiRequest<{ booking: Partial<BookingItem> }>(
    `/bookings/${bookingId}/cancel`,
    { method: 'POST' }
  );
}
