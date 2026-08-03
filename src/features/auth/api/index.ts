import { apiClient } from '@/lib/apiClient';
import { API_ENDPOINTS } from '@/shared/constants/api';
import { BACKEND_ORIGIN } from '@/shared/env';
import { setShortLivedCookie } from '@/shared/utils/cookie';
import { toSafeInternalPath } from '@/shared/utils/navigation';
import type {
  AuthUser,
  ForgotPasswordPayload,
  LoginPayload,
  RegisterPayload,
  RegisterResponse,
  ResetPasswordPayload,
  VerifyEmailResponse,
} from '../types';

export const registerUser = async (payload: RegisterPayload) => {
  const response = await apiClient.post<RegisterResponse>(API_ENDPOINTS.AUTH.REGISTER, payload);
  return response.data;
};

export const loginUser = async (payload: LoginPayload): Promise<void> => {
  await apiClient.post(API_ENDPOINTS.AUTH.LOGIN, payload);
};

export const getGoogleOAuthLoginUrl = () => `${BACKEND_ORIGIN}/${API_ENDPOINTS.AUTH.OAUTH2_GOOGLE}`;

export const setGoogleOAuthRedirectCookie = (redirectPath: string | null) => {
  const safeRedirectPath = toSafeInternalPath(redirectPath);
  if (!safeRedirectPath) return;

  setShortLivedCookie('mgm_gives_oauth_redirect', safeRedirectPath, 600);
};

type ApiResponse<T> = {
  success: boolean;
  result: T;
  message?: string;
};

export async function getCurrentUser(): Promise<AuthUser> {
  const response = await apiClient.get<ApiResponse<AuthUser>>(API_ENDPOINTS.AUTH.ME);
  return response.data.result;
}

export async function verifyEmail(token: string): Promise<VerifyEmailResponse> {
  const response = await apiClient.get<VerifyEmailResponse>(API_ENDPOINTS.AUTH.VERIFY_EMAIL, {
    params: { token },
  });
  return response.data;
}

export const logoutUser = async (): Promise<void> => {
  await apiClient.post(API_ENDPOINTS.AUTH.LOGOUT);
};

export const resendActivationEmail = async (): Promise<void> => {
  await apiClient.post(API_ENDPOINTS.AUTH.RESEND_ACTIVATION);
};

export const forgotPassword = async (payload: ForgotPasswordPayload): Promise<void> => {
  await apiClient.post(API_ENDPOINTS.AUTH.FORGOT_PASSWORD, payload);
};

export const resetPassword = async (payload: ResetPasswordPayload): Promise<void> => {
  await apiClient.post(API_ENDPOINTS.AUTH.RESET_PASSWORD, payload);
};
