import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import { useAuthStore } from '../stores/auth-store';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';

export const api = axios.create({
  baseURL: API_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
    'X-App-Client': 'web',
  },
});

// Request interceptor — attach access token
api.interceptors.request.use(
  (config) => {
    const token = useAuthStore.getState().accessToken;
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error),
);

// Response interceptor — handle 401 + auto-refresh
//
// On 401: try /auth/refresh once. If that succeeds, retry the original call
// transparently. If it fails, just clear local auth state — DO NOT redirect.
// The marketplace web app has no `/auth/sign-in` page (that's the vendor app);
// auth-gated pages already render a "Sign in to view" prompt when the store
// reports !isAuthenticated, so a quiet logout is the right UX.

const NO_REFRESH_PATHS = [
  '/auth/refresh',
  '/auth/login',
  '/auth/register',
  '/auth/phone/login',
  '/auth/logout',
];

interface RetryConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

let isRefreshing = false;
let waitQueue: Array<{
  resolve: (token: string) => void;
  reject:  (error: unknown) => void;
}> = [];

function drainQueue(token: string) {
  waitQueue.forEach(({ resolve }) => resolve(token));
  waitQueue = [];
}

function flushQueue(error: unknown) {
  waitQueue.forEach(({ reject }) => reject(error));
  waitQueue = [];
}

// Shared refresh — single in-flight call regardless of how many 401s arrive
// simultaneously. Queues concurrent callers instead of firing duplicate requests.
export function refreshAccessToken(): Promise<string> {
  if (isRefreshing) {
    return new Promise<string>((resolve, reject) => {
      waitQueue.push({ resolve, reject });
    });
  }

  isRefreshing = true;
  return api
    .post<{ accessToken: string; user?: unknown }>('/auth/refresh')
    .then(({ data }) => {
      const { user, setAuth, updateToken } = useAuthStore.getState();
      if (data.user) {
        setAuth(data.accessToken, data.user as any);
      } else if (user) {
        setAuth(data.accessToken, user as any);
      } else {
        updateToken(data.accessToken);
      }
      drainQueue(data.accessToken);
      return data.accessToken;
    })
    .catch((err: unknown) => {
      flushQueue(err);
      throw err;
    })
    .finally(() => {
      isRefreshing = false;
    });
}

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const config = error.config as RetryConfig | undefined;

    const shouldSkip =
      !config ||
      error.response?.status !== 401 ||
      config._retry ||
      NO_REFRESH_PATHS.some((p) => config.url?.includes(p));

    if (shouldSkip) return Promise.reject(error);

    if (isRefreshing) {
      return new Promise((resolve, reject) => {
        const timer = setTimeout(() => reject(error), 15_000);
        waitQueue.push({
          resolve: (token) => {
            clearTimeout(timer);
            config.headers!.Authorization = `Bearer ${token}`;
            resolve(api(config));
          },
          reject: (queueError) => {
            clearTimeout(timer);
            reject(queueError);
          },
        });
      });
    }

    config._retry = true;

    try {
      const token = await refreshAccessToken();
      config.headers!.Authorization = `Bearer ${token}`;
      return api(config);
    } catch (refreshError) {
      useAuthStore.getState().logout();
      return Promise.reject(refreshError);
    }
  },
);
