import type {
  AccountStatus,
  AccountType,
  CardStatus,
  TransactionStatus,
  TransactionType,
  UserStatus,
} from '@prisma/client';
import type { NextFunction, Request, Response } from 'express';
import { UnauthorizedError } from '../errors/AppError.js';
import { adminService } from '../services/adminService.js';
import { sendSuccess } from '../utils/response.js';

function getMetadata(req: Request) {
  return {
    ipAddress: req.ip ?? null,
    userAgent: req.get('user-agent') ?? null,
  };
}

export const adminController = {
  async getDashboard(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const data = await adminService.getDashboardStats();
      sendSuccess(res, data, 'Admin dashboard metrics retrieved');
    } catch (error) {
      next(error);
    }
  },

  async listCustomers(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const query = req.query as unknown as {
        page: number;
        limit: number;
        search?: string;
        status?: UserStatus;
      };
      const result = await adminService.listCustomers(query);
      sendSuccess(res, result.items, 'Customers retrieved', 200, result.meta);
    } catch (error) {
      next(error);
    }
  },

  async getCustomerDetails(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const customer = await adminService.getCustomerDetails(req.params.id as string);
      sendSuccess(res, customer, 'Customer details retrieved');
    } catch (error) {
      next(error);
    }
  },

  async createCustomer(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.authUser) throw new UnauthorizedError();
      const result = await adminService.createCustomer(
        req.authUser.id,
        req.body,
        getMetadata(req),
      );
      sendSuccess(res, result, 'Customer created successfully', 201);
    } catch (error) {
      next(error);
    }
  },

  async updateCustomer(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.authUser) throw new UnauthorizedError();
      const updated = await adminService.updateCustomer(
        req.authUser.id,
        req.params.id as string,
        req.body,
        getMetadata(req),
      );
      sendSuccess(res, updated, 'Customer updated successfully');
    } catch (error) {
      next(error);
    }
  },

  async listAccounts(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const query = req.query as unknown as {
        page: number;
        limit: number;
        search?: string;
        status?: AccountStatus;
        accountType?: AccountType;
      };
      const result = await adminService.listAccounts(query);
      sendSuccess(res, result.items, 'Accounts retrieved', 200, result.meta);
    } catch (error) {
      next(error);
    }
  },

  async createAccount(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.authUser) throw new UnauthorizedError();
      const account = await adminService.createAccount(
        req.authUser.id,
        req.body,
        getMetadata(req),
      );
      sendSuccess(res, account, 'Account created successfully', 201);
    } catch (error) {
      next(error);
    }
  },

  async updateAccountStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.authUser) throw new UnauthorizedError();
      const updated = await adminService.updateAccountStatus(
        req.authUser.id,
        req.params.id as string,
        req.body.status,
        getMetadata(req),
      );
      sendSuccess(res, updated, 'Account status updated');
    } catch (error) {
      next(error);
    }
  },

  async listCards(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const query = req.query as unknown as {
        page: number;
        limit: number;
        status?: CardStatus;
        search?: string;
      };
      const result = await adminService.listCards(query);
      sendSuccess(res, result.items, 'ATM cards retrieved', 200, result.meta);
    } catch (error) {
      next(error);
    }
  },

  async issueCard(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.authUser) throw new UnauthorizedError();
      const card = await adminService.issueCard(req.authUser.id, req.body, getMetadata(req));
      sendSuccess(res, card, 'ATM card issued successfully', 201);
    } catch (error) {
      next(error);
    }
  },

  async updateCardStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.authUser) throw new UnauthorizedError();
      const updated = await adminService.updateCardStatus(
        req.authUser.id,
        req.params.id as string,
        req.body.status,
        getMetadata(req),
      );
      sendSuccess(res, updated, 'ATM card status updated');
    } catch (error) {
      next(error);
    }
  },

  async listTransactions(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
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
        customerId?: string;
        accountId?: string;
      };
      const result = await adminService.listTransactions(query);
      sendSuccess(res, result.items, 'All transactions retrieved', 200, result.meta);
    } catch (error) {
      next(error);
    }
  },

  async listAuditLogs(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const query = req.query as unknown as {
        page: number;
        limit: number;
        action?: string;
        entityType?: string;
        userId?: string;
      };
      const result = await adminService.listAuditLogs(query);
      sendSuccess(res, result.items, 'Audit logs retrieved', 200, result.meta);
    } catch (error) {
      next(error);
    }
  },

  async getSettings(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const settings = await adminService.getSystemSettings();
      sendSuccess(res, settings, 'System settings retrieved');
    } catch (error) {
      next(error);
    }
  },

  async updateLimit(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.authUser) throw new UnauthorizedError();
      const accountType = req.params.accountType as AccountType;
      const updated = await adminService.updateLimit(
        req.authUser.id,
        accountType,
        req.body,
        getMetadata(req),
      );
      sendSuccess(res, updated, 'Transaction limit updated');
    } catch (error) {
      next(error);
    }
  },
};
