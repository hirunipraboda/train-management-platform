import { trainService } from '../services/trainService.js';
import { sendSuccess, sendError } from '../utils/apiResponse.js';

export const getTrains = async (req, res, next) => {
  try {
    const { trainType, status, active, search } = req.query;
    const trains = await trainService.getAllTrains({ trainType, status, active, search });
    return sendSuccess(res, trains, 200, { count: trains.length });
  } catch (error) {
    next(error);
  }
};

export const getTrainById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const train = await trainService.getTrainById(id);
    if (!train) {
      return sendError(res, `Train not found with identifier '${id}'`, 404);
    }
    return sendSuccess(res, train);
  } catch (error) {
    next(error);
  }
};

export const createTrain = async (req, res, next) => {
  try {
    const train = await trainService.createTrain(req.body);
    return sendSuccess(res, train, 201);
  } catch (error) {
    next(error);
  }
};

export const updateTrain = async (req, res, next) => {
  try {
    const train = await trainService.updateTrain(req.params.id, req.body);
    return sendSuccess(res, train);
  } catch (error) {
    next(error);
  }
};

export const updateTrainStatus = async (req, res, next) => {
  try {
    const train = await trainService.updateTrainStatus(req.params.id, req.body.status);
    return sendSuccess(res, train);
  } catch (error) {
    next(error);
  }
};

export const deactivateTrain = async (req, res, next) => {
  try {
    const train = await trainService.deactivateTrain(req.params.id);
    return sendSuccess(res, train);
  } catch (error) {
    next(error);
  }
};
