import { Router } from 'express';
import {
  getIssues,
  getIssueById,
  createIssue,
  updateIssueStatus,
  deleteIssue,
} from '../controllers/issueController.js';
import { requireAuth, requireRole, validateObjectId } from '../middleware/authMiddleware.js';
import { issueCreateRateLimiter } from '../middleware/rateLimiter.js';
import { ROLES } from '../utils/constants.js';

const router = Router();

// Public issue tracking and passenger submission
router.get('/', getIssues);
router.post('/', issueCreateRateLimiter, createIssue);
router.get('/:id', getIssueById);

// Protected administrative / operational issue management
router.put(
  '/:id/status',
  requireAuth,
  requireRole(ROLES.ADMIN, ROLES.OPERATOR),
  validateObjectId('id'),
  updateIssueStatus
);
router.delete(
  '/:id',
  requireAuth,
  requireRole(ROLES.ADMIN),
  validateObjectId('id'),
  deleteIssue
);

export default router;
