import axios from 'axios';

export const AUTH_TOKEN_STORAGE_KEY = 'traintrack_auth_token';
export const AUTH_EXPIRED_EVENT = 'traintrack:auth-expired';

const api = axios.create({
  baseURL:
    import.meta.env.VITE_API_URL ||
    'https://train-management-platform-git-main-hiruniprabodas-projects.vercel.app/api',
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 10000,
});

// Attach Bearer token when present
api.interceptors.request.use(
  (config) => {
    try {
      const token = localStorage.getItem(AUTH_TOKEN_STORAGE_KEY);
      if (token) {
        config.headers = config.headers || {};
        config.headers.Authorization = `Bearer ${token}`;
      }
    } catch {
      // Ignore storage access errors in restricted environments
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor to standardize error handling & notify on expired sessions
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status || 500;
    const requestUrl = error.config?.url || '';
    const hadAuthHeader = Boolean(error.config?.headers?.Authorization);

    if (status === 401 && hadAuthHeader && !requestUrl.includes('/auth/login')) {
      try {
        localStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
      } catch {
        // Ignore
      }
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent(AUTH_EXPIRED_EVENT));
      }
    }

    const customError = {
      message:
        error.response?.data?.message ||
        error.message ||
        'Unable to connect to TrainTrack API. Please verify the backend server is running.',
      status,
      data: error.response?.data || null,
    };
    return Promise.reject(customError);
  }
);

export default api;
