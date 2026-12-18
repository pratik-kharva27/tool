import axios from 'axios';
import { useAuthStore } from '../store/authStore';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:3001';

const api = axios.create({
  baseURL: `${API_URL}/api`,
  timeout: 30000,
  headers: { 'Content-Type': 'application/json' },
});

// Request interceptor - attach auth token
api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().accessToken;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Response interceptor - handle token refresh
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (error.response?.status === 401 && originalRequest?.headers?.Authorization &&
        !originalRequest.url.startsWith('/auth/') && !originalRequest._retry) {
      originalRequest._retry = true;

      // Try token refresh first
      if (error.response?.data?.code === 'TOKEN_EXPIRED') {
        try {
          const refreshToken = useAuthStore.getState().refreshToken;
          const { data } = await axios.post(`${API_URL}/api/auth/refresh`, { refreshToken });

          useAuthStore.getState().setTokens(data.accessToken, data.refreshToken);
          originalRequest.headers.Authorization = `Bearer ${data.accessToken}`;

          return api(originalRequest);
        } catch (refreshError) {
          // Refresh failed — fall through to logout
        }
      }

      // Any unrecoverable 401 — clear auth and redirect to login
      useAuthStore.getState().logout();
      window.location.href = '/login';
      return Promise.reject(error);
    }

    return Promise.reject(error);
  }
);

export default api;
export { API_URL };
