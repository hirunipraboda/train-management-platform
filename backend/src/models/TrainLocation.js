import mongoose from 'mongoose';

const LOCATION_TYPES = ['GPS', 'STATION_REPORTED', 'SCHEDULED_ESTIMATE', 'UNKNOWN'];

const trainLocationSchema = new mongoose.Schema(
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
    latitude: {
      type: Number,
      required: [true, 'Latitude is required'],
      min: [-90, 'Latitude must be >= -90'],
      max: [90, 'Latitude must be <= 90'],
    },
    longitude: {
      type: Number,
      required: [true, 'Longitude is required'],
      min: [-180, 'Longitude must be >= -180'],
      max: [180, 'Longitude must be <= 180'],
    },
    speed: {
      type: Number,
      min: 0,
      default: null,
    },
    direction: {
      type: Number,
      min: 0,
      max: 360,
      default: null,
    },
    locationType: {
      type: String,
      enum: LOCATION_TYPES,
      required: true,
      default: 'GPS',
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
    accuracy: {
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

trainLocationSchema.index({ trainNumber: 1, isLatest: 1 });
trainLocationSchema.index({ trainNumber: 1, sourceTimestamp: -1 });
trainLocationSchema.index({ locationType: 1, sourceTimestamp: -1 });
trainLocationSchema.index({ sourceTimestamp: -1 });

export const TrainLocation = mongoose.model('TrainLocation', trainLocationSchema);
