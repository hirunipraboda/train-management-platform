import { Router } from 'express';
import {
  getTrains,
  getTrainById,
  createTrain,
  updateTrain,
  updateTrainStatus,
  deactivateTrain,
} from '../controllers/trainController.js';
import { requireAuth, requireRole, validateObjectId } from '../middleware/authMiddleware.js';
import { ROLES } from '../utils/constants.js';

const router = Router();

router.get('/', getTrains);
router.get('/:id', getTrainById);
router.post('/', requireAuth, requireRole(ROLES.ADMIN, ROLES.OPERATOR), createTrain);
router.put('/:id', requireAuth, requireRole(ROLES.ADMIN, ROLES.OPERATOR), validateObjectId('id'), updateTrain);
router.patch('/:id/status', requireAuth, requireRole(ROLES.ADMIN, ROLES.OPERATOR), validateObjectId('id'), updateTrainStatus);
router.patch('/:id/deactivate', requireAuth, requireRole(ROLES.ADMIN, ROLES.OPERATOR), validateObjectId('id'), deactivateTrain);

export default router;
