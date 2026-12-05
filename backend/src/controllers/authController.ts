import type { NextFunction, Request, Response } from 'express';
import { getEnv } from '../config/env.js';
import { AUTH_CONSTANTS } from '../constants/index.js';
import { UnauthorizedError } from '../errors/AppError.js';
import { authService } from '../services/authService.js';
import { generateOpaqueToken } from '../utils/crypto.js';
import { sendSuccess } from '../utils/response.js';

function getMetadata(req: Request) {
  return {
    ipAddress: req.ip ?? null,
    userAgent: req.get('user-agent') ?? null,
  };
}

function setAuthCookies(res: Response, rawSessionToken: string, expiresAt: Date): string {
  const env = getEnv();
  const csrfToken = generateOpaqueToken(24);

  res.cookie(AUTH_CONSTANTS.SESSION_COOKIE_NAME, rawSessionToken, {
    httpOnly: true,
    secure: env.COOKIE_SECURE,
    sameSite: env.COOKIE_SAME_SITE,
    expires: expiresAt,
    path: '/',
  });

  res.cookie(AUTH_CONSTANTS.CSRF_COOKIE_NAME, csrfToken, {
    httpOnly: false,
    secure: env.COOKIE_SECURE,
    sameSite: env.COOKIE_SAME_SITE,
    expires: expiresAt,
    path: '/',
  });

  return csrfToken;
}

function clearAuthCookies(res: Response): void {
  const env = getEnv();
  const options = {
    secure: env.COOKIE_SECURE,
    sameSite: env.COOKIE_SAME_SITE,
    path: '/',
  };
  res.clearCookie(AUTH_CONSTANTS.SESSION_COOKIE_NAME, { ...options, httpOnly: true });
  res.clearCookie(AUTH_CONSTANTS.CSRF_COOKIE_NAME, { ...options, httpOnly: false });
}

export const authController = {
  async login(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { cardNumber, pin } = req.body as { cardNumber: string; pin: string };
      const result = await authService.loginCustomer(cardNumber, pin, getMetadata(req));
      const csrfToken = setAuthCookies(res, result.rawSessionToken, result.expiresAt);

      sendSuccess(
        res,
        {
          user: result.user,
          accounts: result.accounts,
          activeCard: result.activeCard,
          csrfToken,
        },
        'Authentication successful',
      );
    } catch (error) {
      next(error);
    }
  },

  async adminLogin(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { email, password } = req.body as { email: string; password: string };
      const result = await authService.loginAdmin(email, password, getMetadata(req));
      const csrfToken = setAuthCookies(res, result.rawSessionToken, result.expiresAt);

      sendSuccess(
        res,
        {
          user: result.user,
          csrfToken,
        },
        'Administrator authentication successful',
      );
    } catch (error) {
      next(error);
    }
  },

  async logout(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      await authService.logout(req.sessionId, req.authUser?.id, getMetadata(req));
      clearAuthCookies(res);
      sendSuccess(res, { loggedOut: true }, 'Logged out successfully');
    } catch (error) {
      next(error);
    }
  },

  async me(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.authUser) {
        throw new UnauthorizedError();
      }
      const data = await authService.getMe(req.authUser.id);
      let csrfToken = req.cookies?.[AUTH_CONSTANTS.CSRF_COOKIE_NAME] as string | undefined;
      if (!csrfToken) {
        const env = getEnv();
        csrfToken = generateOpaqueToken(24);
        res.cookie(AUTH_CONSTANTS.CSRF_COOKIE_NAME, csrfToken, {
          httpOnly: false,
          secure: env.COOKIE_SECURE,
          sameSite: env.COOKIE_SAME_SITE,
          path: '/',
        });
      }

      sendSuccess(res, { ...data, csrfToken }, 'Authenticated profile retrieved');
    } catch (error) {
      next(error);
    }
  },

  async changePin(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.authUser) {
        throw new UnauthorizedError();
      }
      const { currentPin, newPin } = req.body as { currentPin: string; newPin: string };
      const result = await authService.changePin(
        req.authUser.id,
        currentPin,
        newPin,
        getMetadata(req),
      );
      sendSuccess(res, result, 'ATM PIN updated successfully');
    } catch (error) {
      next(error);
    }
  },
};
