import { Router } from 'express';
import { getTripAvailability } from '../controllers/availabilityController.js';
import { validateObjectId } from '../middleware/authMiddleware.js';

const router = Router();

router.get('/trips/:tripId', validateObjectId('tripId'), getTripAvailability);

export default router;
