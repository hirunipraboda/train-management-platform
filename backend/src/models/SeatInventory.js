import mongoose from 'mongoose';
import { TRAIN_CLASSES, SEAT_LOCK_STATUS } from '../utils/constants.js';

const seatInventorySchema = new mongoose.Schema(
  {
    tripId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'TrainTrip',
      required: [true, 'TrainTrip reference is required'],
    },
    seatId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Seat',
      required: [true, 'Seat reference is required'],
    },
    coachId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Coach',
      required: [true, 'Coach reference is required'],
    },
    trainClass: {
      type: String,
      enum: Object.values(TRAIN_CLASSES),
      required: true,
    },
    fromStopOrder: {
      type: Number,
      required: true,
      min: 1,
    },
    toStopOrder: {
      type: Number,
      required: true,
      min: 2,
    },
    status: {
      type: String,
      enum: [SEAT_LOCK_STATUS.LOCKED, SEAT_LOCK_STATUS.BOOKED],
      required: true,
    },
    bookingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Booking',
      default: null,
    },
    lockToken: {
      type: String,
      default: '',
    },
    lockedUntil: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

seatInventorySchema.index({ tripId: 1, seatId: 1, status: 1 });
seatInventorySchema.index({ tripId: 1, trainClass: 1, status: 1, fromStopOrder: 1, toStopOrder: 1 });
seatInventorySchema.index({ bookingId: 1 });
seatInventorySchema.index({ lockedUntil: 1 });

export const SeatInventory = mongoose.model('SeatInventory', seatInventorySchema);
