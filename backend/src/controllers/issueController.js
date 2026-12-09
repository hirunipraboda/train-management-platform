import { issueService } from '../services/issueService.js';
import { sendSuccess, sendError } from '../utils/apiResponse.js';

export const getIssues = async (req, res, next) => {
  try {
    const { status, issueType, severity, search, page, limit } = req.query;
    const { items, meta } = await issueService.getAllIssues({
      status,
      issueType,
      severity,
      search,
      page,
      limit,
      paginated: true,
    });
    return sendSuccess(res, items, 200, meta);
  } catch (error) {
    next(error);
  }
};

export const getIssueById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const issue = await issueService.getIssueById(id);
    if (!issue) {
      return sendError(res, `Issue not found with ID or reportId '${id}'`, 404);
    }
    return sendSuccess(res, issue);
  } catch (error) {
    next(error);
  }
};

export const createIssue = async (req, res, next) => {
  try {
    const {
      trainId,
      routeId,
      stationId,
      issueType,
      description,
      severity,
      journeyRoute,
      stationLocation,
      incidentDate,
      incidentTime,
      date,
      time,
    } = req.body;
    const issue = await issueService.createIssue({
      trainId,
      routeId,
      stationId,
      issueType,
      description,
      severity,
      journeyRoute,
      stationLocation,
      incidentDate: incidentDate || date || '',
      incidentTime: incidentTime || time || '',
    });
    return sendSuccess(res, issue, 201);
  } catch (error) {
    next(error);
  }
};

export const updateIssueStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    const updated = await issueService.updateIssueStatus(id, status);
    return sendSuccess(res, updated);
  } catch (error) {
    next(error);
  }
};

export const deleteIssue = async (req, res, next) => {
  try {
    const { id } = req.params;
    const deleted = await issueService.deleteIssue(id);
    return sendSuccess(res, { message: 'Issue report deleted successfully', issue: deleted });
  } catch (error) {
    next(error);
  }
};
