import axios, { type AxiosInstance, type InternalAxiosRequestConfig } from 'axios';
import { queryClient } from '@/app/providers';
import { API_ENDPOINTS } from '@/shared/constants/api';
import { ROUTES } from '@/shared/constants/routes';

const API_URL = import.meta.env.VITE_API_URL;

interface FailedRequest {
  resolve: (value: unknown) => void;
  reject: (reason: unknown) => void;
}

export const apiClient: AxiosInstance = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true,
});

let isRefreshing = false;
let failedQueue: FailedRequest[] = [];

const processQueue = (error: Error | null) => {
  for (const prom of failedQueue) {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(null);
    }
  }
  failedQueue = [];
};

const handleLogoutRedirect = () => {
  queryClient.setQueryData(['authUser'], null);
  if (window.location.pathname !== ROUTES.LOGIN) {
    window.location.href = ROUTES.LOGIN;
  }
};

interface CustomAxiosRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

//Handle global errors and token refresh
apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config as CustomAxiosRequestConfig;

    // Check if the error is 401 or 403 and not already retried
    if (
      (error.response?.status === 401 || error.response?.status === 403) &&
      originalRequest &&
      !originalRequest._retry
    ) {
      // If the error comes from the refresh endpoint itself, we must not retry
      if (originalRequest.url?.includes(API_ENDPOINTS.AUTH.REFRESH)) {
        isRefreshing = false;
        handleLogoutRedirect();
        return Promise.reject(error.response?.data ?? error);
      }

      originalRequest._retry = true;

      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then(() => {
            return apiClient(originalRequest);
          })
          .catch((err) => {
            return Promise.reject(err);
          });
      }

      isRefreshing = true;

      try {
        await apiClient.get(API_ENDPOINTS.AUTH.REFRESH);
        processQueue(null);
        return apiClient(originalRequest);
      } catch (refreshError) {
        const errorData =
          refreshError instanceof Error ? refreshError : new Error('Refresh failed');
        processQueue(errorData);
        handleLogoutRedirect();
        const axiosError = refreshError as { response?: { data?: unknown } };
        return Promise.reject(axiosError.response?.data ?? refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error.response?.data ?? error);
  },
);

export default apiClient;
