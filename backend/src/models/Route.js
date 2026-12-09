import mongoose from 'mongoose';

const stopSchema = new mongoose.Schema(
  {
    station: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Station',
      required: true,
    },
    stopOrder: {
      type: Number,
      required: true,
      min: 1,
    },
    arrivalTime: {
      type: String, // format "HH:mm"
      default: '',
    },
    departureTime: {
      type: String, // format "HH:mm"
      default: '',
    },
    dayOffset: {
      type: Number,
      default: 0,
      min: 0,
    },
    distanceFromOrigin: {
      type: Number, // in kilometers
      default: 0,
      min: 0,
    },
  },
  { _id: false }
);

const routeSchema = new mongoose.Schema(
  {
    routeCode: {
      type: String,
      trim: true,
      uppercase: true,
      unique: true,
      sparse: true,
    },
    routeName: {
      type: String,
      trim: true,
      default: '',
    },
    trainId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Train',
      required: [true, 'Train reference is required'],
    },
    originStation: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Station',
      required: [true, 'Origin station is required'],
    },
    destinationStation: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Station',
      required: [true, 'Destination station is required'],
    },
    stops: [stopSchema],
    duration: {
      type: String, // e.g. "3h 15m"
      required: [true, 'Duration is required'],
    },
    durationMinutes: {
      type: Number,
      min: 0,
      default: null,
    },
    distance: {
      type: Number, // in kilometers
      required: [true, 'Distance is required'],
      min: 0,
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

routeSchema.index({ originStation: 1, destinationStation: 1, active: 1 });
routeSchema.index({ 'stops.station': 1, active: 1 });
routeSchema.index({ trainId: 1, active: 1 });

export const Route = mongoose.model('Route', routeSchema);
