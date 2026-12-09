import { Train } from '../models/Train.js';
import { sampleTrains } from '../seed/seedData.js';
import { TRAIN_STATUS } from '../utils/constants.js';
import mongoose from 'mongoose';

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const trainService = {
  async getAllTrains({ trainType, status, active, search } = {}) {
    if (mongoose.connection.readyState === 1) {
      const query = {};
      if (active === 'false' || active === false) {
        query.active = false;
      } else if (active !== 'all') {
        query.active = true;
      }

      if (trainType) {
        query.trainType = new RegExp(`^${escapeRegex(trainType.trim())}$`, 'i');
      }
      if (status) {
        query.status = status.trim().toUpperCase();
      }
      if (search && search.trim()) {
        const rx = new RegExp(escapeRegex(search.trim()), 'i');
        query.$or = [{ trainNumber: rx }, { trainName: rx }];
      }

      const trains = await Train.find(query).sort({ trainNumber: 1 });
      if (trains.length > 0 || trainType || status || search || active === 'false' || active === 'all') {
        return trains;
      }
    }
    return sampleTrains.map((t, idx) => ({ ...t, _id: `mock-train-${idx + 1}` }));
  },

  async getTrainById(id) {
    if (mongoose.connection.readyState === 1) {
      if (mongoose.isValidObjectId(id)) {
        return await Train.findById(id);
      }
      return await Train.findOne({ trainNumber: String(id).trim() });
    }
    const all = await this.getAllTrains();
    return all.find(
      (t) =>
        t._id?.toString() === id ||
        t.trainNumber === id ||
        t.trainName.toLowerCase() === id.toLowerCase()
    );
  },

  async createTrain(data) {
    const trainNumber = data.trainNumber ? String(data.trainNumber).trim() : '';
    const existing = await Train.findOne({ trainNumber });
    if (existing) {
      const err = new Error(`Train with number '${trainNumber}' already exists.`);
      err.statusCode = 409;
      throw err;
    }
    const train = new Train({ ...data, trainNumber });
    return await train.save();
  },

  async updateTrain(id, updates) {
    if (!mongoose.isValidObjectId(id)) {
      const err = new Error(`Invalid train ID '${id}'.`);
      err.statusCode = 400;
      throw err;
    }

    if (updates.trainNumber) {
      const conflict = await Train.findOne({
        _id: { $ne: id },
        trainNumber: String(updates.trainNumber).trim(),
      });
      if (conflict) {
        const err = new Error(`Train number '${updates.trainNumber}' is already assigned.`);
        err.statusCode = 409;
        throw err;
      }
    }

    const updated = await Train.findByIdAndUpdate(id, updates, {
      new: true,
      runValidators: true,
    });
    if (!updated) {
      const err = new Error(`Train not found with ID '${id}'.`);
      err.statusCode = 404;
      throw err;
    }
    return updated;
  },

  async updateTrainStatus(id, status) {
    if (!Object.values(TRAIN_STATUS).includes(status)) {
      const err = new Error(`Invalid train status '${status}'.`);
      err.statusCode = 400;
      throw err;
    }
    return await this.updateTrain(id, { status });
  },

  async deactivateTrain(id) {
    return await this.updateTrain(id, { active: false });
  },
};
