import { Router } from 'express';
import { z } from 'zod';
import { adminController } from '../controllers/adminController.js';
import { authController } from '../controllers/authController.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { authRateLimiter } from '../middleware/rateLimit.js';
import { validateBody, validateParams, validateQuery } from '../middleware/validate.js';
import {
  adminAccountQuerySchema,
  adminAuditLogQuerySchema,
  adminCardQuerySchema,
  adminCreateAccountSchema,
  adminCreateCustomerSchema,
  adminCustomerQuerySchema,
  adminIssueCardSchema,
  adminLoginSchema,
  adminTransactionQuerySchema,
  adminUpdateAccountStatusSchema,
  adminUpdateCardStatusSchema,
  adminUpdateCustomerSchema,
  adminUpdateLimitSchema,
  idParamSchema,
} from '../validators/schemas.js';

const router = Router();

router.post(
  '/auth/login',
  authRateLimiter,
  validateBody(adminLoginSchema),
  authController.adminLogin,
);

router.use(requireAuth, requireRole('ADMIN'));

router.get('/dashboard', adminController.getDashboard);

router.get('/customers', validateQuery(adminCustomerQuerySchema), adminController.listCustomers);
router.get('/customers/:id', validateParams(idParamSchema), adminController.getCustomerDetails);
router.post('/customers', validateBody(adminCreateCustomerSchema), adminController.createCustomer);
router.patch(
  '/customers/:id',
  validateParams(idParamSchema),
  validateBody(adminUpdateCustomerSchema),
  adminController.updateCustomer,
);

router.get('/accounts', validateQuery(adminAccountQuerySchema), adminController.listAccounts);
router.post('/accounts', validateBody(adminCreateAccountSchema), adminController.createAccount);
router.patch(
  '/accounts/:id/status',
  validateParams(idParamSchema),
  validateBody(adminUpdateAccountStatusSchema),
  adminController.updateAccountStatus,
);

router.get('/cards', validateQuery(adminCardQuerySchema), adminController.listCards);
router.post('/cards', validateBody(adminIssueCardSchema), adminController.issueCard);
router.patch(
  '/cards/:id/status',
  validateParams(idParamSchema),
  validateBody(adminUpdateCardStatusSchema),
  adminController.updateCardStatus,
);

router.get(
  '/transactions',
  validateQuery(adminTransactionQuerySchema),
  adminController.listTransactions,
);
router.get('/audit-logs', validateQuery(adminAuditLogQuerySchema), adminController.listAuditLogs);
router.get('/settings', adminController.getSettings);
router.patch(
  '/settings/limits/:accountType',
  validateParams(z.object({ accountType: z.enum(['SAVINGS', 'CHECKING']) })),
  validateBody(adminUpdateLimitSchema),
  adminController.updateLimit,
);

export default router;
