import { useState } from 'react';
import { toast } from 'sonner';
import { createUser, updateUser } from '../api';
import type { AdminCreateUserRequest, AdminUpdateUserRequest, AdminUserResponse } from '../types';

interface UseUserMutationsProps {
  onSuccess?: () => void;
}

export function useUserMutations({ onSuccess }: UseUserMutationsProps = {}) {
  const [isMutating, setIsMutating] = useState(false);

  const handleDeleteConfirm = async (user: AdminUserResponse) => {
    setIsMutating(true);
    try {
      const updatePayload: AdminUpdateUserRequest = {
        fullName: user.fullName,
        phone: user.phone || undefined,
        role: user.role,
        status: 'BANNED',
      };
      const response = await updateUser(user.id, updatePayload);
      if (response.success) {
        toast.success('User banned successfully');
        onSuccess?.();
      } else {
        toast.error(response.message || 'Failed to ban user');
      }
    } catch (error) {
      const err = error as { response?: { data?: { message?: string } } };
      toast.error(err.response?.data?.message || 'Failed to ban user');
    } finally {
      setIsMutating(false);
    }
  };

  const handleSaveUser = async (
    editingUser: AdminUserResponse | null,
    data: AdminCreateUserRequest | AdminUpdateUserRequest,
  ) => {
    setIsMutating(true);
    try {
      if (editingUser) {
        // Update user
        const updatePayload: AdminUpdateUserRequest = {
          fullName: data.fullName,
          phone: data.phone,
          role: data.role,
          status: data.status,
          password: data.password || undefined,
        };
        const response = await updateUser(editingUser.id, updatePayload);
        if (response.success) {
          toast.success('User updated successfully');
          onSuccess?.();
        } else {
          toast.error(response.message || 'Failed to update user');
        }
      } else {
        // Create user
        const createPayload = data as AdminCreateUserRequest;
        const response = await createUser(createPayload);
        if (response.success) {
          toast.success('User created successfully');
          onSuccess?.();
        } else {
          toast.error(response.message || 'Failed to create user');
        }
      }
    } catch (error) {
      const err = error as { response?: { data?: { message?: string } } };
      toast.error(err.response?.data?.message || 'Failed to save user');
    } finally {
      setIsMutating(false);
    }
  };

  return {
    isMutating,
    handleDeleteConfirm,
    handleSaveUser,
  };
}
