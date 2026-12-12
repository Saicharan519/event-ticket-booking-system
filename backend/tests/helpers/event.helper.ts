import { EventCategory, Prisma, type Event, type PrismaClient } from '@prisma/client';

export function futureDate(daysFromNow = 7): Date {
  return new Date(Date.now() + daysFromNow * 24 * 60 * 60 * 1000);
}

export function pastDate(daysAgo = 2): Date {
  return new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000);
}

export async function createTestEvent(
  prisma: PrismaClient,
  overrides: {
    eventCode?: string;
    name?: string;
    venue?: string;
    city?: string;
    state?: string;
    country?: string;
    posterUrl?: string | null;
    category?: EventCategory;
    eventDate?: Date;
    price?: string | number;
    availableSeats?: number;
    deletedAt?: Date | null;
  } = {}
): Promise<Event> {
  const uniqueSuffix = Math.random().toString(36).slice(2, 8).toUpperCase();
  return prisma.event.create({
    data: {
      eventCode: (overrides.eventCode ?? `EVT-${uniqueSuffix}`).trim().toUpperCase(),
      name: overrides.name ?? 'Sample Event',
      venue: overrides.venue ?? 'Main Arena',
      city: overrides.city ?? 'Mumbai',
      state: overrides.state ?? 'Maharashtra',
      country: overrides.country ?? 'India',
      posterUrl: overrides.posterUrl ?? null,
      category: overrides.category ?? EventCategory.CONCERT,
      eventDate: overrides.eventDate ?? futureDate(10),
      price: new Prisma.Decimal(overrides.price ?? '999.00'),
      availableSeats: overrides.availableSeats ?? 100,
      deletedAt: overrides.deletedAt ?? null,
    },
  });
}
