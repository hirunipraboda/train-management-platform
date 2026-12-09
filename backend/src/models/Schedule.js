import mongoose from 'mongoose';
import { TRAIN_STATUS, OPERATING_DAY_TOKENS } from '../utils/constants.js';

const stopTimingSchema = new mongoose.Schema(
  {
    station: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Station',
      required: true,
    },
    arrivalTime: {
      type: String,
      default: '',
    },
    departureTime: {
      type: String,
      default: '',
    },
    dayOffset: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  { _id: false }
);

const scheduleExceptionSchema = new mongoose.Schema(
  {
    date: {
      type: String, // YYYY-MM-DD in Asia/Colombo
      required: true,
    },
    status: {
      type: String,
      enum: Object.values(TRAIN_STATUS),
      default: TRAIN_STATUS.CANCELLED,
    },
    departureTime: {
      type: String,
      default: '',
    },
    arrivalTime: {
      type: String,
      default: '',
    },
    reason: {
      type: String,
      trim: true,
      default: '',
    },
  },
  { _id: false }
);

const scheduleSchema = new mongoose.Schema(
  {
    scheduleCode: {
      type: String,
      trim: true,
      uppercase: true,
      unique: true,
      sparse: true,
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
    departureTime: {
      type: String, // e.g. "05:55"
      required: [true, 'Departure time is required'],
    },
    arrivalTime: {
      type: String, // e.g. "09:10"
      required: [true, 'Arrival time is required'],
    },
    arrivalDayOffset: {
      type: Number,
      default: 0,
      min: 0,
    },
    operatingDays: {
      type: [String],
      default: ['DAILY'],
      validate: {
        validator: (arr) =>
          Array.isArray(arr) &&
          arr.length > 0 &&
          arr.every((d) => OPERATING_DAY_TOKENS.includes(String(d).toUpperCase())),
        message: 'operatingDays must contain valid day tokens (DAILY, WEEKDAYS, WEEKENDS, SUN..SAT)',
      },
    },
    effectiveFrom: {
      type: Date,
      default: null,
    },
    effectiveTo: {
      type: Date,
      default: null,
    },
    cancelledDates: {
      type: [String], // ["YYYY-MM-DD"]
      default: [],
    },
    exceptionDates: {
      type: [scheduleExceptionSchema],
      default: [],
    },
    stopTimings: {
      type: [stopTimingSchema],
      default: [],
    },
    suspended: {
      type: Boolean,
      default: false,
      index: true,
    },
    suspensionReason: {
      type: String,
      trim: true,
      default: '',
    },
    status: {
      type: String,
      enum: Object.values(TRAIN_STATUS),
      default: TRAIN_STATUS.ON_TIME,
    },
  },
  {
    timestamps: true,
  }
);

scheduleSchema.index({ routeId: 1, suspended: 1, status: 1 });
scheduleSchema.index({ trainId: 1, departureTime: 1 });
scheduleSchema.index({ effectiveFrom: 1, effectiveTo: 1 });

export const Schedule = mongoose.model('Schedule', scheduleSchema);
