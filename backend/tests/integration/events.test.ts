import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { BookingStatus, EventCategory, Prisma, Role } from '@prisma/client';
import { app } from '../../src/app.js';
import { prisma } from '../../src/config/prisma.js';
import { resetTestDatabase } from '../helpers/db.helper.js';
import { createTestUser, signTestToken } from '../helpers/auth.helper.js';
import { createTestEvent, futureDate, pastDate } from '../helpers/event.helper.js';

describe('Events Module (Integration)', () => {
  let adminToken: string;
  let userToken: string;
  let userId: string;

  beforeEach(async () => {
    await resetTestDatabase(prisma);
    const admin = await createTestUser(prisma, {
      email: 'admin@example.com',
      role: Role.ADMIN,
    });
    const user = await createTestUser(prisma, {
      email: 'user@example.com',
      role: Role.USER,
    });
    adminToken = signTestToken(admin);
    userToken = signTestToken(user);
    userId = user.id;
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  describe('POST /api/events', () => {
    it('creates an event as ADMIN with normalized eventCode, category, and exact Decimal price', async () => {
      const eventDate = futureDate(15).toISOString();
      const response = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: '  conc-2027-99  ',
          name: 'Rock Night',
          venue: 'Grand Arena',
          city: 'Mumbai',
          state: 'Maharashtra',
          country: 'India',
          posterUrl: 'https://images.example.com/rock-night.jpg',
          category: 'concert',
          eventDate,
          price: 1499.5,
          availableSeats: 120,
        });

      expect(response.status).toBe(201);
      expect(response.body.event).toMatchObject({
        eventCode: 'CONC-2027-99',
        name: 'Rock Night',
        venue: 'Grand Arena',
        city: 'Mumbai',
        state: 'Maharashtra',
        country: 'India',
        posterUrl: 'https://images.example.com/rock-night.jpg',
        category: 'CONCERT',
        price: '1499.50',
        availableSeats: 120,
      });
    });

    it('rejects unauthenticated (401) and non-admin (403) requests', async () => {
      const payload = {
        eventCode: 'EVT-1',
        name: 'Test',
        venue: 'Hall',
        city: 'Bengaluru',
        state: 'Karnataka',
        category: 'SPORTS',
        eventDate: futureDate(5).toISOString(),
        price: 500,
        availableSeats: 50,
      };

      expect((await request(app).post('/api/events').send(payload)).status).toBe(401);
      expect(
        (
          await request(app)
            .post('/api/events')
            .set('Authorization', `Bearer ${userToken}`)
            .send(payload)
        ).status
      ).toBe(403);
    });

    it('rejects duplicate eventCode (case-insensitive) with 409 Conflict', async () => {
      await createTestEvent(prisma, { eventCode: 'DUP-01' });

      const response = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: ' dup-01 ',
          name: 'Duplicate Event',
          venue: 'Arena',
          city: 'Mumbai',
          state: 'Maharashtra',
          category: 'OTHER',
          eventDate: futureDate(10).toISOString(),
          price: 999,
          availableSeats: 10,
        });

      expect(response.status).toBe(409);
      expect(response.body.error?.code).toBe('CONFLICT');
    });

    it('rejects invalid category, negative price, >2 decimal price, or negative seats with 400', async () => {
      const base = {
        eventCode: 'BAD-01',
        name: 'Bad Event',
        venue: 'Arena',
        city: 'Mumbai',
        state: 'Maharashtra',
        category: 'CONCERT',
        eventDate: futureDate(10).toISOString(),
        price: 999,
        availableSeats: 10,
      };

      expect(
        (
          await request(app)
            .post('/api/events')
            .set('Authorization', `Bearer ${adminToken}`)
            .send({ ...base, category: 'COMEDY' })
        ).status
      ).toBe(400);

      expect(
        (
          await request(app)
            .post('/api/events')
            .set('Authorization', `Bearer ${adminToken}`)
            .send({ ...base, price: -5 })
        ).status
      ).toBe(400);

      expect(
        (
          await request(app)
            .post('/api/events')
            .set('Authorization', `Bearer ${adminToken}`)
            .send({ ...base, price: 10.999 })
        ).status
      ).toBe(400);

      expect(
        (
          await request(app)
            .post('/api/events')
            .set('Authorization', `Bearer ${adminToken}`)
            .send({ ...base, availableSeats: -1 })
        ).status
      ).toBe(400);

      // Unsafe non-https posterUrl rejected
      expect(
        (
          await request(app)
            .post('/api/events')
            .set('Authorization', `Bearer ${adminToken}`)
            .send({ ...base, posterUrl: 'javascript:alert(1)' })
        ).status
      ).toBe(400);
    });
  });

  describe('GET /api/events', () => {
    it('requires JWT authentication (401)', async () => {
      expect((await request(app).get('/api/events')).status).toBe(401);
    });

    it('returns only upcoming, non-deleted events ordered by eventDate ASC', async () => {
      const later = await createTestEvent(prisma, {
        eventCode: 'LATER',
        eventDate: futureDate(20),
      });
      const sooner = await createTestEvent(prisma, {
        eventCode: 'SOONER',
        eventDate: futureDate(5),
      });
      await createTestEvent(prisma, { eventCode: 'PAST', eventDate: pastDate(3) });
      await createTestEvent(prisma, {
        eventCode: 'DELETED',
        eventDate: futureDate(10),
        deletedAt: new Date(),
      });

      const response = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${userToken}`);

      expect(response.status).toBe(200);
      expect(response.body.events.map((e: { id: string }) => e.id)).toEqual([
        sooner.id,
        later.id,
      ]);
    });
  });

  describe('GET /api/events/search', () => {
    it('requires JWT authentication (401)', async () => {
      expect((await request(app).get('/api/events/search')).status).toBe(401);
    });

    it('excludes past and soft-deleted events and filters by name, venue, category, date, and price range', async () => {
      const match = await createTestEvent(prisma, {
        eventCode: 'ROCK-1',
        name: 'Summer Rock Festival',
        venue: 'Grand Arena',
        city: 'Hyderabad',
        state: 'Telangana',
        category: EventCategory.CONCERT,
        eventDate: futureDate(15),
        price: '1200.00',
      });
      await createTestEvent(prisma, {
        eventCode: 'ROCK-OTHER-CITY',
        name: 'Summer Rock Festival',
        venue: 'Grand Arena',
        city: 'Chennai',
        state: 'Tamil Nadu',
        category: EventCategory.CONCERT,
        eventDate: futureDate(15),
        price: '1200.00',
      });
      await createTestEvent(prisma, {
        eventCode: 'JAZZ-1',
        name: 'Summer Jazz Night',
        venue: 'Grand Arena',
        city: 'Hyderabad',
        state: 'Telangana',
        category: EventCategory.CONCERT,
        eventDate: futureDate(15),
        price: '2500.00',
      });
      await createTestEvent(prisma, {
        eventCode: 'PAST-ROCK',
        name: 'Summer Rock Classic',
        venue: 'Grand Arena',
        city: 'Hyderabad',
        state: 'Telangana',
        category: EventCategory.CONCERT,
        eventDate: pastDate(2),
        price: '1200.00',
      });
      await createTestEvent(prisma, {
        eventCode: 'DEL-ROCK',
        name: 'Summer Rock Deleted',
        venue: 'Grand Arena',
        city: 'Hyderabad',
        state: 'Telangana',
        category: EventCategory.CONCERT,
        eventDate: futureDate(15),
        price: '1200.00',
        deletedAt: new Date(),
      });

      const response = await request(app)
        .get('/api/events/search')
        .set('Authorization', `Bearer ${userToken}`)
        .query({
          name: 'rock',
          venue: 'grand',
          city: 'hyder',
          category: 'concert',
          minPrice: '500',
          maxPrice: '1500',
          startDate: futureDate(10).toISOString(),
          endDate: futureDate(20).toISOString(),
        });

      expect(response.status).toBe(200);
      expect(response.body.events).toHaveLength(1);
      expect(response.body.events[0].id).toBe(match.id);
    });

    it('rejects invalid price/date ranges and invalid categories with 400', async () => {
      expect(
        (
          await request(app)
            .get('/api/events/search')
            .set('Authorization', `Bearer ${userToken}`)
            .query({ minPrice: '100', maxPrice: '50' })
        ).status
      ).toBe(400);

      expect(
        (
          await request(app)
            .get('/api/events/search')
            .set('Authorization', `Bearer ${userToken}`)
            .query({
              startDate: futureDate(20).toISOString(),
              endDate: futureDate(5).toISOString(),
            })
        ).status
      ).toBe(400);

      expect(
        (
          await request(app)
            .get('/api/events/search')
            .set('Authorization', `Bearer ${userToken}`)
            .query({ category: 'UNKNOWN_CAT' })
        ).status
      ).toBe(400);
    });
  });

  describe('PUT /api/events/:id', () => {
    it('allows keeping own eventCode and updating non-inventory fields', async () => {
      const event = await createTestEvent(prisma, {
        eventCode: 'SELF-01',
        name: 'Old Name',
        price: '40.00',
      });

      const response = await request(app)
        .put(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'self-01',
          name: 'Updated Name',
          price: 55.25,
        });

      expect(response.status).toBe(200);
      expect(response.body.event).toMatchObject({
        eventCode: 'SELF-01',
        name: 'Updated Name',
        price: '55.25',
      });
    });

    it('rejects colliding eventCode with 409 Conflict', async () => {
      await createTestEvent(prisma, { eventCode: 'TAKEN-01' });
      const target = await createTestEvent(prisma, { eventCode: 'ORIG-01' });

      const response = await request(app)
        .put(`/api/events/${target.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ eventCode: 'taken-01' });

      expect(response.status).toBe(409);
    });

    it('rejects availableSeats in PUT payload with 400 Bad Request', async () => {
      const event = await createTestEvent(prisma, { availableSeats: 50 });

      const response = await request(app)
        .put(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Should Fail', availableSeats: 999 });

      expect(response.status).toBe(400);
    });

    it('rejects changing eventDate once ANY booking exists (including CANCELLED) with 409 Conflict', async () => {
      const event = await createTestEvent(prisma, { eventDate: futureDate(10) });
      await prisma.booking.create({
        data: {
          userId,
          eventId: event.id,
          ticketCount: 1,
          unitPriceAtBooking: new Prisma.Decimal('50.00'),
          totalPrice: new Prisma.Decimal('50.00'),
          status: BookingStatus.CANCELLED,
          cancelledAt: new Date(),
        },
      });

      const response = await request(app)
        .put(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ eventDate: futureDate(25).toISOString() });

      expect(response.status).toBe(409);
    });

    it('allows updating price/name/venue when bookings exist without altering booking price snapshot', async () => {
      const event = await createTestEvent(prisma, { price: '50.00' });
      const booking = await prisma.booking.create({
        data: {
          userId,
          eventId: event.id,
          ticketCount: 2,
          unitPriceAtBooking: new Prisma.Decimal('50.00'),
          totalPrice: new Prisma.Decimal('100.00'),
          status: BookingStatus.CONFIRMED,
        },
      });

      const response = await request(app)
        .put(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ price: 99.0, name: 'Renamed Event' });

      expect(response.status).toBe(200);
      const reloadedBooking = await prisma.booking.findUnique({ where: { id: booking.id } });
      expect(reloadedBooking?.unitPriceAtBooking.toFixed(2)).toBe('50.00');
      expect(reloadedBooking?.totalPrice.toFixed(2)).toBe('100.00');
    });
  });

  describe('DELETE /api/events/:id', () => {
    it('soft-deletes an event, hides it from listing/search, and preserves historical bookings', async () => {
      const event = await createTestEvent(prisma, { eventCode: 'DEL-ME' });
      const booking = await prisma.booking.create({
        data: {
          userId,
          eventId: event.id,
          ticketCount: 1,
          unitPriceAtBooking: new Prisma.Decimal('50.00'),
          totalPrice: new Prisma.Decimal('50.00'),
          status: BookingStatus.CONFIRMED,
        },
      });

      const delResponse = await request(app)
        .delete(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(delResponse.status).toBe(200);

      const listResponse = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${userToken}`);
      expect(listResponse.body.events).toHaveLength(0);

      const reloadedEvent = await prisma.event.findUnique({ where: { id: event.id } });
      expect(reloadedEvent?.deletedAt).not.toBeNull();
      const reloadedBooking = await prisma.booking.findUnique({ where: { id: booking.id } });
      expect(reloadedBooking).not.toBeNull();

      // Deleting again returns 404
      const secondDelete = await request(app)
        .delete(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(secondDelete.status).toBe(404);
    });
  });

  describe('POST /api/events/:id/add-seats', () => {
    it('atomically adds positive integer seats on upcoming event (Admin only)', async () => {
      const event = await createTestEvent(prisma, { availableSeats: 100 });

      expect(
        (
          await request(app)
            .post(`/api/events/${event.id}/add-seats`)
            .set('Authorization', `Bearer ${userToken}`)
            .send({ seats: 50 })
        ).status
      ).toBe(403);

      const response = await request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 50 });

      expect(response.status).toBe(200);
      expect(response.body.event.availableSeats).toBe(150);
    });

    it('rejects invalid seat counts with 400 and past events with 409', async () => {
      const upcoming = await createTestEvent(prisma, { availableSeats: 10 });
      for (const badSeats of [0, -5, 1.5, '10', null]) {
        const res = await request(app)
          .post(`/api/events/${upcoming.id}/add-seats`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send({ seats: badSeats });
        expect(res.status).toBe(400);
      }

      const past = await createTestEvent(prisma, { eventDate: pastDate(1), availableSeats: 10 });
      const pastRes = await request(app)
        .post(`/api/events/${past.id}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 20 });
      expect(pastRes.status).toBe(409);
    });

    it('handles concurrent add-seats requests without lost updates', async () => {
      const event = await createTestEvent(prisma, { availableSeats: 10 });

      const responses = await Promise.all(
        Array.from({ length: 5 }, () =>
          request(app)
            .post(`/api/events/${event.id}/add-seats`)
            .set('Authorization', `Bearer ${adminToken}`)
            .send({ seats: 10 })
        )
      );

      expect(responses.every((r) => r.status === 200)).toBe(true);
      const updated = await prisma.event.findUnique({ where: { id: event.id } });
      expect(updated?.availableSeats).toBe(60);
    });
  });
});
