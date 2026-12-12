import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { Role } from '@prisma/client';
import { env } from '../config/env.js';
import { UnauthorizedError } from '../errors/app-error.js';

interface AccessTokenPayload extends jwt.JwtPayload {
  sub?: string;
  role?: Role;
}

export function authenticate(
  req: Request,
  _res: Response,
  next: NextFunction
): void {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    next(new UnauthorizedError('Missing or invalid Authorization header'));
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    next(new UnauthorizedError('Missing bearer token'));
    return;
  }

  try {
    const decoded = jwt.verify(token, env.JWT_SECRET, {
      algorithms: ['HS256'],
    }) as AccessTokenPayload;

    if (
      !decoded.sub ||
      (decoded.role !== Role.USER && decoded.role !== Role.ADMIN)
    ) {
      next(new UnauthorizedError('Invalid token payload'));
      return;
    }

    req.user = {
      id: decoded.sub,
      role: decoded.role,
    };
    next();
  } catch {
    next(new UnauthorizedError('Invalid or expired token'));
  }
}
