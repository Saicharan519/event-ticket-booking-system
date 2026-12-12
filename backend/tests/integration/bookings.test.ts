import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { BookingStatus, Role } from '@prisma/client';
import { app } from '../../src/app.js';
import { prisma } from '../../src/config/prisma.js';
import { resetTestDatabase } from '../helpers/db.helper.js';
import { createTestUser, signTestToken } from '../helpers/auth.helper.js';
import { createTestEvent, futureDate, pastDate } from '../helpers/event.helper.js';

describe('Bookings & Concurrency Module (Integration)', () => {
  let adminToken: string;
  let userAToken: string;
  let userBToken: string;
  let userAId: string;
  let userBId: string;

  beforeEach(async () => {
    await resetTestDatabase(prisma);
    const admin = await createTestUser(prisma, {
      email: 'admin@example.com',
      role: Role.ADMIN,
    });
    const userA = await createTestUser(prisma, {
      email: 'usera@example.com',
      role: Role.USER,
    });
    const userB = await createTestUser(prisma, {
      email: 'userb@example.com',
      role: Role.USER,
    });
    adminToken = signTestToken(admin);
    userAToken = signTestToken(userA);
    userBToken = signTestToken(userB);
    userAId = userA.id;
    userBId = userB.id;
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  describe('POST /api/events/:id/book', () => {
    it('books tickets, decrements availableSeats, and stores exact Decimal price snapshot', async () => {
      const event = await createTestEvent(prisma, {
        price: '19.99',
        availableSeats: 10,
      });

      const response = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userAToken}`)
        .send({ tickets: 3 });

      expect(response.status).toBe(201);
      expect(response.body.booking).toMatchObject({
        userId: userAId,
        eventId: event.id,
        ticketCount: 3,
        unitPriceAtBooking: '19.99',
        totalPrice: '59.97',
        status: 'CONFIRMED',
        cancelledAt: null,
      });
      expect(response.body.booking.event.availableSeats).toBe(7);

      const reloadedEvent = await prisma.event.findUnique({ where: { id: event.id } });
      expect(reloadedEvent?.availableSeats).toBe(7);
    });

    it('preserves historical booking price after admin updates event price', async () => {
      const event = await createTestEvent(prisma, {
        price: '50.00',
        availableSeats: 10,
      });

      const bookRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userAToken}`)
        .send({ tickets: 2 });
      expect(bookRes.status).toBe(201);

      const updateRes = await request(app)
        .put(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ price: 120.0 });
      expect(updateRes.status).toBe(200);

      const myBookings = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${userAToken}`);

      expect(myBookings.status).toBe(200);
      expect(myBookings.body.bookings[0]).toMatchObject({
        unitPriceAtBooking: '50.00',
        totalPrice: '100.00',
      });
    });

    it('rejects invalid ticket counts with 400 and leaves availableSeats unchanged', async () => {
      const event = await createTestEvent(prisma, { availableSeats: 10 });

      for (const badTickets of [0, -1, 1.5, '2', null]) {
        const res = await request(app)
          .post(`/api/events/${event.id}/book`)
          .set('Authorization', `Bearer ${userAToken}`)
          .send({ tickets: badTickets });
        expect(res.status).toBe(400);
      }

      const reloaded = await prisma.event.findUnique({ where: { id: event.id } });
      expect(reloaded?.availableSeats).toBe(10);
    });

    it('rejects tickets exceeding availableSeats with 409 and leaves seats unchanged', async () => {
      const event = await createTestEvent(prisma, { availableSeats: 3 });

      const res = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userAToken}`)
        .send({ tickets: 4 });

      expect(res.status).toBe(409);
      const reloaded = await prisma.event.findUnique({ where: { id: event.id } });
      expect(reloaded?.availableSeats).toBe(3);
    });

    it('rejects booking a past event with 409 and a soft-deleted event with 404', async () => {
      const past = await createTestEvent(prisma, {
        eventDate: pastDate(1),
        availableSeats: 10,
      });
      const deleted = await createTestEvent(prisma, {
        eventDate: futureDate(10),
        availableSeats: 10,
        deletedAt: new Date(),
      });

      const pastRes = await request(app)
        .post(`/api/events/${past.id}/book`)
        .set('Authorization', `Bearer ${userAToken}`)
        .send({ tickets: 1 });
      expect(pastRes.status).toBe(409);

      const deletedRes = await request(app)
        .post(`/api/events/${deleted.id}/book`)
        .set('Authorization', `Bearer ${userAToken}`)
        .send({ tickets: 1 });
      expect(deletedRes.status).toBe(404);
    });
  });

  describe('GET /api/bookings/me', () => {
    it('returns only the logged-in user bookings newest first, including soft-deleted event info', async () => {
      const event = await createTestEvent(prisma, { availableSeats: 20 });

      const first = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userAToken}`)
        .send({ tickets: 1 });
      const second = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userAToken}`)
        .send({ tickets: 2 });
      await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userBToken}`)
        .send({ tickets: 1 });

      // Soft-delete event after booking
      await request(app)
        .delete(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${adminToken}`);

      const res = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${userAToken}`);

      expect(res.status).toBe(200);
      expect(res.body.bookings).toHaveLength(2);
      expect(res.body.bookings.map((b: { id: string }) => b.id)).toEqual([
        second.body.booking.id,
        first.body.booking.id,
      ]);
      expect(res.body.bookings[0].event.id).toBe(event.id);
      expect(res.body.bookings[0].event.deletedAt).not.toBeNull();
    });
  });

  describe('POST /api/bookings/:id/cancel', () => {
    it('allows booking owner to cancel before event starts and restores seats once', async () => {
      const event = await createTestEvent(prisma, { availableSeats: 10 });
      const bookRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userAToken}`)
        .send({ tickets: 4 });

      const bookingId = bookRes.body.booking.id;

      const cancelRes = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${userAToken}`);

      expect(cancelRes.status).toBe(200);
      expect(cancelRes.body.booking.status).toBe('CANCELLED');
      expect(cancelRes.body.booking.cancelledAt).not.toBeNull();

      const afterCancel = await prisma.event.findUnique({ where: { id: event.id } });
      expect(afterCancel?.availableSeats).toBe(10);

      // Second sequential cancel fails with 409 and does NOT restore seats again
      const doubleCancel = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${userAToken}`);
      expect(doubleCancel.status).toBe(409);

      const afterDouble = await prisma.event.findUnique({ where: { id: event.id } });
      expect(afterDouble?.availableSeats).toBe(10);
    });

    it('forbids another user (including ADMIN) from cancelling a booking with 403', async () => {
      const event = await createTestEvent(prisma, { availableSeats: 10 });
      const bookRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userAToken}`)
        .send({ tickets: 2 });
      const bookingId = bookRes.body.booking.id;

      const otherUserRes = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${userBToken}`);
      expect(otherUserRes.status).toBe(403);

      const adminRes = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(adminRes.status).toBe(403);

      const booking = await prisma.booking.findUnique({ where: { id: bookingId } });
      expect(booking?.status).toBe(BookingStatus.CONFIRMED);
      const reloadedEvent = await prisma.event.findUnique({ where: { id: event.id } });
      expect(reloadedEvent?.availableSeats).toBe(8);
    });

    it('rejects cancellation after event start time with 409 and keeps seats unchanged', async () => {
      const event = await createTestEvent(prisma, {
        eventDate: pastDate(1),
        availableSeats: 5,
      });
      const booking = await prisma.booking.create({
        data: {
          userId: userAId,
          eventId: event.id,
          ticketCount: 2,
          unitPriceAtBooking: event.price,
          totalPrice: event.price.mul(2),
          status: BookingStatus.CONFIRMED,
        },
      });

      const res = await request(app)
        .post(`/api/bookings/${booking.id}/cancel`)
        .set('Authorization', `Bearer ${userAToken}`);

      expect(res.status).toBe(409);
      const reloadedEvent = await prisma.event.findUnique({ where: { id: event.id } });
      expect(reloadedEvent?.availableSeats).toBe(5);
    });
  });

  describe('Concurrency & Race Conditions (Real PostgreSQL)', () => {
    it('prevents overselling under 10 concurrent single-ticket requests for 3 seats', async () => {
      const event = await createTestEvent(prisma, { availableSeats: 3 });

      const responses = await Promise.all(
        Array.from({ length: 10 }, () =>
          request(app)
            .post(`/api/events/${event.id}/book`)
            .set('Authorization', `Bearer ${userAToken}`)
            .send({ tickets: 1 })
        )
      );

      const succeeded = responses.filter((r) => r.status === 201);
      const conflicted = responses.filter((r) => r.status === 409);

      expect(succeeded).toHaveLength(3);
      expect(conflicted).toHaveLength(7);

      const reloadedEvent = await prisma.event.findUnique({ where: { id: event.id } });
      expect(reloadedEvent?.availableSeats).toBe(0);
      const bookingCount = await prisma.booking.count({ where: { eventId: event.id } });
      expect(bookingCount).toBe(3);
    });

    it('prevents multi-ticket overselling (4 seats, 3 parallel requests for 2 tickets)', async () => {
      const event = await createTestEvent(prisma, { availableSeats: 4 });

      const responses = await Promise.all(
        Array.from({ length: 3 }, () =>
          request(app)
            .post(`/api/events/${event.id}/book`)
            .set('Authorization', `Bearer ${userAToken}`)
            .send({ tickets: 2 })
        )
      );

      expect(responses.filter((r) => r.status === 201)).toHaveLength(2);
      expect(responses.filter((r) => r.status === 409)).toHaveLength(1);

      const reloadedEvent = await prisma.event.findUnique({ where: { id: event.id } });
      expect(reloadedEvent?.availableSeats).toBe(0);
    });

    it('prevents double seat restoration under 5 concurrent cancel requests', async () => {
      const event = await createTestEvent(prisma, { availableSeats: 10 });
      const bookRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userAToken}`)
        .send({ tickets: 2 });
      const bookingId = bookRes.body.booking.id;

      const responses = await Promise.all(
        Array.from({ length: 5 }, () =>
          request(app)
            .post(`/api/bookings/${bookingId}/cancel`)
            .set('Authorization', `Bearer ${userAToken}`)
        )
      );

      expect(responses.filter((r) => r.status === 200)).toHaveLength(1);
      expect(responses.filter((r) => r.status === 409)).toHaveLength(4);

      const reloadedEvent = await prisma.event.findUnique({ where: { id: event.id } });
      expect(reloadedEvent?.availableSeats).toBe(10);
    });

    it('rejects a delayed cancellation using clock_timestamp() after event starts', async () => {
      const soonEvent = await createTestEvent(prisma, {
        eventDate: new Date(Date.now() + 300),
        availableSeats: 5,
      });
      const booking = await prisma.booking.create({
        data: {
          userId: userAId,
          eventId: soonEvent.id,
          ticketCount: 2,
          unitPriceAtBooking: soonEvent.price,
          totalPrice: soonEvent.price.mul(2),
          status: BookingStatus.CONFIRMED,
        },
      });

      // Start transaction BEFORE event_date, wait until AFTER event_date, then execute cancel SQL
      const { BookingService } = await import('../../src/modules/bookings/booking.service.js');
      const service = new BookingService(prisma);

      await expect(
        prisma.$transaction(async (tx) => {
          // Ensure transaction start time (NOW()) is strictly before event_date
          await new Promise((resolve) => setTimeout(resolve, 450));
          return service.cancelWithinTransaction(tx, booking.id, userAId);
        })
      ).rejects.toMatchObject({ statusCode: 409 });

      const reloadedBooking = await prisma.booking.findUnique({ where: { id: booking.id } });
      expect(reloadedBooking?.status).toBe(BookingStatus.CONFIRMED);
      const reloadedEvent = await prisma.event.findUnique({ where: { id: soonEvent.id } });
      expect(reloadedEvent?.availableSeats).toBe(5);
    });

    it('handles concurrent cancel and book operations without deadlocks and keeps exact net inventory', async () => {
      const event = await createTestEvent(prisma, { availableSeats: 10 });
      const existingBookings = await Promise.all(
        [1, 2, 3].map(() =>
          prisma.booking.create({
            data: {
              userId: userBId,
              eventId: event.id,
              ticketCount: 1,
              unitPriceAtBooking: event.price,
              totalPrice: event.price,
              status: BookingStatus.CONFIRMED,
            },
          })
        )
      );

      // Start with 10 available seats; cancel 3 (+3) and book 4 (-4) concurrently => final 9
      const operations = [
        ...existingBookings.map((b) =>
          request(app)
            .post(`/api/bookings/${b.id}/cancel`)
            .set('Authorization', `Bearer ${userBToken}`)
        ),
        ...Array.from({ length: 4 }, () =>
          request(app)
            .post(`/api/events/${event.id}/book`)
            .set('Authorization', `Bearer ${userAToken}`)
            .send({ tickets: 1 })
        ),
      ];

      const results = await Promise.all(operations);
      expect(results.slice(0, 3).every((r) => r.status === 200)).toBe(true);
      expect(results.slice(3).every((r) => r.status === 201)).toBe(true);

      const reloadedEvent = await prisma.event.findUnique({ where: { id: event.id } });
      expect(reloadedEvent?.availableSeats).toBe(9);
    });
  });
});
