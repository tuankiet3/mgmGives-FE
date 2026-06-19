export type CategoryStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'HIDDEN';

export interface AdminCategoryResponse {
  id: number;
  name: string;
  description: string;
  status: CategoryStatus;
  campaignsCount?: number;
}

export interface AdminCreateCategoryRequest {
  name: string;
  description?: string;
}

export interface AdminUpdateCategoryRequest {
  name: string;
  description?: string;
  status: CategoryStatus;
}

export interface ApiResponse<T> {
  success: boolean;
  code?: number;
  message?: string;
  result: T;
  timestamp?: string;
  path?: string;
}

export interface PageResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  last: boolean;
}
