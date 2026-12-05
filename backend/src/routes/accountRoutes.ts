import { Router } from 'express';
import { accountController } from '../controllers/accountController.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();

router.use(requireAuth, requireRole('CUSTOMER'));

router.get('/me', accountController.getMyAccounts);
router.get('/me/balance', accountController.getMyBalance);
router.get('/me/cards', accountController.getMyCards);

export default router;
