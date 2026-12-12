export type Role = 'USER' | 'ADMIN';

export type EventCategory =
  | 'CONCERT'
  | 'CONFERENCE'
  | 'SPORTS'
  | 'THEATRE'
  | 'OTHER';

export const EVENT_CATEGORIES: EventCategory[] = [
  'CONCERT',
  'CONFERENCE',
  'SPORTS',
  'THEATRE',
  'OTHER',
];

export type BookingStatus = 'CONFIRMED' | 'CANCELLED';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface EventItem {
  id: string;
  eventCode: string;
  name: string;
  venue: string;
  category: EventCategory;
  eventDate: string;
  price: string;
  availableSeats: number;
  createdAt: string;
  updatedAt: string;
}

export interface BookingItem {
  id: string;
  eventId: string;
  ticketCount: number;
  unitPriceAtBooking: string;
  totalPrice: string;
  status: BookingStatus;
  bookedAt: string;
  cancelledAt: string | null;
  event: {
    id: string;
    eventCode: string;
    name: string;
    venue: string;
    category: EventCategory;
    eventDate: string;
    deletedAt?: string | null;
    availableSeats?: number;
  };
}
