import { apiClient } from '@/lib/apiClient';
import { API_ENDPOINTS } from '@/shared/constants/api';
import type {
  AuthUser,
  LoginPayload,
  LoginResponse,
  RegisterPayload,
  RegisterResponse,
  VerifyEmailResponse,
} from '../types';

export const registerUser = async (payload: RegisterPayload) => {
  const response = await apiClient.post<RegisterResponse>(API_ENDPOINTS.AUTH.REGISTER, payload);
  return response.data;
};
export const loginUser = async (payload: LoginPayload) => {
  const response = await apiClient.post<LoginResponse>(API_ENDPOINTS.AUTH.LOGIN, payload);
  return response.data;
};
export async function getCurrentUser(): Promise<AuthUser> {
  const res = await apiClient.get<AuthUser>(API_ENDPOINTS.AUTH.ME);
  return res.data;
}

export async function verifyEmail(token: string): Promise<VerifyEmailResponse> {
  const response = await apiClient.get<VerifyEmailResponse>(
    `${API_ENDPOINTS.AUTH.VERIFY_EMAIL}?token=${encodeURIComponent(token)}`,
  );
  return response.data;
}
