import adminApi from './adminApi';

const cleanParams = (params = {}) => {
  const out = {};
  Object.entries(params).forEach(([key, val]) => {
    if (val !== undefined && val !== null && val !== '') {
      out[key] = val;
    }
  });
  return out;
};

export const adminService = {
  // Auth
  async login({ username, password }) {
    const res = await adminApi.post('/admin/auth/login', { username, password });
    return res.data?.data;
  },
  async getMe() {
    const res = await adminApi.get('/admin/auth/me');
    return res.data?.data?.admin || null;
  },
  async changePassword({ currentPassword, newPassword }) {
    const res = await adminApi.put('/admin/auth/change-password', {
      currentPassword,
      newPassword,
    });
    return res.data?.data;
  },
  async logout() {
    try {
      await adminApi.post('/admin/auth/logout');
    } catch {
      // Ignore network errors on logout
    }
  },

  // Dashboard, Analytics & Audit
  async getDashboard() {
    const res = await adminApi.get('/admin/dashboard');
    return res.data?.data;
  },
  async getAnalytics(params = {}) {
    const res = await adminApi.get('/admin/analytics', { params: cleanParams(params) });
    return res.data?.data;
  },
  async getAuditLogs(params = {}) {
    const res = await adminApi.get('/admin/audit-logs', { params: cleanParams(params) });
    return { items: res.data?.data || [], meta: res.data?.meta || {} };
  },

  // Trains
  async getTrains(params = {}) {
    const res = await adminApi.get('/admin/trains', { params: cleanParams(params) });
    return { items: res.data?.data || [], meta: res.data?.meta || {} };
  },
  async createTrain(payload) {
    const res = await adminApi.post('/admin/trains', payload);
    return res.data?.data;
  },
  async updateTrain(id, payload) {
    const res = await adminApi.put(`/admin/trains/${id}`, payload);
    return res.data?.data;
  },
  async updateTrainStatus(id, status) {
    const res = await adminApi.patch(`/admin/trains/${id}/status`, { status });
    return res.data?.data;
  },
  async toggleTrainActive(id, active) {
    const res = await adminApi.patch(`/admin/trains/${id}/active`, { active });
    return res.data?.data;
  },

  // Stations
  async getStations(params = {}) {
    const res = await adminApi.get('/admin/stations', { params: cleanParams(params) });
    return { items: res.data?.data || [], meta: res.data?.meta || {} };
  },
  async createStation(payload) {
    const res = await adminApi.post('/admin/stations', payload);
    return res.data?.data;
  },
  async updateStation(id, payload) {
    const res = await adminApi.put(`/admin/stations/${id}`, payload);
    return res.data?.data;
  },
  async toggleStationActive(id, active, forceDeactivate = false) {
    const res = await adminApi.patch(`/admin/stations/${id}/active`, {
      active,
      forceDeactivate,
    });
    return res.data?.data;
  },

  // Routes
  async getRoutes(params = {}) {
    const res = await adminApi.get('/admin/routes', { params: cleanParams(params) });
    return { items: res.data?.data || [], meta: res.data?.meta || {} };
  },
  async createRoute(payload) {
    const res = await adminApi.post('/admin/routes', payload);
    return res.data?.data;
  },
  async updateRoute(id, payload) {
    const res = await adminApi.put(`/admin/routes/${id}`, payload);
    return res.data?.data;
  },
  async toggleRouteActive(id, active) {
    const res = await adminApi.patch(`/admin/routes/${id}/active`, { active });
    return res.data?.data;
  },

  // Schedules
  async getSchedules(params = {}) {
    const res = await adminApi.get('/admin/schedules', { params: cleanParams(params) });
    return { items: res.data?.data || [], meta: res.data?.meta || {} };
  },
  async createSchedule(payload) {
    const res = await adminApi.post('/admin/schedules', payload);
    return res.data?.data;
  },
  async updateSchedule(id, payload) {
    const res = await adminApi.put(`/admin/schedules/${id}`, payload);
    return res.data?.data;
  },
  async toggleScheduleSuspended(id, suspended, reason = '') {
    const res = await adminApi.patch(`/admin/schedules/${id}/suspend`, { suspended, reason });
    return res.data?.data;
  },

  // Bookings
  async getBookings(params = {}) {
    const res = await adminApi.get('/admin/bookings', { params: cleanParams(params) });
    return { items: res.data?.data || [], meta: res.data?.meta || {} };
  },
  async getBookingDetail(id) {
    const res = await adminApi.get(`/admin/bookings/${id}`);
    return res.data?.data;
  },
  async cancelBooking(id) {
    const res = await adminApi.put(`/admin/bookings/${id}/cancel`);
    return res.data?.data;
  },

  // Fares
  async getFares(params = {}) {
    const res = await adminApi.get('/admin/fares', { params: cleanParams(params) });
    return { items: res.data?.data || [], meta: res.data?.meta || {} };
  },
  async createFare(payload) {
    const res = await adminApi.post('/admin/fares', payload);
    return res.data?.data;
  },
  async updateFare(id, payload) {
    const res = await adminApi.put(`/admin/fares/${id}`, payload);
    return res.data?.data;
  },
  async deleteFare(id) {
    const res = await adminApi.delete(`/admin/fares/${id}`);
    return res.data?.data;
  },

  // Passengers
  async getPassengers(params = {}) {
    const res = await adminApi.get('/admin/passengers', { params: cleanParams(params) });
    return { items: res.data?.data || [], meta: res.data?.meta || {} };
  },
  async getPassengerDetail(id) {
    const res = await adminApi.get(`/admin/passengers/${id}`);
    return res.data?.data;
  },
  async updatePassengerStatus(id, status) {
    const res = await adminApi.patch(`/admin/passengers/${id}/status`, { status });
    return res.data?.data;
  },

  // Feedback & Issues
  async getFeedback(params = {}) {
    const res = await adminApi.get('/admin/feedback', { params: cleanParams(params) });
    return {
      items: res.data?.data?.items || [],
      summary: res.data?.data?.summary || {},
      meta: res.data?.meta || {},
    };
  },
  async getOpenIssuesCount() {
    const res = await adminApi.get('/admin/issues/open-count');
    return res.data?.data?.openIssueReports ?? 0;
  },
  async getIssues(params = {}) {
    const res = await adminApi.get('/admin/issues', { params: cleanParams(params) });
    return { items: res.data?.data || [], meta: res.data?.meta || {} };
  },
  async updateIssueStatus(id, payload) {
    const res = await adminApi.put(`/admin/issues/${id}/status`, payload);
    return res.data?.data;
  },
};
