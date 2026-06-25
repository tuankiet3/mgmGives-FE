import { apiClient } from '@/lib/apiClient';
import { API_ENDPOINTS } from '@/shared/constants/api';
import type { ApiResponse } from '@/shared/types';
import type { Category, SuggestCategoryRequest } from '../types';

/**
 * Fetches all categories with APPROVED status, sorted alphabetically by name.
 *
 * Public endpoint — no Authorization header required.
 * Mapped from: GET /api/categories (DANANG-1764)
 *
 * @returns Promise resolving to an array of approved categories.
 */
export const getCategories = async (): Promise<Category[]> => {
  const response = await apiClient.get<ApiResponse<Category[]>>(API_ENDPOINTS.CATEGORY.LIST);
  return response.data.result;
};

/**
 * Submits a user-suggested category to the backend for admin review.
 *
 * Authenticated endpoint — token is automatically attached by apiClient interceptor.
 * Backend always saves the category with status PENDING regardless of payload.
 * Must NOT send `status` in the payload.
 * Mapped from: POST /api/categories/suggestions (DANANG-1764)
 *
 * @param payload - Object containing `name` and optional `description`.
 * @returns Promise resolving to the newly created category (status PENDING on backend).
 */
export const suggestCategory = async (payload: SuggestCategoryRequest): Promise<Category> => {
  const response = await apiClient.post<ApiResponse<Category>>(
    API_ENDPOINTS.CATEGORY.SUGGEST,
    payload,
  );
  return response.data.result;
};

/**
 * Grouped object export for consumers who prefer object-style access.
 * Usage: categoryApi.getCategories() or categoryApi.suggestCategory(payload)
 */
export const categoryApi = {
  getCategories,
  suggestCategory,
};
