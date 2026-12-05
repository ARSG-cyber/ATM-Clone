import type { TransactionStatus, TransactionType } from '@prisma/client';
import type { NextFunction, Request, Response } from 'express';
import { UnauthorizedError } from '../errors/AppError.js';
import { atmService } from '../services/atmService.js';
import { sendSuccess } from '../utils/response.js';

function getMetadata(req: Request) {
  return {
    ipAddress: req.ip ?? null,
    userAgent: req.get('user-agent') ?? null,
  };
}

export const atmController = {
  async withdraw(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.authUser) throw new UnauthorizedError();
      const idempotencyKey =
        req.body.idempotencyKey ?? req.get('idempotency-key') ?? undefined;
      const result = await atmService.withdraw(
        req.authUser.id,
        { ...req.body, idempotencyKey },
        getMetadata(req),
      );
      sendSuccess(
        res,
        result,
        result.idempotentReplay ? 'Idempotent withdrawal replay' : 'Cash withdrawal completed',
        result.idempotentReplay ? 200 : 201,
      );
    } catch (error) {
      next(error);
    }
  },

  async deposit(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.authUser) throw new UnauthorizedError();
      const idempotencyKey =
        req.body.idempotencyKey ?? req.get('idempotency-key') ?? undefined;
      const result = await atmService.deposit(
        req.authUser.id,
        { ...req.body, idempotencyKey },
        getMetadata(req),
      );
      sendSuccess(
        res,
        result,
        result.idempotentReplay ? 'Idempotent deposit replay' : 'Cash deposit completed',
        result.idempotentReplay ? 200 : 201,
      );
    } catch (error) {
      next(error);
    }
  },

  async transfer(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.authUser) throw new UnauthorizedError();
      const idempotencyKey =
        req.body.idempotencyKey ?? req.get('idempotency-key') ?? undefined;
      const result = await atmService.transfer(
        req.authUser.id,
        { ...req.body, idempotencyKey },
        getMetadata(req),
      );
      sendSuccess(
        res,
        result,
        result.idempotentReplay ? 'Idempotent transfer replay' : 'Funds transfer completed',
        result.idempotentReplay ? 200 : 201,
      );
    } catch (error) {
      next(error);
    }
  },

  async listTransactions(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.authUser) throw new UnauthorizedError();
      const query = req.query as unknown as {
        page: number;
        limit: number;
        type?: TransactionType;
        status?: TransactionStatus;
        startDate?: string;
        endDate?: string;
        sortBy: 'createdAt' | 'amount';
        sortOrder: 'asc' | 'desc';
        search?: string;
      };
      const result = await atmService.listCustomerTransactions(req.authUser.id, query);
      sendSuccess(res, result.items, 'Transactions retrieved', 200, result.meta);
    } catch (error) {
      next(error);
    }
  },

  async getTransactionById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.authUser) throw new UnauthorizedError();
      const transaction = await atmService.getCustomerTransactionById(
        req.authUser.id,
        req.params.id as string,
      );
      sendSuccess(res, transaction, 'Transaction details retrieved');
    } catch (error) {
      next(error);
    }
  },
};
