import { Router } from 'express';
import { atmController } from '../controllers/atmController.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validateBody, validateParams, validateQuery } from '../middleware/validate.js';
import {
  depositSchema,
  idParamSchema,
  transactionQuerySchema,
  transferSchema,
  withdrawSchema,
} from '../validators/schemas.js';

const router = Router();

router.use(requireAuth, requireRole('CUSTOMER'));

router.post('/withdraw', validateBody(withdrawSchema), atmController.withdraw);
router.post('/deposit', validateBody(depositSchema), atmController.deposit);
router.post('/transfer', validateBody(transferSchema), atmController.transfer);
router.get('/transactions', validateQuery(transactionQuerySchema), atmController.listTransactions);
router.get(
  '/transactions/:id',
  validateParams(idParamSchema),
  atmController.getTransactionById,
);

export default router;
