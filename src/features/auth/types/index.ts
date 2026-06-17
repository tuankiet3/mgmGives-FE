export interface RegisterPayload {
  email: string;
  fullName: string;
  password: string;
}

export interface RegisterResponse {
  success: boolean;
  code: number;
  message: string;
}

export interface LoginPayload {
  usernameOrEmail: string;
  password: string;
}

export interface LoginResponse {
  success: boolean;
  message?: string;
  data?: {
    token: string;
    user: {
      id: string;
      email: string;
      name: string;
      role: string;
    };
  };
}

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: string;
}

export interface VerifyEmailResponse {
  success: boolean;
  code: number;
  message: string;
}
