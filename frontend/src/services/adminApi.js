import axios from 'axios';

export const ADMIN_TOKEN_STORAGE_KEY = 'traintrack_admin_token';
export const ADMIN_AUTH_EXPIRED_EVENT = 'traintrack:admin-auth-expired';

const adminApi = axios.create({
  baseURL:
    import.meta.env.VITE_API_URL ||
    'https://train-management-platform-git-main-hiruniprabodas-projects.vercel.app/api',
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 12000,
});

adminApi.interceptors.request.use(
  (config) => {
    try {
      const token = localStorage.getItem(ADMIN_TOKEN_STORAGE_KEY);
      if (token) {
        config.headers = config.headers || {};
        config.headers.Authorization = `Bearer ${token}`;
      }
    } catch {
      // Ignore storage access errors
    }
    return config;
  },
  (error) => Promise.reject(error)
);

adminApi.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status || 500;
    const requestUrl = error.config?.url || '';
    const hadAuthHeader = Boolean(error.config?.headers?.Authorization);

    if (status === 401 && hadAuthHeader && !requestUrl.includes('/admin/auth/login')) {
      try {
        localStorage.removeItem(ADMIN_TOKEN_STORAGE_KEY);
      } catch {
        // Ignore
      }
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent(ADMIN_AUTH_EXPIRED_EVENT));
      }
    }

    return Promise.reject({
      message:
        error.response?.data?.message ||
        error.message ||
        'Unable to reach TrainTrack Admin API.',
      status,
      data: error.response?.data || null,
    });
  }
);

export default adminApi;
