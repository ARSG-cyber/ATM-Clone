import { Router } from 'express';
import { customerController } from '../controllers/customerController.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { updateProfileSchema } from '../validators/schemas.js';

const router = Router();

router.use(requireAuth, requireRole('CUSTOMER'));

router.get('/me', customerController.getMe);
router.patch('/me', validateBody(updateProfileSchema), customerController.updateMe);

export default router;
