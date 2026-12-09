import { Router } from 'express';
import {
  getSchedules,
  getScheduleById,
  searchSchedules,
  createSchedule,
  updateSchedule,
  suspendSchedule,
  addScheduleException,
} from '../controllers/scheduleController.js';
import { requireAuth, requireRole, validateObjectId } from '../middleware/authMiddleware.js';
import { ROLES } from '../utils/constants.js';

const router = Router();

router.get('/search', searchSchedules);
router.get('/', getSchedules);
router.get('/:id', validateObjectId('id'), getScheduleById);
router.post('/', requireAuth, requireRole(ROLES.ADMIN, ROLES.OPERATOR), createSchedule);
router.put('/:id', requireAuth, requireRole(ROLES.ADMIN, ROLES.OPERATOR), validateObjectId('id'), updateSchedule);
router.patch('/:id/suspend', requireAuth, requireRole(ROLES.ADMIN, ROLES.OPERATOR), validateObjectId('id'), suspendSchedule);
router.post('/:id/exceptions', requireAuth, requireRole(ROLES.ADMIN, ROLES.OPERATOR), validateObjectId('id'), addScheduleException);

export default router;
