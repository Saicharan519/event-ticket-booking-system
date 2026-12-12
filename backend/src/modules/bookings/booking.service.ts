import { Prisma, BookingStatus, type PrismaClient } from '@prisma/client';
import { prisma as defaultPrisma } from '../../config/prisma.js';
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from '../../errors/app-error.js';

interface BookedEventRow {
  id: string;
  event_code: string;
  name: string;
  venue: string;
  city: string;
  state: string;
  country: string;
  poster_url: string | null;
  category: string;
  event_date: Date;
  price: Prisma.Decimal | string;
  available_seats: number;
}

interface CancelledBookingRow {
  id: string;
  event_id: string;
  ticket_count: number;
  unit_price_at_booking: Prisma.Decimal | string;
  total_price: Prisma.Decimal | string;
  cancelled_at: Date;
}

export class BookingService {
  constructor(private readonly db: PrismaClient = defaultPrisma) {}

  async bookTickets(userId: string, eventId: string, tickets: number) {
    return this.db.$transaction(async (tx) => {
      // Atomic conditional update: guards inventory, event start time (clock_timestamp()),
      // and soft-delete in one statement, returning the exact committed price snapshot.
      const updatedRows = await tx.$queryRaw<BookedEventRow[]>`
        UPDATE events
        SET available_seats = available_seats - ${tickets}, updated_at = clock_timestamp()
        WHERE id = ${eventId}::uuid
          AND available_seats >= ${tickets}
          AND event_date > clock_timestamp()
          AND deleted_at IS NULL
        RETURNING id, event_code, name, venue, city, state, country, poster_url, category, event_date, price, available_seats
      `;

      if (updatedRows.length === 0) {
        const event = await tx.event.findUnique({
          where: { id: eventId },
          select: { deletedAt: true, eventDate: true, availableSeats: true },
        });

        if (!event || event.deletedAt !== null) {
          throw new NotFoundError('Event not found');
        }
        if (event.eventDate <= new Date()) {
          throw new ConflictError('Cannot book tickets for an event that has already started');
        }
        throw new ConflictError(
          `Insufficient seats available. Requested ${tickets}, available ${event.availableSeats}.`
        );
      }

      const eventRow = updatedRows[0];
      const unitPrice = new Prisma.Decimal(eventRow.price);
      const totalPrice = unitPrice.mul(tickets);

      const booking = await tx.booking.create({
        data: {
          userId,
          eventId: eventRow.id,
          ticketCount: tickets,
          unitPriceAtBooking: unitPrice,
          totalPrice,
          status: BookingStatus.CONFIRMED,
        },
      });

      return {
        id: booking.id,
        userId: booking.userId,
        eventId: booking.eventId,
        ticketCount: booking.ticketCount,
        unitPriceAtBooking: booking.unitPriceAtBooking.toFixed(2),
        totalPrice: booking.totalPrice.toFixed(2),
        status: booking.status,
        bookedAt: booking.bookedAt.toISOString(),
        cancelledAt: booking.cancelledAt ? booking.cancelledAt.toISOString() : null,
        event: {
          id: eventRow.id,
          eventCode: eventRow.event_code,
          name: eventRow.name,
          venue: eventRow.venue,
          city: eventRow.city,
          state: eventRow.state,
          country: eventRow.country,
          posterUrl: eventRow.poster_url,
          category: eventRow.category,
          eventDate: eventRow.event_date.toISOString(),
          availableSeats: eventRow.available_seats,
        },
      };
    });
  }

  async listMyBookings(userId: string) {
    const bookings = await this.db.booking.findMany({
      where: { userId },
      orderBy: { bookedAt: 'desc' },
      include: {
        event: {
          select: {
            id: true,
            eventCode: true,
            name: true,
            venue: true,
            city: true,
            state: true,
            country: true,
            posterUrl: true,
            category: true,
            eventDate: true,
            deletedAt: true,
          },
        },
      },
    });

    return bookings.map((b) => ({
      id: b.id,
      eventId: b.eventId,
      ticketCount: b.ticketCount,
      unitPriceAtBooking: b.unitPriceAtBooking.toFixed(2),
      totalPrice: b.totalPrice.toFixed(2),
      status: b.status,
      bookedAt: b.bookedAt.toISOString(),
      cancelledAt: b.cancelledAt ? b.cancelledAt.toISOString() : null,
      event: {
        id: b.event.id,
        eventCode: b.event.eventCode,
        name: b.event.name,
        venue: b.event.venue,
        city: b.event.city,
        state: b.event.state,
        country: b.event.country,
        posterUrl: b.event.posterUrl,
        category: b.event.category,
        eventDate: b.event.eventDate.toISOString(),
        deletedAt: b.event.deletedAt ? b.event.deletedAt.toISOString() : null,
      },
    }));
  }

  async cancelWithinTransaction(
    tx: Prisma.TransactionClient,
    bookingId: string,
    userId: string
  ) {
    // Step 1: non-locking read to discover parent event_id.
    const lookup = await tx.booking.findUnique({
      where: { id: bookingId },
      select: { eventId: true },
    });

    if (!lookup) {
      throw new NotFoundError('Booking not found');
    }

    // Step 2: lock parent event row first to preserve canonical (events -> bookings) lock ordering.
    await tx.$queryRaw`
      SELECT id FROM events WHERE id = ${lookup.eventId}::uuid FOR UPDATE
    `;

    // Step 3: atomic conditional transition using clock_timestamp() (evaluated at execution time).
    const cancelledRows = await tx.$queryRaw<CancelledBookingRow[]>`
      UPDATE bookings b
      SET status = 'CANCELLED', cancelled_at = clock_timestamp(), updated_at = clock_timestamp()
      FROM events e
      WHERE b.id = ${bookingId}::uuid
        AND b.event_id = e.id
        AND b.user_id = ${userId}::uuid
        AND b.status = 'CONFIRMED'
        AND e.event_date > clock_timestamp()
      RETURNING b.id, b.event_id, b.ticket_count, b.unit_price_at_booking, b.total_price, b.cancelled_at
    `;

    if (cancelledRows.length === 0) {
      const existing = await tx.booking.findUnique({
        where: { id: bookingId },
        include: { event: { select: { eventDate: true } } },
      });

      if (!existing) {
        throw new NotFoundError('Booking not found');
      }
      if (existing.userId !== userId) {
        throw new ForbiddenError('Only the user who made this booking can cancel it');
      }
      if (existing.status === BookingStatus.CANCELLED) {
        throw new ConflictError('This booking has already been cancelled');
      }
      throw new ConflictError('Cannot cancel a booking after the event has started');
    }

    const row = cancelledRows[0];

    // Step 4: atomically restore exact ticket count within the same transaction.
    await tx.event.update({
      where: { id: row.event_id },
      data: { availableSeats: { increment: row.ticket_count } },
    });

    return {
      id: row.id,
      status: BookingStatus.CANCELLED,
      cancelledAt: row.cancelled_at.toISOString(),
      ticketCount: row.ticket_count,
      unitPriceAtBooking: new Prisma.Decimal(row.unit_price_at_booking).toFixed(2),
      totalPrice: new Prisma.Decimal(row.total_price).toFixed(2),
    };
  }

  async cancelBooking(bookingId: string, userId: string) {
    return this.db.$transaction((tx) =>
      this.cancelWithinTransaction(tx, bookingId, userId)
    );
  }
}

export const bookingService = new BookingService();
