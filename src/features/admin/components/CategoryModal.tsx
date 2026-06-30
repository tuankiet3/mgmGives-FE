import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import * as z from 'zod';
import { Button } from '@/shared/components/ui/Button';
import { Dialog } from '@/shared/components/ui/Dialog';
import { Input } from '@/shared/components/ui/Input';
import { Label } from '@/shared/components/ui/Label';

import type { AdminCategoryResponse } from '../types';

const categorySchema = z.object({
  name: z.string().min(1, 'Name is required').max(100, 'Name is too long'),
  description: z.string().optional(),
  status: z.enum(['APPROVED', 'PENDING', 'REJECTED', 'HIDDEN']),
});

type CategoryFormValues = z.infer<typeof categorySchema>;

interface CategoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  category?: AdminCategoryResponse | null;
  existingCategories: AdminCategoryResponse[];
  onSave: (data: CategoryFormValues) => Promise<boolean>;
}

export function CategoryModal({
  isOpen,
  onClose,
  category,
  existingCategories,
  onSave,
}: CategoryModalProps) {
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<CategoryFormValues>({
    resolver: zodResolver(categorySchema),
    defaultValues: {
      name: '',
      description: '',
      status: 'APPROVED',
    },
  });

  useEffect(() => {
    if (category) {
      reset({
        name: category.name,
        description: category.description || '',
        status: category.status,
      });
    } else {
      reset({
        name: '',
        description: '',
        status: 'APPROVED',
      });
    }
  }, [category, reset]);

  const onSubmit = async (data: CategoryFormValues) => {
    const isDuplicate = existingCategories.some(
      (c) =>
        c.name.trim().toLowerCase() === data.name.trim().toLowerCase() &&
        (!category || c.id !== category.id),
    );
    if (isDuplicate) {
      setError('name', { type: 'manual', message: 'Category name already exists' });
      return;
    }
    const success = await onSave(data);
    if (success) {
      onClose();
    }
  };

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title={category ? 'Edit Category' : 'Add New Category'}
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 mt-4">
        <div className="space-y-2">
          <Label htmlFor="name">
            Category Name <span className="text-red-500">*</span>
          </Label>
          <Input
            id="name"
            {...register('name')}
            placeholder="e.g. Education, Health"
            className={errors.name ? 'border-red-500' : ''}
          />
          {errors.name && <p className="text-sm text-red-500">{errors.name.message}</p>}
        </div>

        <div className="space-y-2">
          <Label htmlFor="description">Description</Label>
          <textarea
            id="description"
            {...register('description')}
            rows={4}
            placeholder="Brief description of the category..."
            className="flex w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 transition-colors placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 disabled:cursor-not-allowed disabled:opacity-50 resize-none"
          />
        </div>

        {/* Status selection removed as status is managed via row actions */}

        <div className="flex justify-end gap-3 pt-4 border-t mt-6">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {category ? 'Save Changes' : 'Create Category'}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
