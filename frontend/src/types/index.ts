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

export const INDIAN_CITIES = [
  'Mumbai',
  'Bengaluru',
  'Delhi NCR',
  'Hyderabad',
  'Chennai',
  'Pune',
  'Kolkata',
  'Ahmedabad',
] as const;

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
  city: string;
  state: string;
  country: string;
  posterUrl: string | null;
  description?: string | null;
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
    city: string;
    state: string;
    country: string;
    posterUrl?: string | null;
    category: EventCategory;
    eventDate: string;
    deletedAt?: string | null;
    availableSeats?: number;
  };
}
