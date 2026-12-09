import { Router } from 'express';
import {
  createBooking,
  getBookings,
  getBookingById,
  getBookingTickets,
  cancelBooking,
} from '../controllers/bookingController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { bookingCreateRateLimiter } from '../middleware/rateLimiter.js';

const router = Router();

router.get('/', requireAuth, getBookings);
router.post('/', requireAuth, bookingCreateRateLimiter, createBooking);
router.get('/:id', requireAuth, getBookingById);
router.get('/:id/tickets', requireAuth, getBookingTickets);
router.put('/:id/cancel', requireAuth, cancelBooking);

export default router;
