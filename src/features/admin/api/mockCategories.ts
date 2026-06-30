import type { ApiResponse } from '@/shared/types';
import type {
  AdminCategoryResponse,
  AdminCreateCategoryRequest,
  AdminUpdateCategoryRequest,
  PageResponse,
} from '../../admin/types';

const mockCategories: AdminCategoryResponse[] = [
  {
    id: 1,
    name: 'Education',
    description: 'Books, scholarships, school supplies, mentoring.',
    status: 'APPROVED',
    campaignsCount: 0,
  },
  {
    id: 2,
    name: 'Health',
    description: 'Medical treatment, health camps, equipment.',
    status: 'APPROVED',
    campaignsCount: 0,
  },
  {
    id: 3,
    name: 'Environment',
    description: 'Reforestation, cleanups, climate action.',
    status: 'PENDING',
    campaignsCount: 0,
  },
  {
    id: 4,
    name: 'Community',
    description: 'Local outreach, shelters, family support.',
    status: 'APPROVED',
    campaignsCount: 0,
  },
  {
    id: 5,
    name: 'Disaster Relief',
    description: 'Emergency response for floods, storms, fires.',
    status: 'REJECTED',
    campaignsCount: 0,
  },
];

export const getCategoriesMock = (params?: {
  statuses?: string;
  page?: number;
  size?: number;
}): Promise<ApiResponse<PageResponse<AdminCategoryResponse>>> => {
  return new Promise((resolve) => {
    setTimeout(() => {
      const page = params?.page ?? 0;
      const size = params?.size ?? 10;
      const statuses = params?.statuses ? params.statuses.split(',') : [];

      let filtered = mockCategories.filter((c) => c.status !== 'HIDDEN');

      if (statuses.length > 0) {
        filtered = filtered.filter((c) => statuses.includes(c.status));
      }

      const totalElements = filtered.length;
      const totalPages = Math.ceil(totalElements / size);
      const start = page * size;
      const end = start + size;
      const content = filtered.slice(start, end);

      resolve({
        success: true,
        result: {
          content,
          page,
          size,
          totalElements,
          totalPages,
          last: page >= totalPages - 1,
        },
      });
    }, 500);
  });
};

export const createCategoryMock = (
  payload: AdminCreateCategoryRequest,
): Promise<ApiResponse<AdminCategoryResponse>> => {
  return new Promise((resolve) => {
    setTimeout(() => {
      const newCategory: AdminCategoryResponse = {
        id: Math.floor(Math.random() * 10000) + 100,
        name: payload.name,
        description: payload.description || '',
        status: 'PENDING',
        campaignsCount: 0,
      };
      mockCategories.push(newCategory);
      resolve({
        success: true,
        result: newCategory,
        message: 'Category Created Successfully',
      });
    }, 500);
  });
};

export const updateCategoryMock = (
  id: number,
  payload: AdminUpdateCategoryRequest,
): Promise<ApiResponse<AdminCategoryResponse>> => {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      const index = mockCategories.findIndex((c) => c.id === id);
      const category = mockCategories[index];
      if (index === -1 || !category) {
        reject(new Error('Category not found'));
        return;
      }
      const updated: AdminCategoryResponse = {
        ...category,
        name: payload.name,
        description: payload.description || '',
        status: payload.status,
      };
      mockCategories[index] = updated;
      resolve({
        success: true,
        result: updated,
      });
    }, 500);
  });
};

export const deleteCategoryMock = (id: number): Promise<ApiResponse<void>> => {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      const index = mockCategories.findIndex((c) => c.id === id);
      const category = mockCategories[index];
      if (index === -1 || !category) {
        reject(new Error('Category not found'));
        return;
      }
      category.status = 'HIDDEN';
      resolve({
        success: true,
        result: undefined,
      });
    }, 500);
  });
};
