import mongoose from 'mongoose';
import { TRAIN_CLASSES } from '../utils/constants.js';

const coachSchema = new mongoose.Schema(
  {
    trainId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Train',
      required: [true, 'Train reference is required'],
    },
    coachCode: {
      type: String,
      required: [true, 'Coach code is required'],
      trim: true,
      uppercase: true,
    },
    trainClass: {
      type: String,
      enum: Object.values(TRAIN_CLASSES),
      required: [true, 'Train class is required'],
    },
    seatCount: {
      type: Number,
      required: [true, 'Seat count is required'],
      min: 1,
    },
    seatsPerRow: {
      type: Number,
      default: 4,
      min: 1,
    },
    active: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

coachSchema.index({ trainId: 1, coachCode: 1 }, { unique: true });
coachSchema.index({ trainId: 1, trainClass: 1, active: 1 });

export const Coach = mongoose.model('Coach', coachSchema);
