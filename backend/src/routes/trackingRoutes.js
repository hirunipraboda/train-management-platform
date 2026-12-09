import { Router } from 'express';
import {
  getTrackedTrains,
  getTrainTracking,
  getTrainTrackingHistory,
  getOperationalUpdates,
  getTrackingRoutes,
  getTrackingStations,
  getTrackingStatus,
  ingestGpsUpdate,
  ingestOperationalUpdate,
} from '../controllers/trackingController.js';
import { requireAuth, requireRole } from '../middleware/authMiddleware.js';
import { ROLES } from '../utils/constants.js';

const router = Router();

router.get('/trains', getTrackedTrains);
router.get('/trains/:id', getTrainTracking);
router.get('/trains/:id/history', getTrainTrackingHistory);
router.get('/updates', getOperationalUpdates);
router.get('/routes', getTrackingRoutes);
router.get('/routes/all', getTrackingRoutes);
router.get('/routes/:id', getTrackingRoutes);
router.get('/stations', getTrackingStations);
router.get('/status', getTrackingStatus);

// Protected ingestion endpoints for authorized GPS & operational feeds
router.post('/ingest/gps', requireAuth, requireRole(ROLES.ADMIN, ROLES.OPERATOR), ingestGpsUpdate);
router.post('/ingest/operational', requireAuth, requireRole(ROLES.ADMIN, ROLES.OPERATOR), ingestOperationalUpdate);

export default router;
