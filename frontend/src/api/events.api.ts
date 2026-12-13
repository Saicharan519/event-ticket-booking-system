import type { EventCategory, EventItem } from '../types';
import { apiRequest } from './client';

export interface EventSearchParams {
  name?: string;
  venue?: string;
  city?: string;
  category?: EventCategory | '';
  startDate?: string;
  endDate?: string;
  minPrice?: string;
  maxPrice?: string;
}

export interface CreateEventPayload {
  eventCode: string;
  name: string;
  venue: string;
  city: string;
  state: string;
  country: string;
  posterUrl?: string | null;
  description?: string | null;
  category: EventCategory;
  eventDate: string;
  price: number;
  availableSeats: number;
}

export interface UpdateEventPayload {
  eventCode?: string;
  name?: string;
  venue?: string;
  city?: string;
  state?: string;
  country?: string;
  posterUrl?: string | null;
  description?: string | null;
  category?: EventCategory;
  eventDate?: string;
  price?: number;
}

export function listEventsApi(): Promise<{ events: EventItem[] }> {
  return apiRequest<{ events: EventItem[] }>('/events');
}

export function searchEventsApi(
  params: EventSearchParams
): Promise<{ events: EventItem[] }> {
  const qs = new URLSearchParams();
  if (params.name?.trim()) qs.set('name', params.name.trim());
  if (params.venue?.trim()) qs.set('venue', params.venue.trim());
  if (params.city?.trim()) qs.set('city', params.city.trim());
  if (params.category) qs.set('category', params.category);
  if (params.startDate) {
    qs.set('startDate', new Date(params.startDate).toISOString());
  }
  if (params.endDate) {
    qs.set('endDate', new Date(params.endDate).toISOString());
  }
  if (params.minPrice?.trim()) qs.set('minPrice', params.minPrice.trim());
  if (params.maxPrice?.trim()) qs.set('maxPrice', params.maxPrice.trim());

  const query = qs.toString();
  return apiRequest<{ events: EventItem[] }>(
    query ? `/events/search?${query}` : '/events/search'
  );
}

export function createEventApi(
  payload: CreateEventPayload
): Promise<{ event: EventItem }> {
  return apiRequest<{ event: EventItem }>('/events', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateEventApi(
  id: string,
  payload: UpdateEventPayload
): Promise<{ event: EventItem }> {
  return apiRequest<{ event: EventItem }>(`/events/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export function deleteEventApi(
  id: string
): Promise<{ message: string; id: string }> {
  return apiRequest<{ message: string; id: string }>(`/events/${id}`, {
    method: 'DELETE',
  });
}

export function addSeatsApi(
  id: string,
  seats: number
): Promise<{ event: { id: string; eventCode: string; availableSeats: number } }> {
  return apiRequest(`/events/${id}/add-seats`, {
    method: 'POST',
    body: JSON.stringify({ seats }),
  });
}
