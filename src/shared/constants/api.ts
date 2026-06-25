export const API_ENDPOINTS = {
  AUTH: {
    LOGIN: 'auth/login',
    REGISTER: 'auth/register',
    LOGOUT: 'auth/logout',
    ME: 'auth/me',
    VERIFY_EMAIL: 'auth/verify',
    RESEND_ACTIVATION: 'auth/resend-activation',
    FORGOT_PASSWORD: 'auth/forgot-password',
    RESET_PASSWORD: 'auth/reset-password',
    REFRESH: 'auth/refresh',
    UPDATE_PROFILE: 'auth/profile',
    CHANGE_PASSWORD: 'auth/change-password',
  },
  ADMIN_CATEGORIES: {
    BASE: 'admin/categories',
  },
  CATEGORY: {
    LIST: 'categories',
    SUGGEST: 'categories/suggestions',
  },
  CAMPAIGN: {
    BASE: 'campaigns',
  },
};
