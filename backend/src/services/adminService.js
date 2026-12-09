import mongoose from 'mongoose';
import User from '../models/User.js';
import { Train } from '../models/Train.js';
import { Station } from '../models/Station.js';
import { Route } from '../models/Route.js';
import { Schedule } from '../models/Schedule.js';
import { Booking } from '../models/Booking.js';
import { Ticket } from '../models/Ticket.js';
import { Fare } from '../models/Fare.js';
import { Feedback } from '../models/Feedback.js';
import { TransportIssue } from '../models/TransportIssue.js';
import { AdminAuditLog } from '../models/AdminAuditLog.js';
import { bookingService } from './bookingService.js';
import { buildSafeRegex } from '../utils/regex.js';
import { parsePagination } from '../utils/pagination.js';
import {
  BOOKING_STATUS,
  PAYMENT_STATUS,
  ISSUE_STATUS,
  TRAIN_CLASSES,
  PASSENGER_TYPES,
  ROLES,
} from '../utils/constants.js';

const buildDateRangeMatch = (from, to, field = 'createdAt') => {
  const range = {};
  if (from) {
    const start = new Date(from);
    if (!Number.isNaN(start.getTime())) {
      range.$gte = start;
    }
  }
  if (to) {
    const end = new Date(to);
    if (!Number.isNaN(end.getTime())) {
      end.setHours(23, 59, 59, 999);
      range.$lte = end;
    }
  }
  return Object.keys(range).length > 0 ? { [field]: range } : {};
};

export const adminService = {
  async recordAuditLog({
    admin = null,
    action,
    resourceType,
    resourceId = '',
    summary = '',
    metadata = {},
    ipAddress = '',
  }) {
    try {
      if (mongoose.connection.readyState !== 1) return null;
      return await AdminAuditLog.create({
        adminId: admin?._id && mongoose.isValidObjectId(admin._id) ? admin._id : null,
        adminUsername: admin?.username || admin?.email || 'admin',
        action,
        resourceType,
        resourceId: resourceId ? String(resourceId) : '',
        summary,
        metadata,
        ipAddress,
      });
    } catch (err) {
      console.error('[AdminAuditLog] Failed to record audit entry:', err.message);
      return null;
    }
  },

  async getOpenIssuesCount() {
    const openIssueReports = await TransportIssue.countDocuments({
      status: { $ne: ISSUE_STATUS.RESOLVED },
    });
    return { openIssueReports };
  },

  async getDashboardOverview() {
    const [
      totalPassengers,
      totalTrains,
      totalStations,
      totalRoutes,
      totalSchedules,
      totalBookings,
      confirmedBookings,
      pendingPayments,
      cancelledBookings,
      openIssueReports,
      bookingTrends,
      bookingStatusDist,
      passengerTrends,
      popularRoutes,
      feedbackRatings,
      issueCategories,
      recentBookings,
      recentPassengers,
      recentFeedback,
      recentIssues,
    ] = await Promise.all([
      User.countDocuments({ role: ROLES.PASSENGER }),
      Train.countDocuments({}),
      Station.countDocuments({}),
      Route.countDocuments({}),
      Schedule.countDocuments({}),
      Booking.countDocuments({}),
      Booking.countDocuments({ bookingStatus: BOOKING_STATUS.CONFIRMED }),
      Booking.countDocuments({ paymentStatus: PAYMENT_STATUS.PENDING }),
      Booking.countDocuments({ bookingStatus: BOOKING_STATUS.CANCELLED }),
      TransportIssue.countDocuments({ status: { $ne: ISSUE_STATUS.RESOLVED } }),

      // Booking trends over time (last 30 days grouped by YYYY-MM-DD)
      Booking.aggregate([
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
            count: { $sum: 1 },
            revenue: {
              $sum: {
                $cond: [{ $eq: ['$paymentStatus', PAYMENT_STATUS.PAID] }, '$totalAmount', 0],
              },
            },
          },
        },
        { $sort: { _id: 1 } },
        { $limit: 30 },
        { $project: { _id: 0, date: '$_id', count: 1, revenue: 1 } },
      ]),

      // Booking status distribution
      Booking.aggregate([
        { $group: { _id: '$bookingStatus', count: { $sum: 1 } } },
        { $project: { _id: 0, status: '$_id', count: 1 } },
      ]),

      // Passenger registration trends
      User.aggregate([
        { $match: { role: ROLES.PASSENGER } },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
        { $limit: 30 },
        { $project: { _id: 0, date: '$_id', count: 1 } },
      ]),

      // Most frequently booked routes
      Booking.aggregate([
        {
          $group: {
            _id: { origin: '$originStation', destination: '$destinationStation' },
            bookings: { $sum: 1 },
            revenue: {
              $sum: {
                $cond: [{ $eq: ['$paymentStatus', PAYMENT_STATUS.PAID] }, '$totalAmount', 0],
              },
            },
          },
        },
        { $sort: { bookings: -1 } },
        { $limit: 6 },
        {
          $lookup: {
            from: 'stations',
            localField: '_id.origin',
            foreignField: '_id',
            as: 'originDoc',
          },
        },
        {
          $lookup: {
            from: 'stations',
            localField: '_id.destination',
            foreignField: '_id',
            as: 'destDoc',
          },
        },
        {
          $project: {
            _id: 0,
            routeLabel: {
              $concat: [
                { $ifNull: [{ $arrayElemAt: ['$originDoc.name', 0] }, 'Origin'] },
                ' → ',
                { $ifNull: [{ $arrayElemAt: ['$destDoc.name', 0] }, 'Destination'] },
              ],
            },
            bookings: 1,
            revenue: 1,
          },
        },
      ]),

      // Feedback rating distribution (1..5)
      Feedback.aggregate([
        { $group: { _id: '$rating', count: { $sum: 1 } } },
        { $sort: { _id: 1 } },
        { $project: { _id: 0, rating: '$_id', count: 1 } },
      ]),

      // Reported issue categories
      TransportIssue.aggregate([
        { $group: { _id: '$issueType', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $project: { _id: 0, category: '$_id', count: 1 } },
      ]),

      // Recent activity feeds
      Booking.find({})
        .populate('train', 'trainNumber trainName')
        .populate('originStation', 'name code')
        .populate('destinationStation', 'name code')
        .sort({ createdAt: -1 })
        .limit(5)
        .lean(),

      User.find({ role: ROLES.PASSENGER })
        .select('fullName email phone status createdAt')
        .sort({ createdAt: -1 })
        .limit(5)
        .lean(),

      Feedback.find({})
        .populate('trainId', 'trainNumber trainName')
        .sort({ createdAt: -1 })
        .limit(5)
        .lean(),

      TransportIssue.find({})
        .populate('trainId', 'trainNumber trainName')
        .populate('stationId', 'name code')
        .sort({ createdAt: -1 })
        .limit(5)
        .lean(),
    ]);

    return {
      stats: {
        totalPassengers,
        totalTrains,
        totalStations,
        totalRoutes,
        totalSchedules,
        totalBookings,
        confirmedBookings,
        pendingPayments,
        cancelledBookings,
        openIssueReports,
      },
      charts: {
        bookingTrends,
        bookingStatusDistribution: bookingStatusDist,
        passengerTrends,
        popularRoutes,
        feedbackRatingDistribution: feedbackRatings,
        issueCategories,
      },
      recentActivity: {
        bookings: recentBookings,
        passengers: recentPassengers,
        feedback: recentFeedback,
        issues: recentIssues,
      },
    };
  },

  async getAnalytics({ from, to } = {}) {
    const bookingMatch = buildDateRangeMatch(from, to, 'createdAt');
    const userMatch = { role: ROLES.PASSENGER, ...buildDateRangeMatch(from, to, 'createdAt') };
    const feedbackMatch = buildDateRangeMatch(from, to, 'createdAt');
    const issueMatch = buildDateRangeMatch(from, to, 'createdAt');

    const [
      bookingSummaryAgg,
      passengerGrowth,
      routePopularity,
      trainUsage,
      cancellationTrends,
      feedbackSummaryAgg,
      issueSummary,
    ] = await Promise.all([
      Booking.aggregate([
        { $match: bookingMatch },
        {
          $group: {
            _id: null,
            totalBookings: { $sum: 1 },
            confirmedBookings: {
              $sum: { $cond: [{ $eq: ['$bookingStatus', BOOKING_STATUS.CONFIRMED] }, 1, 0] },
            },
            cancelledBookings: {
              $sum: { $cond: [{ $eq: ['$bookingStatus', BOOKING_STATUS.CANCELLED] }, 1, 0] },
            },
            pendingBookings: {
              $sum: { $cond: [{ $eq: ['$bookingStatus', BOOKING_STATUS.PENDING_PAYMENT] }, 1, 0] },
            },
            totalPassengersBooked: { $sum: '$passengers' },
            totalPaidRevenue: {
              $sum: { $cond: [{ $eq: ['$paymentStatus', PAYMENT_STATUS.PAID] }, '$totalAmount', 0] },
            },
          },
        },
      ]),

      User.aggregate([
        { $match: userMatch },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
            registrations: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
        { $project: { _id: 0, date: '$_id', registrations: 1 } },
      ]),

      Booking.aggregate([
        { $match: bookingMatch },
        {
          $group: {
            _id: { origin: '$originStation', destination: '$destinationStation' },
            bookings: { $sum: 1 },
            passengers: { $sum: '$passengers' },
            revenue: {
              $sum: { $cond: [{ $eq: ['$paymentStatus', PAYMENT_STATUS.PAID] }, '$totalAmount', 0] },
            },
          },
        },
        { $sort: { bookings: -1 } },
        { $limit: 10 },
        {
          $lookup: { from: 'stations', localField: '_id.origin', foreignField: '_id', as: 'originDoc' },
        },
        {
          $lookup: { from: 'stations', localField: '_id.destination', foreignField: '_id', as: 'destDoc' },
        },
        {
          $project: {
            _id: 0,
            route: {
              $concat: [
                { $ifNull: [{ $arrayElemAt: ['$originDoc.name', 0] }, 'Origin'] },
                ' → ',
                { $ifNull: [{ $arrayElemAt: ['$destDoc.name', 0] }, 'Destination'] },
              ],
            },
            bookings: 1,
            passengers: 1,
            revenue: 1,
          },
        },
      ]),

      Booking.aggregate([
        { $match: bookingMatch },
        {
          $group: {
            _id: '$train',
            bookings: { $sum: 1 },
            passengers: { $sum: '$passengers' },
            revenue: {
              $sum: { $cond: [{ $eq: ['$paymentStatus', PAYMENT_STATUS.PAID] }, '$totalAmount', 0] },
            },
          },
        },
        { $sort: { bookings: -1 } },
        { $limit: 10 },
        { $lookup: { from: 'trains', localField: '_id', foreignField: '_id', as: 'trainDoc' } },
        {
          $project: {
            _id: 0,
            trainNumber: { $ifNull: [{ $arrayElemAt: ['$trainDoc.trainNumber', 0] }, '—'] },
            trainName: { $ifNull: [{ $arrayElemAt: ['$trainDoc.trainName', 0] }, 'Unknown Train'] },
            bookings: 1,
            passengers: 1,
            revenue: 1,
          },
        },
      ]),

      Booking.aggregate([
        { $match: { ...bookingMatch, bookingStatus: BOOKING_STATUS.CANCELLED } },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
            cancellations: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
        { $project: { _id: 0, date: '$_id', cancellations: 1 } },
      ]),

      Feedback.aggregate([
        { $match: feedbackMatch },
        {
          $group: {
            _id: null,
            totalReviews: { $sum: 1 },
            avgRating: { $avg: '$rating' },
            avgPunctuality: { $avg: '$punctualityRating' },
            avgCleanliness: { $avg: '$cleanlinessRating' },
            avgComfort: { $avg: '$comfortRating' },
            avgStaffService: { $avg: '$staffServiceRating' },
          },
        },
      ]),

      TransportIssue.aggregate([
        { $match: issueMatch },
        {
          $group: {
            _id: { category: '$issueType', status: '$status' },
            count: { $sum: 1 },
          },
        },
        {
          $project: {
            _id: 0,
            category: '$_id.category',
            status: '$_id.status',
            count: 1,
          },
        },
      ]),
    ]);

    const bookingSummary = bookingSummaryAgg[0] || {
      totalBookings: 0,
      confirmedBookings: 0,
      cancelledBookings: 0,
      pendingBookings: 0,
      totalPassengersBooked: 0,
      totalPaidRevenue: 0,
    };

    const fb = feedbackSummaryAgg[0] || {
      totalReviews: 0,
      avgRating: 0,
      avgPunctuality: 0,
      avgCleanliness: 0,
      avgComfort: 0,
      avgStaffService: 0,
    };

    return {
      range: { from: from || null, to: to || null },
      bookingSummary,
      passengerGrowth,
      routePopularity,
      trainUsage,
      cancellationTrends,
      feedbackSummary: {
        totalReviews: fb.totalReviews || 0,
        avgRating: Number((fb.avgRating || 0).toFixed(2)),
        avgPunctuality: Number((fb.avgPunctuality || 0).toFixed(2)),
        avgCleanliness: Number((fb.avgCleanliness || 0).toFixed(2)),
        avgComfort: Number((fb.avgComfort || 0).toFixed(2)),
        avgStaffService: Number((fb.avgStaffService || 0).toFixed(2)),
      },
      issueSummary,
    };
  },

  async listTrains(query = {}) {
    const { page, limit, skip } = parsePagination(query);
    const filter = {};
    const regex = buildSafeRegex(query.search);
    if (regex) {
      filter.$or = [{ trainNumber: regex }, { trainName: regex }, { operator: regex }];
    }
    if (query.trainType) filter.trainType = query.trainType;
    if (query.status) filter.status = query.status;
    if (query.active === 'true') filter.active = true;
    if (query.active === 'false') filter.active = false;

    const [items, total] = await Promise.all([
      Train.find(filter).sort({ trainNumber: 1 }).skip(skip).limit(limit),
      Train.countDocuments(filter),
    ]);
    return { items, meta: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 } };
  },

  async listStations(query = {}) {
    const { page, limit, skip } = parsePagination(query);
    const filter = {};
    const regex = buildSafeRegex(query.search);
    if (regex) {
      filter.$or = [{ name: regex }, { code: regex }, { city: regex }, { province: regex }, { lineName: regex }];
    }
    if (query.active === 'true') filter.active = true;
    if (query.active === 'false') filter.active = false;

    const [items, total] = await Promise.all([
      Station.find(filter).sort({ name: 1 }).skip(skip).limit(limit),
      Station.countDocuments(filter),
    ]);
    return { items, meta: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 } };
  },

  async checkStationReferences(stationId) {
    const [routeRefs, scheduleRefs, bookingRefs] = await Promise.all([
      Route.countDocuments({
        $or: [
          { originStation: stationId },
          { destinationStation: stationId },
          { 'stops.station': stationId },
        ],
      }),
      Schedule.countDocuments({ 'stopTimings.station': stationId }),
      Booking.countDocuments({
        $or: [{ originStation: stationId }, { destinationStation: stationId }],
      }),
    ]);
    return {
      routeRefs,
      scheduleRefs,
      bookingRefs,
      totalRefs: routeRefs + scheduleRefs + bookingRefs,
    };
  },

  async listRoutes(query = {}) {
    const { page, limit, skip } = parsePagination(query);
    const filter = {};
    if (query.active === 'true') filter.active = true;
    if (query.active === 'false') filter.active = false;
    const regex = buildSafeRegex(query.search);
    if (regex) {
      filter.$or = [{ routeName: regex }, { routeCode: regex }];
    }

    const [items, total] = await Promise.all([
      Route.find(filter)
        .populate('trainId', 'trainNumber trainName trainType')
        .populate('originStation', 'name code')
        .populate('destinationStation', 'name code')
        .populate('stops.station', 'name code')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Route.countDocuments(filter),
    ]);
    return { items, meta: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 } };
  },

  async listSchedules(query = {}) {
    const { page, limit, skip } = parsePagination(query);
    const filter = {};
    if (query.trainId && mongoose.isValidObjectId(query.trainId)) filter.trainId = query.trainId;
    if (query.routeId && mongoose.isValidObjectId(query.routeId)) filter.routeId = query.routeId;
    if (query.status) filter.status = query.status;
    if (query.suspended === 'true') filter.suspended = true;
    if (query.suspended === 'false') filter.suspended = false;

    const regex = buildSafeRegex(query.search);
    if (regex) {
      const matchingTrains = await Train.find({
        $or: [{ trainNumber: regex }, { trainName: regex }],
      }).select('_id');
      const trainIds = matchingTrains.map((t) => t._id);
      filter.$or = [{ scheduleCode: regex }, { trainId: { $in: trainIds } }];
    }

    const [items, total] = await Promise.all([
      Schedule.find(filter)
        .populate('trainId', 'trainNumber trainName trainType status')
        .populate({
          path: 'routeId',
          populate: [
            { path: 'originStation', select: 'name code' },
            { path: 'destinationStation', select: 'name code' },
          ],
        })
        .sort({ departureTime: 1 })
        .skip(skip)
        .limit(limit),
      Schedule.countDocuments(filter),
    ]);
    return { items, meta: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 } };
  },

  async listBookings(query = {}) {
    const { page, limit, skip } = parsePagination(query);
    const filter = {};
    if (query.bookingStatus) filter.bookingStatus = query.bookingStatus;
    if (query.paymentStatus) filter.paymentStatus = query.paymentStatus;
    if (query.travelDate) filter.travelDate = query.travelDate;
    const regex = buildSafeRegex(query.search);
    if (regex) {
      filter.$or = [
        { bookingReference: regex },
        { 'passengerDetails.name': regex },
        { 'passengerDetails.email': regex },
      ];
    }

    const [items, total] = await Promise.all([
      Booking.find(filter)
        .populate('train', 'trainNumber trainName trainType')
        .populate('originStation', 'name code')
        .populate('destinationStation', 'name code')
        .populate('seatIds', 'seatNumber coachCode trainClass')
        .populate('paymentId', '-cardholderName')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Booking.countDocuments(filter),
    ]);
    return { items, meta: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 } };
  },

  async getBookingDetails(id) {
    const booking = await bookingService.getBookingById(id);
    if (!booking) return null;
    const tickets = await Ticket.find({ bookingId: booking._id })
      .populate('originStation', 'name code')
      .populate('destinationStation', 'name code');
    return { booking, tickets };
  },

  async listFares(query = {}) {
    const { page, limit, skip } = parsePagination(query);
    const filter = {};
    if (query.trainClass && Object.values(TRAIN_CLASSES).includes(query.trainClass.toUpperCase())) {
      filter.trainClass = query.trainClass.toUpperCase();
    }
    if (query.passengerType && Object.values(PASSENGER_TYPES).includes(query.passengerType.toUpperCase())) {
      filter.passengerType = query.passengerType.toUpperCase();
    }
    const regex = buildSafeRegex(query.search);
    if (regex) {
      const stations = await Station.find({ $or: [{ name: regex }, { code: regex }] }).select('_id');
      const ids = stations.map((s) => s._id);
      filter.$or = [{ originStation: { $in: ids } }, { destinationStation: { $in: ids } }];
    }

    const [items, total] = await Promise.all([
      Fare.find(filter)
        .populate('originStation', 'name code')
        .populate('destinationStation', 'name code')
        .sort({ updatedAt: -1 })
        .skip(skip)
        .limit(limit),
      Fare.countDocuments(filter),
    ]);
    return { items, meta: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 } };
  },

  async createFare({ originStation, destinationStation, trainClass, passengerType, amount }) {
    if (!mongoose.isValidObjectId(originStation) || !mongoose.isValidObjectId(destinationStation)) {
      const err = new Error('Valid origin and destination station IDs are required.');
      err.statusCode = 400;
      throw err;
    }
    if (String(originStation) === String(destinationStation)) {
      const err = new Error('Origin and destination stations must be different.');
      err.statusCode = 400;
      throw err;
    }
    const numAmount = Number(amount);
    if (!Number.isFinite(numAmount) || numAmount < 0) {
      const err = new Error('Fare amount must be a valid non-negative LKR number.');
      err.statusCode = 400;
      throw err;
    }

    const created = await Fare.create({
      originStation,
      destinationStation,
      trainClass: String(trainClass || '').toUpperCase(),
      passengerType: String(passengerType || PASSENGER_TYPES.ADULT).toUpperCase(),
      amount: numAmount,
    });
    return await Fare.findById(created._id)
      .populate('originStation', 'name code')
      .populate('destinationStation', 'name code');
  },

  async updateFare(id, payload) {
    const fare = await Fare.findById(id);
    if (!fare) {
      const err = new Error('Fare record not found.');
      err.statusCode = 404;
      throw err;
    }
    if (payload.amount !== undefined) {
      const numAmount = Number(payload.amount);
      if (!Number.isFinite(numAmount) || numAmount < 0) {
        const err = new Error('Fare amount must be a valid non-negative LKR number.');
        err.statusCode = 400;
        throw err;
      }
      fare.amount = numAmount;
    }
    if (payload.trainClass) fare.trainClass = String(payload.trainClass).toUpperCase();
    if (payload.passengerType) fare.passengerType = String(payload.passengerType).toUpperCase();
    await fare.save();
    return await Fare.findById(fare._id)
      .populate('originStation', 'name code')
      .populate('destinationStation', 'name code');
  },

  async deleteFare(id) {
    const deleted = await Fare.findByIdAndDelete(id);
    if (!deleted) {
      const err = new Error('Fare record not found.');
      err.statusCode = 404;
      throw err;
    }
    return deleted;
  },

  async listPassengers(query = {}) {
    const { page, limit, skip } = parsePagination(query);
    const filter = { role: ROLES.PASSENGER };
    if (query.status && ['ACTIVE', 'SUSPENDED'].includes(query.status.toUpperCase())) {
      filter.status = query.status.toUpperCase();
    }
    const regex = buildSafeRegex(query.search);
    if (regex) {
      filter.$or = [{ fullName: regex }, { email: regex }, { phone: regex }];
    }

    const [users, total] = await Promise.all([
      User.find(filter)
        .select('fullName email phone status lastLoginAt createdAt')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      User.countDocuments(filter),
    ]);

    const userIds = users.map((u) => u._id);
    const emails = users.map((u) => String(u.email || '').toLowerCase()).filter(Boolean);

    const byUserMap = new Map();
    const byLegacyEmailMap = new Map();

    if (users.length > 0) {
      const [agg] = await Booking.aggregate([
        {
          $match: {
            $or: [{ user: { $in: userIds } }, { 'passengerDetails.email': { $in: emails } }],
          },
        },
        {
          $facet: {
            byUser: [
              { $match: { user: { $ne: null } } },
              { $group: { _id: '$user', count: { $sum: 1 } } },
            ],
            byLegacyEmail: [
              { $match: { user: null } },
              {
                $project: {
                  primaryEmail: { $toLower: { $ifNull: [{ $arrayElemAt: ['$passengerDetails.email', 0] }, ''] } },
                },
              },
              { $match: { primaryEmail: { $in: emails } } },
              { $group: { _id: '$primaryEmail', count: { $sum: 1 } } },
            ],
          },
        },
      ]);

      for (const row of agg?.byUser || []) {
        byUserMap.set(String(row._id), row.count);
      }
      for (const row of agg?.byLegacyEmail || []) {
        byLegacyEmailMap.set(String(row._id), row.count);
      }
    }

    const items = users.map((u) => {
      const emailKey = String(u.email || '').toLowerCase();
      const count = (byUserMap.get(String(u._id)) || 0) + (byLegacyEmailMap.get(emailKey) || 0);
      return {
        id: u._id.toString(),
        fullName: u.fullName,
        email: u.email,
        phone: u.phone || '',
        status: u.status || 'ACTIVE',
        lastLoginAt: u.lastLoginAt || null,
        createdAt: u.createdAt,
        bookingCount: count,
      };
    });

    return { items, meta: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 } };
  },

  async getPassengerDetails(id) {
    const user = await User.findOne({ _id: id, role: ROLES.PASSENGER }).select(
      'fullName email phone status lastLoginAt createdAt'
    );
    if (!user) return null;

    const bookings = await Booking.find({
      $or: [{ user: user._id }, { 'passengerDetails.email': user.email }],
    })
      .populate('train', 'trainNumber trainName')
      .populate('originStation', 'name code')
      .populate('destinationStation', 'name code')
      .sort({ createdAt: -1 })
      .limit(50);

    return {
      passenger: user.toSafeJSON(),
      bookings,
    };
  },

  async updatePassengerStatus(id, status) {
    const upper = String(status || '').toUpperCase();
    if (!['ACTIVE', 'SUSPENDED'].includes(upper)) {
      const err = new Error('Status must be ACTIVE or SUSPENDED.');
      err.statusCode = 400;
      throw err;
    }
    const user = await User.findOne({ _id: id, role: ROLES.PASSENGER });
    if (!user) {
      const err = new Error('Passenger account not found.');
      err.statusCode = 404;
      throw err;
    }
    user.status = upper;
    await user.save();
    return user.toSafeJSON();
  },

  async listFeedback(query = {}) {
    const { page, limit, skip } = parsePagination(query);
    const filter = {};
    if (query.rating) {
      const r = Number(query.rating);
      if (r >= 1 && r <= 5) filter.rating = r;
    }
    if (query.trainId && mongoose.isValidObjectId(query.trainId)) {
      filter.trainId = query.trainId;
    }
    const regex = buildSafeRegex(query.search);
    if (regex) {
      filter.comment = regex;
    }

    const [items, total, summaryAgg] = await Promise.all([
      Feedback.find(filter)
        .populate('trainId', 'trainNumber trainName trainType')
        .populate('routeId', 'routeName routeCode')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Feedback.countDocuments(filter),
      Feedback.aggregate([
        { $match: filter },
        {
          $group: {
            _id: null,
            avgRating: { $avg: '$rating' },
            avgPunctuality: { $avg: '$punctualityRating' },
            avgCleanliness: { $avg: '$cleanlinessRating' },
            avgComfort: { $avg: '$comfortRating' },
            avgStaffService: { $avg: '$staffServiceRating' },
          },
        },
      ]),
    ]);

    const s = summaryAgg[0] || {};
    return {
      items,
      summary: {
        avgRating: Number((s.avgRating || 0).toFixed(2)),
        avgPunctuality: Number((s.avgPunctuality || 0).toFixed(2)),
        avgCleanliness: Number((s.avgCleanliness || 0).toFixed(2)),
        avgComfort: Number((s.avgComfort || 0).toFixed(2)),
        avgStaffService: Number((s.avgStaffService || 0).toFixed(2)),
      },
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 },
    };
  },

  async listIssues(query = {}) {
    const { page, limit, skip } = parsePagination(query);
    const filter = {};
    if (query.status && Object.values(ISSUE_STATUS).includes(query.status)) {
      filter.status = query.status;
    }
    if (query.severity) filter.severity = query.severity;
    if (query.issueType) filter.issueType = query.issueType;
    const regex = buildSafeRegex(query.search);
    if (regex) {
      filter.$or = [
        { reportId: regex },
        { description: regex },
        { journeyRoute: regex },
        { stationLocation: regex },
      ];
    }

    const [items, total] = await Promise.all([
      TransportIssue.find(filter)
        .populate('trainId', 'trainNumber trainName')
        .populate('routeId', 'routeName routeCode')
        .populate('stationId', 'name code')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      TransportIssue.countDocuments(filter),
    ]);
    return { items, meta: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 } };
  },

  async updateIssueStatusAsAdmin(id, { status, adminNote = '', adminUsername = 'Admin' }) {
    if (!Object.values(ISSUE_STATUS).includes(status)) {
      const err = new Error(`Invalid status. Must be one of: ${Object.values(ISSUE_STATUS).join(', ')}`);
      err.statusCode = 400;
      throw err;
    }

    const issue = await TransportIssue.findById(id);
    if (!issue) {
      const err = new Error('Issue report not found.');
      err.statusCode = 404;
      throw err;
    }

    issue.status = status;
    const trimmedNote = String(adminNote || '').trim();
    if (trimmedNote) {
      issue.adminNotes.push({
        note: trimmedNote,
        author: adminUsername,
        createdAt: new Date(),
      });
    }
    await issue.save();

    return await TransportIssue.findById(issue._id)
      .populate('trainId', 'trainNumber trainName')
      .populate('routeId', 'routeName routeCode')
      .populate('stationId', 'name code');
  },

  async listAuditLogs(query = {}) {
    const { page, limit, skip } = parsePagination(query);
    const [items, total] = await Promise.all([
      AdminAuditLog.find({}).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
      AdminAuditLog.countDocuments({}),
    ]);
    return { items, meta: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 } };
  },
};
