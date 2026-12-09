import { Router } from 'express';
import { register, login, getMe, logout } from '../controllers/authController.js';
import { requireAuth, optionalAuth } from '../middleware/authMiddleware.js';
import {
  passengerLoginRateLimiter,
  passengerRegisterRateLimiter,
} from '../middleware/rateLimiter.js';

const router = Router();

router.post('/register', passengerRegisterRateLimiter, register);
router.post('/login', passengerLoginRateLimiter, login);
router.get('/me', requireAuth, getMe);
router.post('/logout', optionalAuth, logout);

export default router;
