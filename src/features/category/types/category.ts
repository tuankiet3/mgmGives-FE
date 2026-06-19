/**
 * Generic API response wrapper matching the backend ApiResponse<T> shape.
 * All backend endpoints return this envelope.
 */
export interface ApiResponse<T> {
  success: boolean;
  code?: number;
  message?: string;
  result: T;
  timestamp?: string;
  path?: string;
}

/**
 * Represents a single category returned from the public-facing API.
 *
 * Important: Does NOT include `status` — that is internal backend workflow data
 * and must not be exposed to the user-facing frontend.
 * Matches UserCategoryResponse from DANANG-1764 backend: id, name, description only.
 */
export interface Category {
  id: number;
  name: string;
  description: string | null;
}

/**
 * Request payload for suggesting a new category.
 * Must NOT include `status` — the backend always forces it to PENDING.
 */
export interface SuggestCategoryRequest {
  name: string;
  description?: string;
}
