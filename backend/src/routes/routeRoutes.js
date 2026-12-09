import { Router } from 'express';
import {
  getRoutes,
  getRouteById,
  createRoute,
  updateRoute,
  deactivateRoute,
} from '../controllers/routeController.js';
import { requireAuth, requireRole, validateObjectId } from '../middleware/authMiddleware.js';
import { ROLES } from '../utils/constants.js';

const router = Router();

router.get('/', getRoutes);
router.get('/:id', validateObjectId('id'), getRouteById);
router.post('/', requireAuth, requireRole(ROLES.ADMIN, ROLES.OPERATOR), createRoute);
router.put('/:id', requireAuth, requireRole(ROLES.ADMIN, ROLES.OPERATOR), validateObjectId('id'), updateRoute);
router.patch('/:id/deactivate', requireAuth, requireRole(ROLES.ADMIN, ROLES.OPERATOR), validateObjectId('id'), deactivateRoute);

export default router;
