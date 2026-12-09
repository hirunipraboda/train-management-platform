import { scheduleService } from '../services/scheduleService.js';
import { sendSuccess, sendError } from '../utils/apiResponse.js';

export const getSchedules = async (req, res, next) => {
  try {
    const schedules = await scheduleService.getAllSchedules();
    return sendSuccess(res, schedules, 200, { count: schedules.length });
  } catch (error) {
    next(error);
  }
};

export const getScheduleById = async (req, res, next) => {
  try {
    const schedule = await scheduleService.getScheduleById(req.params.id);
    if (!schedule) {
      return sendError(res, `Schedule not found with ID '${req.params.id}'.`, 404);
    }
    return sendSuccess(res, schedule);
  } catch (error) {
    next(error);
  }
};

export const searchSchedules = async (req, res, next) => {
  try {
    const { from, to, date, trainType, passengers, trainClass, sortBy } = req.query;
    if (!from || !to) {
      return sendError(res, 'Both departure station (from) and destination station (to) are required.', 400);
    }
    const schedules = await scheduleService.searchSchedules({
      from,
      to,
      date,
      trainType,
      passengers,
      trainClass,
      sortBy,
    });
    return sendSuccess(res, schedules, 200, {
      count: schedules.length,
      from,
      to,
      date: date || null,
      passengers: Number(passengers) || 1,
      trainClass: trainClass || null,
    });
  } catch (error) {
    next(error);
  }
};

export const createSchedule = async (req, res, next) => {
  try {
    const schedule = await scheduleService.createSchedule(req.body);
    return sendSuccess(res, schedule, 201);
  } catch (error) {
    next(error);
  }
};

export const updateSchedule = async (req, res, next) => {
  try {
    const schedule = await scheduleService.updateSchedule(req.params.id, req.body);
    return sendSuccess(res, schedule);
  } catch (error) {
    next(error);
  }
};

export const suspendSchedule = async (req, res, next) => {
  try {
    const { suspended = true, suspensionReason = '' } = req.body;
    const schedule = await scheduleService.suspendSchedule(req.params.id, suspended, suspensionReason);
    return sendSuccess(res, schedule);
  } catch (error) {
    next(error);
  }
};

export const addScheduleException = async (req, res, next) => {
  try {
    const schedule = await scheduleService.addScheduleException(req.params.id, req.body);
    return sendSuccess(res, schedule);
  } catch (error) {
    next(error);
  }
};
