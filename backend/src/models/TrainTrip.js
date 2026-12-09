import mongoose from 'mongoose';
import { TRIP_STATUS, TRIP_BOOKING_STATUS } from '../utils/constants.js';

const trainTripSchema = new mongoose.Schema(
  {
    journeyDate: {
      type: String, // YYYY-MM-DD in Asia/Colombo
      required: [true, 'Journey date is required'],
      match: [/^\d{4}-\d{2}-\d{2}$/, 'journeyDate must be in YYYY-MM-DD format'],
    },
    trainId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Train',
      required: [true, 'Train reference is required'],
    },
    routeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Route',
      required: [true, 'Route reference is required'],
    },
    scheduleId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Schedule',
      required: [true, 'Schedule reference is required'],
    },
    scheduledDeparture: {
      type: Date,
      required: [true, 'Scheduled departure timestamp is required'],
    },
    scheduledArrival: {
      type: Date,
      required: [true, 'Scheduled arrival timestamp is required'],
    },
    actualDeparture: {
      type: Date,
      default: null,
    },
    actualArrival: {
      type: Date,
      default: null,
    },
    tripStatus: {
      type: String,
      enum: Object.values(TRIP_STATUS),
      default: TRIP_STATUS.SCHEDULED,
      index: true,
    },
    bookingStatus: {
      type: String,
      enum: Object.values(TRIP_BOOKING_STATUS),
      default: TRIP_BOOKING_STATUS.OPEN,
      index: true,
    },
    delayMinutes: {
      type: Number,
      default: 0,
      min: 0,
    },
    cancellationReason: {
      type: String,
      trim: true,
      default: '',
    },
    remarks: {
      type: String,
      trim: true,
      default: '',
    },
    operationalStatus: {
      state: {
        type: String,
        enum: ['Scheduled', 'Running', 'Delayed', 'Cancelled', 'Unknown'],
        default: 'Scheduled',
      },
      verified: {
        type: Boolean,
        default: false,
      },
      source: {
        type: String,
        trim: true,
        default: 'Timetable Database',
      },
      lastUpdated: {
        type: Date,
        default: null,
      },
    },
    syncMetadata: {
      provider: {
        type: String,
        trim: true,
        default: 'local-mongodb',
      },
      externalTripId: {
        type: String,
        trim: true,
        default: '',
      },
      syncedAt: {
        type: Date,
        default: null,
      },
      cacheExpiresAt: {
        type: Date,
        default: null,
      },
    },
  },
  {
    timestamps: true,
  }
);

// Prevent duplicate trips for the same schedule and journey date
trainTripSchema.index({ scheduleId: 1, journeyDate: 1 }, { unique: true });
trainTripSchema.index({ journeyDate: 1, tripStatus: 1, bookingStatus: 1 });
trainTripSchema.index({ routeId: 1, journeyDate: 1 });
trainTripSchema.index({ trainId: 1, journeyDate: 1 });

export const TrainTrip = mongoose.model('TrainTrip', trainTripSchema);
