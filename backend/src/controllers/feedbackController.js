import { feedbackService } from '../services/feedbackService.js';
import { sendSuccess } from '../utils/apiResponse.js';

export const getFeedback = async (req, res, next) => {
  try {
    const { trainId, routeId, page, limit } = req.query;
    const { items, meta } = await feedbackService.getAllFeedback({
      trainId,
      routeId,
      page,
      limit,
      paginated: true,
    });
    return sendSuccess(res, items, 200, meta);
  } catch (error) {
    next(error);
  }
};

export const getFeedbackByTrain = async (req, res, next) => {
  try {
    const { trainId } = req.params;
    const list = await feedbackService.getFeedbackByTrain(trainId);
    return sendSuccess(res, list);
  } catch (error) {
    next(error);
  }
};

export const getFeedbackSummary = async (req, res, next) => {
  try {
    const { trainId } = req.params;
    const summary = await feedbackService.getFeedbackSummary(trainId);
    return sendSuccess(res, summary);
  } catch (error) {
    next(error);
  }
};

export const createFeedback = async (req, res, next) => {
  try {
    const {
      trainId,
      routeId,
      rating,
      punctualityRating,
      cleanlinessRating,
      comfortRating,
      staffServiceRating,
      comment,
      travelDate,
      travelClass,
    } = req.body;
    const created = await feedbackService.createFeedback({
      trainId,
      routeId,
      rating,
      punctualityRating,
      cleanlinessRating,
      comfortRating,
      staffServiceRating,
      comment,
      travelDate,
      travelClass,
    });
    return sendSuccess(res, created, 201);
  } catch (error) {
    next(error);
  }
};
