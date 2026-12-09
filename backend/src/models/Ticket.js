import mongoose from 'mongoose';
import { TRAIN_CLASSES } from '../utils/constants.js';

const ticketSchema = new mongoose.Schema(
  {
    ticketNumber: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    bookingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Booking',
      required: true,
      index: true,
    },
    tripId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'TrainTrip',
      required: true,
    },
    passengerName: {
      type: String,
      required: true,
      trim: true,
    },
    coachCode: {
      type: String,
      required: true,
    },
    seatNumber: {
      type: String,
      required: true,
    },
    trainClass: {
      type: String,
      enum: Object.values(TRAIN_CLASSES),
      required: true,
    },
    originStation: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Station',
      required: true,
    },
    destinationStation: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Station',
      required: true,
    },
    journeyDate: {
      type: String,
      required: true,
    },
    departureTime: {
      type: String,
      default: '',
    },
    arrivalTime: {
      type: String,
      default: '',
    },
    qrPayload: {
      type: String,
      required: true,
    },
    isDemo: {
      type: Boolean,
      default: false,
    },
    status: {
      type: String,
      enum: ['ACTIVE', 'CANCELLED', 'USED'],
      default: 'ACTIVE',
    },
  },
  {
    timestamps: true,
  }
);

export const Ticket = mongoose.model('Ticket', ticketSchema);
