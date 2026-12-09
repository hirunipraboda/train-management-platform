import { Router } from 'express';
import {
  getFeedback,
  getFeedbackByTrain,
  getFeedbackSummary,
  createFeedback,
} from '../controllers/feedbackController.js';
import { feedbackCreateRateLimiter } from '../middleware/rateLimiter.js';

const router = Router();

router.get('/', getFeedback);
router.post('/', feedbackCreateRateLimiter, createFeedback);
router.get('/train/:trainId', getFeedbackByTrain);
router.get('/summary/:trainId', getFeedbackSummary);

export default router;
