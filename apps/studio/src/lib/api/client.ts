import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import { useAuthStore } from '../stores/auth-store';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api';

export const api = axios.create({
  baseURL:         API_URL,
  withCredentials: true,
  timeout:         30_000,
  headers:         { 'Content-Type': 'application/json', 'X-App-Client': 'studio' },
});

// ── Attach access token ───────────────────────────────────────────

api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = useAuthStore.getState().accessToken;
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// ── Silent refresh on 401 ─────────────────────────────────────────

const NO_REFRESH_PATHS = [
  '/auth/login',
  '/auth/register',
  '/auth/refresh',
  '/auth/logout',
  '/auth/logout-all',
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

// Shared refresh function — used by both the 401 interceptor and the proactive
// timer so they can never issue two concurrent refresh calls.
export function refreshAccessToken(): Promise<string> {
  if (isRefreshing) {
    return new Promise<string>((resolve, reject) => {
      waitQueue.push({ resolve, reject });
    });
  }

  isRefreshing = true;
  return api
    .post<{ accessToken: string }>('/auth/refresh')
    .then(({ data }) => {
      useAuthStore.getState().updateToken(data.accessToken);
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
  (res) => res,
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
      const status =
        refreshError instanceof AxiosError
          ? refreshError.response?.status
          : undefined;

      if (status === 401 || status === 403) {
        useAuthStore.getState().logout();
        if (typeof window !== 'undefined') {
          window.location.replace('/');
        }
      }

      return Promise.reject(refreshError);
    }
  },
);
