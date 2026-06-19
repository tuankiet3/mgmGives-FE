import { type UseMutationOptions, useMutation } from '@tanstack/react-query';
import { suggestCategory } from '../api/categoryApi';
import type { Category, SuggestCategoryRequest } from '../types';

export const useSuggestCategoryMutation = (
  options?: UseMutationOptions<Category, Error, SuggestCategoryRequest>,
) => {
  return useMutation<Category, Error, SuggestCategoryRequest>({
    mutationFn: (data: SuggestCategoryRequest) => suggestCategory(data),
    ...options,
  });
};
