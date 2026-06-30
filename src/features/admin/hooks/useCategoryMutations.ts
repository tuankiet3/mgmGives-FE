import { useState } from 'react';
import { toast } from 'sonner';
import { createCategory, deleteCategory, updateCategory } from '../api';
import type { AdminCategoryResponse, CategoryStatus } from '../types';

interface UseCategoryMutationsProps {
  onSuccess?: () => void;
}

export function useCategoryMutations({ onSuccess }: UseCategoryMutationsProps = {}) {
  const [isMutating, setIsMutating] = useState(false);

  const handleApprove = async (category: AdminCategoryResponse) => {
    setIsMutating(true);
    try {
      const response = await updateCategory(category.id, {
        name: category.name,
        description: category.description,
        status: 'APPROVED',
      });
      if (response.success) {
        toast.success('Category approved successfully');
        onSuccess?.();
      } else {
        toast.error(response.message || 'Failed to approve category');
      }
    } catch (error) {
      const err = error as { response?: { data?: { message?: string } } };
      toast.error(err.response?.data?.message || 'Failed to approve category');
    } finally {
      setIsMutating(false);
    }
  };

  const handleReject = async (category: AdminCategoryResponse) => {
    setIsMutating(true);
    try {
      const response = await updateCategory(category.id, {
        name: category.name,
        description: category.description,
        status: 'REJECTED',
      });
      if (response.success) {
        toast.success('Category rejected successfully');
        onSuccess?.();
      } else {
        toast.error(response.message || 'Failed to reject category');
      }
    } catch (error) {
      const err = error as { response?: { data?: { message?: string } } };
      toast.error(err.response?.data?.message || 'Failed to reject category');
    } finally {
      setIsMutating(false);
    }
  };

  const handleRestore = async (category: AdminCategoryResponse) => {
    setIsMutating(true);
    try {
      const response = await updateCategory(category.id, {
        name: category.name,
        description: category.description,
        status: 'APPROVED',
      });
      if (response.success) {
        toast.success('Category restored successfully');
        onSuccess?.();
      } else {
        toast.error(response.message || 'Failed to restore category');
      }
    } catch (error) {
      const err = error as { response?: { data?: { message?: string } } };
      toast.error(err.response?.data?.message || 'Failed to restore category');
    } finally {
      setIsMutating(false);
    }
  };

  const handleDeleteConfirm = async (id: number) => {
    setIsMutating(true);
    try {
      const response = await deleteCategory(id);
      if (response.success) {
        toast.success('Category deleted successfully');
        onSuccess?.();
      } else {
        toast.error(response.message || 'Failed to delete category');
      }
    } catch (error) {
      const err = error as { response?: { data?: { message?: string } } };
      toast.error(err.response?.data?.message || 'Failed to delete category');
    } finally {
      setIsMutating(false);
    }
  };

  const handleSaveCategory = async (
    editingCategory: AdminCategoryResponse | null,
    data: { name: string; description?: string; status?: CategoryStatus },
  ): Promise<boolean> => {
    setIsMutating(true);
    try {
      if (editingCategory) {
        const response = await updateCategory(editingCategory.id, {
          name: data.name,
          description: data.description,
          status: data.status || editingCategory.status,
        });
        if (response.success) {
          toast.success('Category updated successfully');
          onSuccess?.();
          return true;
        }
        toast.error(response.message || 'Failed to update category');
        return false;
      }
      const response = await createCategory({
        name: data.name,
        description: data.description,
      });
      if (response.success) {
        toast.success('Category created successfully');
        onSuccess?.();
        return true;
      }
      toast.error(response.message || 'Failed to create category');
      return false;
    } catch (error) {
      const err = error as { response?: { data?: { message?: string } } };
      toast.error(err.response?.data?.message || 'Failed to save category');
      return false;
    } finally {
      setIsMutating(false);
    }
  };

  return {
    isMutating,
    handleApprove,
    handleReject,
    handleRestore,
    handleDeleteConfirm,
    handleSaveCategory,
  };
}
