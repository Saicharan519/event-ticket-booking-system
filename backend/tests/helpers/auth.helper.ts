import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { Role, type PrismaClient, type User } from '@prisma/client';
import { env } from '../../src/config/env.js';

export async function createTestUser(
  prisma: PrismaClient,
  overrides: {
    name?: string;
    email?: string;
    password?: string;
    role?: Role;
  } = {}
): Promise<User> {
  const password = overrides.password ?? 'StrongPass123!';
  const passwordHash = await bcrypt.hash(password, 4); // Fast cost for test fixtures only

  return prisma.user.create({
    data: {
      name: overrides.name ?? 'Test User',
      email: (overrides.email ?? `user-${Date.now()}-${Math.random()}@example.com`).toLowerCase(),
      passwordHash,
      role: overrides.role ?? Role.USER,
    },
  });
}

export function signTestToken(
  user: Pick<User, 'id' | 'role'>,
  options: { expiresIn?: string; secret?: string } = {}
): string {
  return jwt.sign(
    { sub: user.id, role: user.role },
    options.secret ?? env.JWT_SECRET,
    {
      algorithm: 'HS256',
      expiresIn: (options.expiresIn ?? '24h') as jwt.SignOptions['expiresIn'],
    }
  );
}
