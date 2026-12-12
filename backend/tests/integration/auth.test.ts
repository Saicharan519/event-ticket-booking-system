import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { Role } from '@prisma/client';
import { app } from '../../src/app.js';
import { env } from '../../src/config/env.js';
import { prisma } from '../../src/config/prisma.js';
import { resetTestDatabase } from '../helpers/db.helper.js';
import { createTestUser, signTestToken } from '../helpers/auth.helper.js';

describe('Auth Module (Integration)', () => {
  beforeEach(async () => {
    await resetTestDatabase(prisma);
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  describe('POST /api/auth/register', () => {
    it('registers a new USER account, hashes password, omits passwordHash, and returns JWT', async () => {
      const response = await request(app).post('/api/auth/register').send({
        name: '  Alice Smith  ',
        email: 'Alice@Example.com',
        password: 'StrongPassword123!',
      });

      expect(response.status).toBe(201);
      expect(response.body.token).toBeTruthy();
      expect(response.body.user).toMatchObject({
        name: 'Alice Smith',
        email: 'alice@example.com',
        role: 'USER',
      });
      expect(response.body.user).not.toHaveProperty('passwordHash');
      expect(response.body.user).not.toHaveProperty('password');

      const stored = await prisma.user.findUnique({
        where: { email: 'alice@example.com' },
      });
      expect(stored).not.toBeNull();
      expect(stored?.role).toBe(Role.USER);
      expect(stored?.passwordHash).not.toBe('StrongPassword123!');
      expect(await bcrypt.compare('StrongPassword123!', stored!.passwordHash)).toBe(true);

      const decoded = jwt.verify(response.body.token, env.JWT_SECRET, {
        algorithms: ['HS256'],
      }) as jwt.JwtPayload;
      expect(decoded.sub).toBe(stored?.id);
      expect(decoded.role).toBe('USER');
    });

    it('rejects duplicate email case-insensitively with 409 Conflict', async () => {
      await createTestUser(prisma, { email: 'alice@example.com' });

      const response = await request(app).post('/api/auth/register').send({
        name: 'Alice Duplicate',
        email: 'ALICE@example.com',
        password: 'StrongPassword123!',
      });

      expect(response.status).toBe(409);
      expect(response.body.error?.code).toBe('CONFLICT');
    });

    it('never allows public self-registration as ADMIN', async () => {
      const response = await request(app).post('/api/auth/register').send({
        name: 'Sneaky User',
        email: 'sneaky@example.com',
        password: 'StrongPassword123!',
        role: 'ADMIN',
      });

      expect(response.status).toBe(201);
      expect(response.body.user.role).toBe('USER');

      const stored = await prisma.user.findUnique({
        where: { email: 'sneaky@example.com' },
      });
      expect(stored?.role).toBe(Role.USER);
    });

    it('rejects invalid name, email, or short password with 400 Bad Request', async () => {
      const badEmail = await request(app).post('/api/auth/register').send({
        name: 'Bob',
        email: 'not-an-email',
        password: 'StrongPassword123!',
      });
      expect(badEmail.status).toBe(400);

      const shortPassword = await request(app).post('/api/auth/register').send({
        name: 'Bob',
        email: 'bob@example.com',
        password: 'short',
      });
      expect(shortPassword.status).toBe(400);

      const shortName = await request(app).post('/api/auth/register').send({
        name: 'B',
        email: 'bob@example.com',
        password: 'StrongPassword123!',
      });
      expect(shortName.status).toBe(400);
    });
  });

  describe('POST /api/auth/login', () => {
    it('logs in with valid credentials (case-insensitive email) and returns JWT + user', async () => {
      const user = await createTestUser(prisma, {
        name: 'Alice',
        email: 'alice@example.com',
        password: 'StrongPassword123!',
        role: Role.USER,
      });

      const response = await request(app).post('/api/auth/login').send({
        email: 'ALICE@Example.com',
        password: 'StrongPassword123!',
      });

      expect(response.status).toBe(200);
      expect(response.body.token).toBeTruthy();
      expect(response.body.user).toEqual({
        id: user.id,
        name: 'Alice',
        email: 'alice@example.com',
        role: 'USER',
      });
    });

    it('returns identical 401 message for wrong password and unknown email', async () => {
      await createTestUser(prisma, {
        email: 'alice@example.com',
        password: 'StrongPassword123!',
      });

      const wrongPassword = await request(app).post('/api/auth/login').send({
        email: 'alice@example.com',
        password: 'WrongPassword123!',
      });

      const unknownEmail = await request(app).post('/api/auth/login').send({
        email: 'nobody@example.com',
        password: 'WrongPassword123!',
      });

      expect(wrongPassword.status).toBe(401);
      expect(unknownEmail.status).toBe(401);
      expect(wrongPassword.body.error?.message).toBe('Invalid email or password');
      expect(unknownEmail.body.error?.message).toBe(wrongPassword.body.error?.message);
    });
  });

  describe('Authentication & RBAC Middleware', () => {
    it('rejects missing, malformed, invalid-signature, and expired tokens with 401', async () => {
      const { authenticate } = await import('../../src/middleware/auth.middleware.js');
      const express = (await import('express')).default;
      const testApp = express();
      testApp.get('/protected', authenticate, (req, res) => {
        res.status(200).json({ user: req.user });
      });

      expect((await request(testApp).get('/protected')).status).toBe(401);
      expect(
        (await request(testApp).get('/protected').set('Authorization', 'Basic abc')).status
      ).toBe(401);

      const wrongSecretToken = signTestToken(
        { id: '00000000-0000-0000-0000-000000000001', role: Role.USER },
        { secret: 'a_completely_different_secret_key_that_is_long_enough' }
      );
      expect(
        (
          await request(testApp)
            .get('/protected')
            .set('Authorization', `Bearer ${wrongSecretToken}`)
        ).status
      ).toBe(401);

      const expiredToken = signTestToken(
        { id: '00000000-0000-0000-0000-000000000001', role: Role.USER },
        { expiresIn: '-1s' }
      );
      expect(
        (
          await request(testApp)
            .get('/protected')
            .set('Authorization', `Bearer ${expiredToken}`)
        ).status
      ).toBe(401);
    });

    it('enforces requireRole("ADMIN"): allows ADMIN (200) and rejects USER (403)', async () => {
      const { authenticate } = await import('../../src/middleware/auth.middleware.js');
      const { requireRole } = await import('../../src/middleware/role.middleware.js');
      const { errorHandler } = await import('../../src/middleware/error.middleware.js');
      const express = (await import('express')).default;

      const testApp = express();
      testApp.get('/admin-only', authenticate, requireRole(Role.ADMIN), (_req, res) => {
        res.status(200).json({ ok: true });
      });
      testApp.use(errorHandler);

      const userToken = signTestToken({
        id: '00000000-0000-0000-0000-000000000001',
        role: Role.USER,
      });
      const adminToken = signTestToken({
        id: '00000000-0000-0000-0000-000000000002',
        role: Role.ADMIN,
      });

      expect(
        (await request(testApp).get('/admin-only').set('Authorization', `Bearer ${userToken}`))
          .status
      ).toBe(403);
      expect(
        (await request(testApp).get('/admin-only').set('Authorization', `Bearer ${adminToken}`))
          .status
      ).toBe(200);
    });
  });
});
