import { Prisma, type Event, type PrismaClient } from '@prisma/client';
import { prisma as defaultPrisma } from '../../config/prisma.js';
import { ConflictError, NotFoundError } from '../../errors/app-error.js';
import type {
  CreateEventInput,
  SearchEventsQuery,
  UpdateEventInput,
} from './event.schema.js';

export interface EventDto {
  id: string;
  eventCode: string;
  name: string;
  venue: string;
  city: string;
  state: string;
  country: string;
  posterUrl: string | null;
  description: string | null;
  category: string;
  eventDate: string;
  price: string;
  availableSeats: number;
  createdAt: string;
  updatedAt: string;
}

export function toEventDto(event: Event): EventDto {
  return {
    id: event.id,
    eventCode: event.eventCode,
    name: event.name,
    venue: event.venue,
    city: event.city,
    state: event.state,
    country: event.country,
    posterUrl: event.posterUrl,
    description: event.description,
    category: event.category,
    eventDate: event.eventDate.toISOString(),
    price: event.price.toFixed(2),
    availableSeats: event.availableSeats,
    createdAt: event.createdAt.toISOString(),
    updatedAt: event.updatedAt.toISOString(),
  };
}

export class EventService {
  constructor(private readonly db: PrismaClient = defaultPrisma) {}

  async create(input: CreateEventInput): Promise<EventDto> {
    try {
      const event = await this.db.event.create({
        data: {
          eventCode: input.eventCode,
          name: input.name,
          venue: input.venue,
          city: input.city,
          state: input.state,
          country: input.country ?? 'India',
          posterUrl: input.posterUrl ?? null,
          description: input.description ?? null,
          category: input.category,
          eventDate: input.eventDate,
          price: new Prisma.Decimal(input.price.toFixed(2)),
          availableSeats: input.availableSeats,
        },
      });
      return toEventDto(event);
    } catch (err) {
      if (
        err instanceof Prisma.PrismaClientKnownRequestError &&
        err.code === 'P2002'
      ) {
        throw new ConflictError(
          `An event with code "${input.eventCode}" already exists`
        );
      }
      throw err;
    }
  }

  async listUpcoming(): Promise<EventDto[]> {
    const events = await this.db.event.findMany({
      where: {
        deletedAt: null,
        eventDate: { gt: new Date() },
      },
      orderBy: { eventDate: 'asc' },
    });
    return events.map(toEventDto);
  }

  async searchUpcoming(query: SearchEventsQuery): Promise<EventDto[]> {
    const now = new Date();
    const effectiveStartDate =
      query.startDate && query.startDate > now ? query.startDate : now;

    const where: Prisma.EventWhereInput = {
      deletedAt: null,
      eventDate: {
        gt: effectiveStartDate,
        ...(query.endDate ? { lte: query.endDate } : {}),
      },
      ...(query.name
        ? { name: { contains: query.name, mode: 'insensitive' } }
        : {}),
      ...(query.venue
        ? { venue: { contains: query.venue, mode: 'insensitive' } }
        : {}),
      ...(query.city
        ? { city: { contains: query.city, mode: 'insensitive' } }
        : {}),
      ...(query.category ? { category: query.category } : {}),
      ...(query.minPrice !== undefined || query.maxPrice !== undefined
        ? {
            price: {
              ...(query.minPrice !== undefined
                ? { gte: new Prisma.Decimal(query.minPrice.toFixed(2)) }
                : {}),
              ...(query.maxPrice !== undefined
                ? { lte: new Prisma.Decimal(query.maxPrice.toFixed(2)) }
                : {}),
            },
          }
        : {}),
    };

    const events = await this.db.event.findMany({
      where,
      orderBy: { eventDate: 'asc' },
    });
    return events.map(toEventDto);
  }

  async update(id: string, input: UpdateEventInput): Promise<EventDto> {
    try {
      const updated = await this.db.$transaction(async (tx) => {
        // Lock the parent event row first (canonical events -> bookings lock ordering).
        const locked = await tx.$queryRaw<
          Array<{ id: string; event_date: Date }>
        >`
          SELECT id, event_date
          FROM events
          WHERE id = ${id}::uuid AND deleted_at IS NULL
          FOR UPDATE
        `;

        if (locked.length === 0) {
          throw new NotFoundError('Event not found');
        }

        if (
          input.eventDate !== undefined &&
          input.eventDate.getTime() !== locked[0].event_date.getTime()
        ) {
          const bookingCount = await tx.booking.count({
            where: { eventId: id },
          });
          if (bookingCount > 0) {
            throw new ConflictError(
              'Cannot change event date or start time once bookings exist'
            );
          }
        }

        return tx.event.update({
          where: { id },
          data: {
            ...(input.eventCode !== undefined ? { eventCode: input.eventCode } : {}),
            ...(input.name !== undefined ? { name: input.name } : {}),
            ...(input.venue !== undefined ? { venue: input.venue } : {}),
            ...(input.city !== undefined ? { city: input.city } : {}),
            ...(input.state !== undefined ? { state: input.state } : {}),
            ...(input.country !== undefined ? { country: input.country } : {}),
            ...(input.posterUrl !== undefined ? { posterUrl: input.posterUrl } : {}),
            ...(input.description !== undefined ? { description: input.description } : {}),
            ...(input.category !== undefined ? { category: input.category } : {}),
            ...(input.eventDate !== undefined ? { eventDate: input.eventDate } : {}),
            ...(input.price !== undefined
              ? { price: new Prisma.Decimal(input.price.toFixed(2)) }
              : {}),
          },
        });
      });

      return toEventDto(updated);
    } catch (err) {
      if (
        err instanceof Prisma.PrismaClientKnownRequestError &&
        err.code === 'P2002'
      ) {
        throw new ConflictError(
          `An event with code "${input.eventCode}" already exists`
        );
      }
      throw err;
    }
  }

  async softDelete(id: string): Promise<string> {
    const deleted = await this.db.$queryRaw<Array<{ id: string }>>`
      UPDATE events
      SET deleted_at = clock_timestamp(), updated_at = clock_timestamp()
      WHERE id = ${id}::uuid AND deleted_at IS NULL
      RETURNING id
    `;

    if (deleted.length === 0) {
      throw new NotFoundError('Event not found');
    }

    return deleted[0].id;
  }

  async addSeats(
    id: string,
    seats: number
  ): Promise<{ id: string; eventCode: string; availableSeats: number }> {
    return this.db.$transaction(async (tx) => {
      const updated = await tx.$queryRaw<
        Array<{ id: string; event_code: string; available_seats: number }>
      >`
        UPDATE events
        SET available_seats = available_seats + ${seats}, updated_at = clock_timestamp()
        WHERE id = ${id}::uuid
          AND deleted_at IS NULL
          AND event_date > clock_timestamp()
        RETURNING id, event_code, available_seats
      `;

      if (updated.length > 0) {
        return {
          id: updated[0].id,
          eventCode: updated[0].event_code,
          availableSeats: updated[0].available_seats,
        };
      }

      const existing = await tx.event.findUnique({
        where: { id },
        select: { deletedAt: true },
      });

      if (!existing || existing.deletedAt !== null) {
        throw new NotFoundError('Event not found');
      }

      throw new ConflictError(
        'Cannot add seats to an event that has already started'
      );
    });
  }
}

export const eventService = new EventService();
