import type { UserRole } from '@prisma/client';
import type { NextFunction, Request, Response } from 'express';
import { AUTH_CONSTANTS } from '../constants/index.js';
import { ForbiddenError, UnauthorizedError } from '../errors/AppError.js';
import { sessionRepository } from '../repositories/sessionRepository.js';
import { hashSessionToken } from '../utils/crypto.js';

export async function requireAuth(
  req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const cookieToken = req.cookies?.[AUTH_CONSTANTS.SESSION_COOKIE_NAME];
    const authHeader = req.get('authorization');
    const bearerToken =
      authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;

    const rawToken = typeof cookieToken === 'string' && cookieToken ? cookieToken : bearerToken;

    if (!rawToken) {
      throw new UnauthorizedError('Authentication required');
    }

    const tokenHash = hashSessionToken(rawToken);
    const session = await sessionRepository.findValidByTokenHash(tokenHash);

    if (!session || session.revokedAt || session.expiresAt <= new Date()) {
      throw new UnauthorizedError('Session is invalid or expired', 'SESSION_EXPIRED');
    }

    if (session.user.status !== 'ACTIVE') {
      throw new ForbiddenError('Account is suspended or disabled', 'ACCOUNT_INACTIVE');
    }

    req.sessionId = session.id;
    req.authUser = {
      id: session.user.id,
      firstName: session.user.firstName,
      lastName: session.user.lastName,
      email: session.user.email,
      phoneNumber: session.user.phoneNumber,
      role: session.user.role,
      status: session.user.status,
    };

    next();
  } catch (error) {
    next(error);
  }
}

export function requireRole(...roles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.authUser) {
      return next(new UnauthorizedError('Authentication required'));
    }

    if (!roles.includes(req.authUser.role)) {
      return next(new ForbiddenError('Insufficient permissions for this resource'));
    }

    next();
  };
}
