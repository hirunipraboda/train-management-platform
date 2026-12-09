import { Router } from 'express';
import {
  getStations,
  getStationById,
  createStation,
  updateStation,
  deactivateStation,
} from '../controllers/stationController.js';
import { requireAuth, requireRole, validateObjectId } from '../middleware/authMiddleware.js';
import { ROLES } from '../utils/constants.js';

const router = Router();

router.get('/', getStations);
router.get('/:id', getStationById);
router.post('/', requireAuth, requireRole(ROLES.ADMIN, ROLES.OPERATOR), createStation);
router.put('/:id', requireAuth, requireRole(ROLES.ADMIN, ROLES.OPERATOR), validateObjectId('id'), updateStation);
router.patch('/:id/deactivate', requireAuth, requireRole(ROLES.ADMIN, ROLES.OPERATOR), validateObjectId('id'), deactivateStation);

export default router;
