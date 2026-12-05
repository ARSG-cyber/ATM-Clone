import { Router } from 'express';
import { authController } from '../controllers/authController.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { authRateLimiter, pinOperationRateLimiter } from '../middleware/rateLimit.js';
import { validateBody } from '../middleware/validate.js';
import { changePinSchema, customerLoginSchema } from '../validators/schemas.js';

const router = Router();

router.post('/login', authRateLimiter, validateBody(customerLoginSchema), authController.login);
router.post('/logout', requireAuth, authController.logout);
router.get('/me', requireAuth, authController.me);
router.post(
  '/change-pin',
  requireAuth,
  requireRole('CUSTOMER'),
  pinOperationRateLimiter,
  validateBody(changePinSchema),
  authController.changePin,
);

export default router;
