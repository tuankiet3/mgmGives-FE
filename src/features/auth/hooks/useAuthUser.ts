import { useQuery } from '@tanstack/react-query';
import { getCurrentUser } from '../api';
import type { AuthUser } from '../types';

export function useAuthUser() {
  const hasToken = Boolean(localStorage.getItem('token'));

  return useQuery<AuthUser, Error>({
    queryKey: ['authUser'],
    queryFn: getCurrentUser,
    enabled: hasToken,
    retry: false,
    staleTime: 1000 * 60 * 5,
  });
}
