import { Station } from '../models/Station.js';
import { sampleStations } from '../seed/seedData.js';
import mongoose from 'mongoose';

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const stationService = {
  async getAllStations({ search, active, province } = {}) {
    if (mongoose.connection.readyState === 1) {
      const query = {};
      if (active === 'false' || active === false) {
        query.active = false;
      } else if (active !== 'all') {
        query.active = true;
      }

      if (province) {
        query.province = new RegExp(`^${escapeRegex(province.trim())}$`, 'i');
      }

      if (search && search.trim()) {
        const rx = new RegExp(escapeRegex(search.trim()), 'i');
        query.$or = [{ name: rx }, { code: rx }, { city: rx }];
      }

      const stations = await Station.find(query).sort({ name: 1 });
      if (stations.length > 0 || search || province || active === 'false' || active === 'all') {
        return stations;
      }
    }

    // Fallback if DB is not populated yet
    let list = sampleStations.map((s, idx) => ({ ...s, _id: `mock-station-${idx + 1}` }));
    if (search && search.trim()) {
      const term = search.trim().toLowerCase();
      list = list.filter(
        (s) =>
          s.name.toLowerCase().includes(term) ||
          s.code.toLowerCase().includes(term) ||
          s.city.toLowerCase().includes(term)
      );
    }
    return list;
  },

  async getStationById(id) {
    if (mongoose.connection.readyState === 1) {
      if (mongoose.isValidObjectId(id)) {
        return await Station.findById(id);
      }
      const rx = new RegExp(`^${escapeRegex(String(id).trim())}$`, 'i');
      return await Station.findOne({ $or: [{ code: rx }, { name: rx }] });
    }
    const all = await this.getAllStations();
    return all.find(
      (s) =>
        s._id?.toString() === id ||
        s.name.toLowerCase() === id.toLowerCase() ||
        s.code.toLowerCase() === id.toLowerCase()
    );
  },

  async createStation(data) {
    const code = data.code ? String(data.code).trim().toUpperCase() : '';
    const name = data.name ? String(data.name).trim() : '';

    const existing = await Station.findOne({
      $or: [{ code }, { name: new RegExp(`^${escapeRegex(name)}$`, 'i') }],
    });
    if (existing) {
      const err = new Error(`Station with name '${name}' or code '${code}' already exists.`);
      err.statusCode = 409;
      throw err;
    }

    const station = new Station({
      ...data,
      name,
      code,
    });
    return await station.save();
  },

  async updateStation(id, updates) {
    if (!mongoose.isValidObjectId(id)) {
      const err = new Error(`Invalid station ID '${id}'.`);
      err.statusCode = 400;
      throw err;
    }

    const payload = { ...updates };
    if (payload.code) payload.code = String(payload.code).trim().toUpperCase();
    if (payload.name) payload.name = String(payload.name).trim();

    if (payload.code || payload.name) {
      const orConds = [];
      if (payload.code) orConds.push({ code: payload.code });
      if (payload.name) orConds.push({ name: new RegExp(`^${escapeRegex(payload.name)}$`, 'i') });
      const conflict = await Station.findOne({ _id: { $ne: id }, $or: orConds });
      if (conflict) {
        const err = new Error('Another station already uses this name or station code.');
        err.statusCode = 409;
        throw err;
      }
    }

    const updated = await Station.findByIdAndUpdate(id, payload, {
      new: true,
      runValidators: true,
    });
    if (!updated) {
      const err = new Error(`Station not found with ID '${id}'.`);
      err.statusCode = 404;
      throw err;
    }
    return updated;
  },

  async deactivateStation(id) {
    if (!mongoose.isValidObjectId(id)) {
      const err = new Error(`Invalid station ID '${id}'.`);
      err.statusCode = 400;
      throw err;
    }
    const station = await Station.findByIdAndUpdate(id, { active: false }, { new: true });
    if (!station) {
      const err = new Error(`Station not found with ID '${id}'.`);
      err.statusCode = 404;
      throw err;
    }
    return station;
  },
};
