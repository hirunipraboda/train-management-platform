import mongoose from 'mongoose';

const OPERATIONAL_STATES = ['RUNNING', 'DELAYED', 'CANCELLED', 'SCHEDULED', 'UNKNOWN'];

const trainOperationalUpdateSchema = new mongoose.Schema(
  {
    trainId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Train',
      default: null,
    },
    trainNumber: {
      type: String,
      required: [true, 'Train number is required'],
      trim: true,
    },
    trainName: {
      type: String,
      trim: true,
      default: '',
    },
    routeId: {
      type: String,
      trim: true,
      default: null,
    },
    operationalStatus: {
      type: String,
      enum: OPERATIONAL_STATES,
      required: true,
      default: 'UNKNOWN',
    },
    delayMinutes: {
      type: Number,
      min: 0,
      default: null,
    },
    currentStation: {
      type: String,
      trim: true,
      default: null,
    },
    nextStation: {
      type: String,
      trim: true,
      default: null,
    },
    source: {
      type: String,
      required: [true, 'Data source is required'],
      trim: true,
    },
    sourceTimestamp: {
      type: Date,
      required: [true, 'Source timestamp is required'],
    },
    receivedAt: {
      type: Date,
      default: Date.now,
    },
    isLatest: {
      type: Boolean,
      default: true,
    },
    isSimulated: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

trainOperationalUpdateSchema.index({ trainNumber: 1, isLatest: 1 });
trainOperationalUpdateSchema.index({ trainNumber: 1, sourceTimestamp: -1 });
trainOperationalUpdateSchema.index({ operationalStatus: 1, sourceTimestamp: -1 });

export const TrainOperationalUpdate = mongoose.model(
  'TrainOperationalUpdate',
  trainOperationalUpdateSchema
);
