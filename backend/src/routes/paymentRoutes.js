import { Router } from 'express';
import {
  getPaymentConfig,
  createPayment,
  handlePaymentWebhook,
  getPaymentById,
  getPaymentByBooking,
} from '../controllers/paymentController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { paymentCreateRateLimiter } from '../middleware/rateLimiter.js';

const router = Router();

router.get('/config', getPaymentConfig);
router.post('/webhook', handlePaymentWebhook);
router.post('/create', requireAuth, paymentCreateRateLimiter, createPayment);
router.get('/booking/:bookingId', requireAuth, getPaymentByBooking);
router.get('/:id', requireAuth, getPaymentById);

export default router;
