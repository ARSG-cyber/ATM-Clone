import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { AUTH_CONSTANTS } from '../constants/index.js';
import { ForbiddenError } from '../errors/AppError.js';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

export function csrfProtection(req: Request, _res: Response, next: NextFunction): void {
  if (SAFE_METHODS.has(req.method)) {
    return next();
  }

  // Only enforce double-submit CSRF when authenticating via session cookie
  const hasSessionCookie = Boolean(req.cookies?.[AUTH_CONSTANTS.SESSION_COOKIE_NAME]);
  if (!hasSessionCookie) {
    return next();
  }

  const csrfCookie = req.cookies?.[AUTH_CONSTANTS.CSRF_COOKIE_NAME];
  const csrfHeader = req.get(AUTH_CONSTANTS.CSRF_HEADER_NAME);

  if (
    typeof csrfCookie !== 'string' ||
    typeof csrfHeader !== 'string' ||
    csrfCookie.length === 0 ||
    csrfCookie.length !== csrfHeader.length
  ) {
    return next(new ForbiddenError('Invalid or missing CSRF token', 'CSRF_ERROR'));
  }

  const cookieBuf = Buffer.from(csrfCookie, 'utf8');
  const headerBuf = Buffer.from(csrfHeader, 'utf8');

  if (!crypto.timingSafeEqual(cookieBuf, headerBuf)) {
    return next(new ForbiddenError('CSRF token mismatch', 'CSRF_ERROR'));
  }

  next();
}
