import { type UseMutationOptions, useMutation } from '@tanstack/react-query';
import type { ErrorResponse } from '@/shared/types';
import { resendActivationEmail } from '../api';

export function useResendActivationMutation(
  options?: UseMutationOptions<void, ErrorResponse, void>,
) {
  return useMutation<void, ErrorResponse, void>({
    mutationFn: resendActivationEmail,
    ...options,
  });
}
