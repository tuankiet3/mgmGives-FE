import { type UseMutationOptions, useMutation } from '@tanstack/react-query';
import { registerUser } from '../api';
import type { RegisterPayload, RegisterResponse } from '../types';

export const useRegisterMutation = (
  options?: UseMutationOptions<RegisterResponse, RegisterResponse, RegisterPayload>,
) => {
  return useMutation<RegisterResponse, RegisterResponse, RegisterPayload>({
    mutationFn: (data: RegisterPayload) => registerUser(data),
    ...options,
  });
};
