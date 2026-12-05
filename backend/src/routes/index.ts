import { Router } from 'express';
import accountRoutes from './accountRoutes.js';
import adminRoutes from './adminRoutes.js';
import atmRoutes from './atmRoutes.js';
import authRoutes from './authRoutes.js';
import customerRoutes from './customerRoutes.js';

const router = Router();

router.get('/health', (_req, res) => {
  res.status(200).json({
    success: true,
    message: 'ATM Simulator API is operational',
    data: {
      service: 'atm-simulator-api',
      timestamp: new Date().toISOString(),
    },
  });
});

router.use('/auth', authRoutes);
router.use('/accounts', accountRoutes);
router.use('/atm', atmRoutes);
router.use('/customers', customerRoutes);
router.use('/admin', adminRoutes);

export default router;
