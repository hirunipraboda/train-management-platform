import { trackingService } from '../services/tracking/trackingService.js';
import { sendSuccess, sendError } from '../utils/apiResponse.js';

export const getTrackedTrains = async (req, res, next) => {
  try {
    const [trains, status] = await Promise.all([
      trackingService.getTrackedTrains(),
      trackingService.getTrackingStatus(),
    ]);
    return sendSuccess(res, trains, 200, {
      total: trains.length,
      mode: status.mode,
      trackingAvailable: status.trackingAvailable,
      freshGpsCount: status.freshGpsCount,
      stationReportedCount: status.stationReportedCount,
      staleCount: status.staleCount,
    });
  } catch (error) {
    next(error);
  }
};

export const getTrainTracking = async (req, res, next) => {
  try {
    const { id } = req.params;
    const trackingData = await trackingService.getTrainTracking(id);
    if (!trackingData) {
      return sendError(res, `Live tracking data not available for train identifier '${id}'`, 404);
    }
    return sendSuccess(res, trackingData);
  } catch (error) {
    next(error);
  }
};

export const getTrainTrackingHistory = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { limit } = req.query;
    const history = await trackingService.getTrainHistory(id, limit);
    return sendSuccess(res, history, 200, { count: history.length });
  } catch (error) {
    next(error);
  }
};

export const getOperationalUpdates = async (req, res, next) => {
  try {
    const updates = await trackingService.getOperationalUpdates(req.query.limit);
    return sendSuccess(res, updates, 200, { count: updates.length });
  } catch (error) {
    next(error);
  }
};

export const getTrackingRoutes = async (req, res, next) => {
  try {
    const routes = trackingService.getTrackingRoutes();
    return sendSuccess(res, routes);
  } catch (error) {
    next(error);
  }
};

export const getTrackingStations = async (req, res, next) => {
  try {
    const stations = await trackingService.getTrackingStations();
    return sendSuccess(res, stations);
  } catch (error) {
    next(error);
  }
};

export const getTrackingStatus = async (req, res, next) => {
  try {
    const status = await trackingService.getTrackingStatus();
    return sendSuccess(res, status);
  } catch (error) {
    next(error);
  }
};

export const ingestGpsUpdate = async (req, res, next) => {
  try {
    const result = await trackingService.ingestGpsUpdate(req.body);
    return sendSuccess(res, result.location, result.duplicate ? 200 : 201, {
      duplicate: result.duplicate,
    });
  } catch (error) {
    next(error);
  }
};

export const ingestOperationalUpdate = async (req, res, next) => {
  try {
    const result = await trackingService.ingestOperationalUpdate(req.body);
    return sendSuccess(res, result.update, result.duplicate ? 200 : 201, {
      duplicate: result.duplicate,
    });
  } catch (error) {
    next(error);
  }
};
