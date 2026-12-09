import api from './api';

export const authService = {
  async register({ fullName, email, password, phone }) {
    const response = await api.post('/auth/register', {
      fullName,
      email,
      password,
      phone,
    });
    return response.data?.data;
  },

  async login({ email, password }) {
    const response = await api.post('/auth/login', {
      email,
      password,
    });
    return response.data?.data;
  },

  async getCurrentUser() {
    const response = await api.get('/auth/me');
    return response.data?.data?.user || null;
  },

  async logout() {
    try {
      await api.post('/auth/logout');
    } catch {
      // Clear local session even if server is unreachable
    }
  },
};
