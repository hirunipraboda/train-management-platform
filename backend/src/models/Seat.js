import mongoose from 'mongoose';
import { TRAIN_CLASSES } from '../utils/constants.js';

const seatSchema = new mongoose.Schema(
  {
    coachId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Coach',
      required: [true, 'Coach reference is required'],
    },
    trainId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Train',
      required: [true, 'Train reference is required'],
    },
    seatNumber: {
      type: String,
      required: [true, 'Seat number is required'],
      trim: true,
      uppercase: true,
    },
    trainClass: {
      type: String,
      enum: Object.values(TRAIN_CLASSES),
      required: true,
    },
    seatType: {
      type: String,
      enum: ['WINDOW', 'AISLE', 'MIDDLE'],
      default: 'WINDOW',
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

seatSchema.index({ coachId: 1, seatNumber: 1 }, { unique: true });
seatSchema.index({ trainId: 1, trainClass: 1, active: 1 });

export const Seat = mongoose.model('Seat', seatSchema);
