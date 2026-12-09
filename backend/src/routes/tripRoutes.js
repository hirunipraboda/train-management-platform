import { Router } from 'express';
import {
  getTrips,
  getTripById,
  searchTrips,
  generateTrips,
  updateTripStatus,
} from '../controllers/tripController.js';
import { requireAuth, requireRole, validateObjectId } from '../middleware/authMiddleware.js';
import { ROLES } from '../utils/constants.js';

const router = Router();

router.get('/search', searchTrips);
router.get('/', getTrips);
router.get('/:id', validateObjectId('id'), getTripById);
router.post('/generate', requireAuth, requireRole(ROLES.ADMIN, ROLES.OPERATOR), generateTrips);
router.patch('/:id/status', requireAuth, requireRole(ROLES.ADMIN, ROLES.OPERATOR), validateObjectId('id'), updateTripStatus);

export default router;
