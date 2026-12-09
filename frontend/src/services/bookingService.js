import api from './api';

export const bookingService = {
  async createBooking(bookingData) {
    const res = await api.post('/bookings', bookingData);
    return res.data?.data;
  },

  async getBookings(filter = {}) {
    const res = await api.get('/bookings', { params: filter });
    return res.data?.data || [];
  },

  async getBookingsPaginated(filter = {}) {
    const res = await api.get('/bookings', { params: filter });
    return {
      items: res.data?.data || [],
      pagination: res.data?.pagination || res.data?.meta || {
        page: 1,
        limit: 20,
        total: (res.data?.data || []).length,
        totalPages: 1,
      },
    };
  },

  async getBooking(id) {
    const res = await api.get(`/bookings/${id}`);
    return res.data?.data;
  },

  async getBookingTickets(id) {
    const res = await api.get(`/bookings/${id}/tickets`);
    return res.data?.data || [];
  },

  async cancelBooking(id) {
    const res = await api.put(`/bookings/${id}/cancel`);
    return res.data?.data;
  },
};
