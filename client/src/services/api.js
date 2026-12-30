import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';

const SESSION_KEY = 'aff_anon_session_id';

const getAnonymousSessionId = () => {
  try {
    let existing = window.sessionStorage.getItem(SESSION_KEY);
    if (!existing) {
      const randomPart =
        typeof window.crypto?.randomUUID === 'function'
          ? window.crypto.randomUUID()
          : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
      existing = randomPart;
      window.sessionStorage.setItem(SESSION_KEY, existing);
    }
    return existing;
  } catch {
    return '';
  }
};

export const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 20000,
});

api.interceptors.request.use((config) => {
  const sid = getAnonymousSessionId();
  if (sid) {
    config.headers['X-Session-Id'] = sid;
  }
  return config;
});

let refreshPromise = null;
let onAuthFailureCallback = null;

export const setAuthFailureHandler = (handler) => {
  onAuthFailureCallback = handler;
};

const SKIP_REFRESH_PATHS = [
  '/auth/login',
  '/auth/admin/login',
  '/auth/super-admin/login',
  '/auth/register',
  '/auth/refresh',
  '/auth/logout',
  '/auth/forgot-password',
  '/auth/reset-password',
];

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const status = error.response?.status;
    const url = originalRequest?.url || '';

    const shouldSkipRefresh =
      !originalRequest ||
      originalRequest._retry ||
      SKIP_REFRESH_PATHS.some((path) => url.includes(path));

    if (status === 401 && !shouldSkipRefresh) {
      originalRequest._retry = true;

      try {
        if (!refreshPromise) {
          refreshPromise = api.post('/auth/refresh').finally(() => {
            refreshPromise = null;
          });
        }
        await refreshPromise;
        return api(originalRequest);
      } catch (refreshError) {
        if (onAuthFailureCallback) {
          onAuthFailureCallback();
        }
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

export const getErrorMessage = (error, fallback = 'Something went wrong. Please try again.') => {
  return error?.response?.data?.message || error?.message || fallback;
};
