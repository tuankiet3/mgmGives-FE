const resolveApiUrl = (): string => {
  const configuredUrl = import.meta.env.VITE_API_URL?.trim();

  if (configuredUrl) {
    return configuredUrl.replace(/\/+$/, '');
  }

  if (import.meta.env.DEV) {
    return 'http://localhost:8080/api';
  }

  throw new Error('VITE_API_URL must be configured for production builds');
};

export const API_URL = resolveApiUrl();

export const BACKEND_ORIGIN = API_URL.replace(/\/api\/?$/, '').replace(/\/+$/, '');

export const WS_URL =
  import.meta.env.VITE_WS_URL?.trim().replace(/\/+$/, '') || `${BACKEND_ORIGIN}/ws`;
