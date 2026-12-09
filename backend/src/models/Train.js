import mongoose from 'mongoose';
import { TRAIN_TYPES, TRAIN_STATUS, TRAIN_CLASSES } from '../utils/constants.js';

const coachConfigSchema = new mongoose.Schema(
  {
    coachCode: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
    },
    trainClass: {
      type: String,
      enum: Object.values(TRAIN_CLASSES),
      required: true,
    },
    seatCount: {
      type: Number,
      required: true,
      min: 1,
    },
    seatsPerRow: {
      type: Number,
      default: 4,
      min: 1,
    },
  },
  { _id: false }
);

const trainSchema = new mongoose.Schema(
  {
    trainNumber: {
      type: String,
      required: [true, 'Train number is required'],
      unique: true,
      trim: true,
    },
    trainName: {
      type: String,
      required: [true, 'Train name is required'],
      trim: true,
    },
    trainType: {
      type: String,
      required: [true, 'Train type is required'],
      enum: {
        values: TRAIN_TYPES,
        message: '{VALUE} is not a valid train type',
      },
    },
    operator: {
      type: String,
      trim: true,
      default: 'Sri Lanka Railways',
    },
    coachConfigurations: {
      type: [coachConfigSchema],
      default: () => [
        { coachCode: 'FC-1', trainClass: TRAIN_CLASSES.FIRST, seatCount: 32, seatsPerRow: 4 },
        { coachCode: 'SC-1', trainClass: TRAIN_CLASSES.SECOND, seatCount: 56, seatsPerRow: 4 },
        { coachCode: 'TC-1', trainClass: TRAIN_CLASSES.THIRD, seatCount: 80, seatsPerRow: 5 },
      ],
    },
    status: {
      type: String,
      enum: {
        values: Object.values(TRAIN_STATUS),
        message: '{VALUE} is not a valid train status',
      },
      default: TRAIN_STATUS.ON_TIME,
    },
    active: {
      type: Boolean,
      default: true,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

trainSchema.index({ trainType: 1, active: 1 });

export const Train = mongoose.model('Train', trainSchema);
