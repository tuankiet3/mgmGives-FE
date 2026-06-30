import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import * as z from 'zod';
import { useAuthUser } from '@/features/auth/hooks';
import { Button } from '@/shared/components/ui/Button';
import { Dialog } from '@/shared/components/ui/Dialog';
import { Input } from '@/shared/components/ui/Input';
import { Label } from '@/shared/components/ui/Label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/shared/components/ui/Select';
import type { AdminUserResponse, UserRole, UserStatus } from '../types';

const createUserSchema = z.object({
  email: z.string().min(1, 'Email is required').email('Invalid email address'),
  fullName: z
    .string()
    .min(2, 'Full name must be at least 2 characters')
    .max(100, 'Name is too long'),
  phone: z.string().max(20, 'Phone number is too long').optional().or(z.literal('')),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  role: z.enum(['ADMIN', 'USER']),
  status: z.enum(['ACTIVE', 'INACTIVE', 'BANNED']),
});

const updateUserSchema = z.object({
  fullName: z
    .string()
    .min(2, 'Full name must be at least 2 characters')
    .max(100, 'Name is too long'),
  phone: z.string().max(20, 'Phone number is too long').optional().or(z.literal('')),
  password: z
    .string()
    .min(6, 'Password must be at least 6 characters')
    .optional()
    .or(z.literal('')),
  role: z.enum(['ADMIN', 'USER']),
  status: z.enum(['ACTIVE', 'INACTIVE', 'BANNED']),
});

interface UserFormValues {
  email?: string;
  fullName: string;
  phone?: string;
  password?: string;
  role: UserRole;
  status: UserStatus;
}

interface UserModalProps {
  isOpen: boolean;
  onClose: () => void;
  user?: AdminUserResponse | null;
  onSave: (data: UserFormValues) => void;
}

export function UserModal({ isOpen, onClose, user, onSave }: UserModalProps) {
  const { data: currentUser } = useAuthUser();
  // Capture user state when opening to prevent form layout shifts during modal close transition
  const [activeUser, setActiveUser] = useState<AdminUserResponse | null>(null);

  useEffect(() => {
    if (isOpen) {
      setActiveUser(user || null);
    }
  }, [isOpen, user]);

  const isSelf = activeUser?.id === currentUser?.id;
  const schema = activeUser ? updateUserSchema : createUserSchema;

  const {
    register,
    handleSubmit,
    reset,
    control,
    formState: { errors, isSubmitting },
  } = useForm<UserFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      email: '',
      fullName: '',
      phone: '',
      password: '',
      role: 'USER',
      status: 'ACTIVE',
    },
  });

  // Only reset form state when the modal is opened.
  // This avoids resetting form fields and layout shifts during close transition, preventing performance jank.
  useEffect(() => {
    if (isOpen) {
      if (activeUser) {
        reset({
          fullName: activeUser.fullName,
          phone: activeUser.phone || '',
          role: activeUser.role,
          status: activeUser.status,
          password: '',
        });
      } else {
        reset({
          email: '',
          fullName: '',
          phone: '',
          password: '',
          role: 'USER',
          status: 'ACTIVE',
        });
      }
    }
  }, [isOpen, activeUser, reset]);

  const onSubmit = (data: UserFormValues) => {
    onSave(data);
    onClose();
  };

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title={activeUser ? 'Edit User' : 'Add New User'}
      disableAnimation={true}
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 mt-4">
        {activeUser ? (
          <div className="space-y-2">
            <Label htmlFor="email">Email Address</Label>
            <Input
              id="email"
              type="email"
              value={activeUser.email}
              disabled
              className="bg-gray-50 border-gray-200 text-gray-500 cursor-not-allowed"
            />
          </div>
        ) : (
          <div className="space-y-2">
            <Label htmlFor="email">
              Email Address <span className="text-red-500">*</span>
            </Label>
            <Input
              id="email"
              type="email"
              {...register('email')}
              placeholder="e.g. john.doe@example.com"
              className={errors.email ? 'border-red-500' : ''}
            />
            {errors.email && <p className="text-sm text-red-500">{errors.email.message}</p>}
          </div>
        )}

        <div className="space-y-2">
          <Label htmlFor="fullName">
            Full Name <span className="text-red-500">*</span>
          </Label>
          <Input
            id="fullName"
            {...register('fullName')}
            placeholder="e.g. John Doe"
            className={errors.fullName ? 'border-red-500' : ''}
          />
          {errors.fullName && <p className="text-sm text-red-500">{errors.fullName.message}</p>}
        </div>

        <div className="space-y-2">
          <Label htmlFor="phone">Phone Number</Label>
          <Input
            id="phone"
            {...register('phone')}
            placeholder="e.g. +84 901 234 567"
            className={errors.phone ? 'border-red-500' : ''}
          />
          {errors.phone && <p className="text-sm text-red-500">{errors.phone.message}</p>}
        </div>

        <div className="space-y-2">
          <Label htmlFor="password">
            Password {!activeUser && <span className="text-red-500">*</span>}
          </Label>
          <Input
            id="password"
            type="password"
            {...register('password')}
            placeholder={activeUser ? 'Leave blank to keep unchanged' : 'Min 6 characters'}
            className={errors.password ? 'border-red-500' : ''}
          />
          {errors.password && <p className="text-sm text-red-500">{errors.password.message}</p>}
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="role">
              Role <span className="text-red-500">*</span>
            </Label>
            <Controller
              control={control}
              name="role"
              render={({ field }) => (
                <Select onValueChange={field.onChange} value={field.value} modal={false}>
                  <SelectTrigger
                    id="role"
                    className="h-11 w-full bg-white border border-gray-200 rounded-lg text-sm text-gray-900"
                  >
                    <SelectValue placeholder="Select role" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="USER">User</SelectItem>
                    <SelectItem value="ADMIN">Admin</SelectItem>
                  </SelectContent>
                </Select>
              )}
            />
            {errors.role && <p className="text-sm text-red-500">{errors.role.message}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="status">
              Status <span className="text-red-500">*</span>
            </Label>
            <Controller
              control={control}
              name="status"
              render={({ field }) => (
                <Select onValueChange={field.onChange} value={field.value} modal={false}>
                  <SelectTrigger
                    id="status"
                    className="h-11 w-full bg-white border border-gray-200 rounded-lg text-sm text-gray-900"
                  >
                    <SelectValue placeholder="Select status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ACTIVE">Active</SelectItem>
                    <SelectItem value="INACTIVE">Inactive</SelectItem>
                    {!isSelf && <SelectItem value="BANNED">Banned</SelectItem>}
                  </SelectContent>
                </Select>
              )}
            />
            {errors.status && <p className="text-sm text-red-500">{errors.status.message}</p>}
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-4 border-t mt-6">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {activeUser ? 'Save Changes' : 'Create User'}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
