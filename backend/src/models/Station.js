import mongoose from 'mongoose';

const stationSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Station name is required'],
      unique: true,
      trim: true,
    },
    city: {
      type: String,
      required: [true, 'City is required'],
      trim: true,
    },
    district: {
      type: String,
      trim: true,
      default: '',
    },
    province: {
      type: String,
      required: [true, 'Province is required'],
      trim: true,
    },
    code: {
      type: String,
      required: [true, 'Station code is required'],
      unique: true,
      uppercase: true,
      trim: true,
    },
    lineName: {
      type: String,
      trim: true,
      default: '',
    },
    latitude: {
      type: Number,
      required: [true, 'Latitude is required'],
    },
    longitude: {
      type: Number,
      required: [true, 'Longitude is required'],
    },
    platformCount: {
      type: Number,
      min: 1,
      default: 2,
    },
    facilities: {
      type: [String],
      default: [],
    },
    isMajorHub: {
      type: Boolean,
      default: false,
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

stationSchema.index({ active: 1, name: 1 });
stationSchema.index({ name: 'text', code: 'text', city: 'text' });

export const Station = mongoose.model('Station', stationSchema);
