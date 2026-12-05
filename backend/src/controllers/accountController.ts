import type { NextFunction, Request, Response } from 'express';
import { UnauthorizedError } from '../errors/AppError.js';
import { accountService } from '../services/accountService.js';
import { sendSuccess } from '../utils/response.js';

export const accountController = {
  async getMyAccounts(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.authUser) throw new UnauthorizedError();
      const accounts = await accountService.getMyAccounts(req.authUser.id);
      sendSuccess(res, accounts, 'Customer accounts retrieved');
    } catch (error) {
      next(error);
    }
  },

  async getMyBalance(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.authUser) throw new UnauthorizedError();
      const accountId =
        typeof req.query.accountId === 'string' ? req.query.accountId : undefined;
      const balance = await accountService.getMyBalance(req.authUser.id, accountId);
      sendSuccess(res, balance, 'Account balance retrieved');
    } catch (error) {
      next(error);
    }
  },

  async getMyCards(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.authUser) throw new UnauthorizedError();
      const cards = await accountService.getMyCards(req.authUser.id);
      sendSuccess(res, cards, 'ATM cards retrieved');
    } catch (error) {
      next(error);
    }
  },
};
