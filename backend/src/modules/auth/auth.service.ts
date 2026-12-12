import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { Prisma, Role, type PrismaClient, type User } from '@prisma/client';
import { env } from '../../config/env.js';
import { prisma as defaultPrisma } from '../../config/prisma.js';
import { ConflictError, UnauthorizedError } from '../../errors/app-error.js';
import type { LoginInput, RegisterInput } from './auth.schema.js';

const BCRYPT_COST = 12;
const INVALID_CREDENTIALS_MESSAGE = 'Invalid email or password';

export interface SafeUser {
  id: string;
  name: string;
  email: string;
  role: Role;
}

export interface AuthResponse {
  token: string;
  user: SafeUser;
}

function toSafeUser(user: User): SafeUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
  };
}

function signAccessToken(user: Pick<User, 'id' | 'role'>): string {
  return jwt.sign({ sub: user.id, role: user.role }, env.JWT_SECRET, {
    algorithm: 'HS256',
    expiresIn: env.JWT_EXPIRES_IN as jwt.SignOptions['expiresIn'],
  });
}

export class AuthService {
  constructor(private readonly db: PrismaClient = defaultPrisma) {}

  async register(input: RegisterInput): Promise<AuthResponse> {
    const normalizedEmail = input.email.trim().toLowerCase();
    const existing = await this.db.user.findUnique({
      where: { email: normalizedEmail },
      select: { id: true },
    });

    if (existing) {
      throw new ConflictError('An account with this email already exists');
    }

    const passwordHash = await bcrypt.hash(input.password, BCRYPT_COST);

    try {
      const user = await this.db.user.create({
        data: {
          name: input.name.trim(),
          email: normalizedEmail,
          passwordHash,
          // Always assign USER on public registration (never trust client-supplied role).
          role: Role.USER,
        },
      });

      return {
        token: signAccessToken(user),
        user: toSafeUser(user),
      };
    } catch (err) {
      if (
        err instanceof Prisma.PrismaClientKnownRequestError &&
        err.code === 'P2002'
      ) {
        throw new ConflictError('An account with this email already exists');
      }
      throw err;
    }
  }

  async login(input: LoginInput): Promise<AuthResponse> {
    const normalizedEmail = input.email.trim().toLowerCase();
    const user = await this.db.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (!user) {
      throw new UnauthorizedError(INVALID_CREDENTIALS_MESSAGE);
    }

    const isMatch = await bcrypt.compare(input.password, user.passwordHash);
    if (!isMatch) {
      throw new UnauthorizedError(INVALID_CREDENTIALS_MESSAGE);
    }

    return {
      token: signAccessToken(user),
      user: toSafeUser(user),
    };
  }
}

export const authService = new AuthService();
