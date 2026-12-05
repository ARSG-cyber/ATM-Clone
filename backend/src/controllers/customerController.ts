import type { NextFunction, Request, Response } from 'express';
import { UnauthorizedError } from '../errors/AppError.js';
import { customerService } from '../services/customerService.js';
import { sendSuccess } from '../utils/response.js';

function getMetadata(req: Request) {
  return {
    ipAddress: req.ip ?? null,
    userAgent: req.get('user-agent') ?? null,
  };
}

export const customerController = {
  async getMe(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.authUser) throw new UnauthorizedError();
      const customer = await customerService.getProfile(req.authUser.id);
      sendSuccess(res, customer, 'Customer profile retrieved');
    } catch (error) {
      next(error);
    }
  },

  async updateMe(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.authUser) throw new UnauthorizedError();
      const updated = await customerService.updateProfile(
        req.authUser.id,
        req.body,
        getMetadata(req),
      );
      sendSuccess(res, updated, 'Customer profile updated');
    } catch (error) {
      next(error);
    }
  },
};
