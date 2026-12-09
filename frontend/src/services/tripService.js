import api from './api';

export const tripService = {
  async searchTrips({ from, to, date, type }) {
    const params = { from, to };
    if (date) params.date = date;
    if (type) params.type = type;

    const res = await api.get('/trips/search', { params });
    return {
      journeys: res.data?.data || [],
      meta: res.data?.meta || {},
    };
  },
};
