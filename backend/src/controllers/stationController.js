import { stationService } from '../services/stationService.js';
import { sendSuccess, sendError } from '../utils/apiResponse.js';

export const getStations = async (req, res, next) => {
  try {
    const { search, active, province } = req.query;
    const stations = await stationService.getAllStations({ search, active, province });
    return sendSuccess(res, stations, 200, { count: stations.length });
  } catch (error) {
    next(error);
  }
};

export const getStationById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const station = await stationService.getStationById(id);
    if (!station) {
      return sendError(res, `Station not found with identifier '${id}'`, 404);
    }
    return sendSuccess(res, station);
  } catch (error) {
    next(error);
  }
};

export const createStation = async (req, res, next) => {
  try {
    const station = await stationService.createStation(req.body);
    return sendSuccess(res, station, 201);
  } catch (error) {
    next(error);
  }
};

export const updateStation = async (req, res, next) => {
  try {
    const station = await stationService.updateStation(req.params.id, req.body);
    return sendSuccess(res, station);
  } catch (error) {
    next(error);
  }
};

export const deactivateStation = async (req, res, next) => {
  try {
    const station = await stationService.deactivateStation(req.params.id);
    return sendSuccess(res, station);
  } catch (error) {
    next(error);
  }
};
