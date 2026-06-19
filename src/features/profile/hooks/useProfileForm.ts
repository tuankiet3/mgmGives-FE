import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { useAuthUser } from '@/features/auth/hooks';
import type { AuthUser } from '@/features/auth/types';

interface ProfileFormState {
  fullName: string;
  email: string;
  phone: string;
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

function buildInitialState(user?: AuthUser): ProfileFormState {
  return {
    fullName: user?.fullName ?? '',
    email: user?.email ?? '',
    phone: '',
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  };
}

export function useProfileForm() {
  const { data: user, isLoading, isError, refetch } = useAuthUser();
  const [form, setForm] = useState<ProfileFormState>(buildInitialState());
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);

  // Sync form when user data loads
  useEffect(() => {
    if (user) {
      setForm((prev) => ({
        ...prev,
        fullName: user.fullName ?? '',
        email: user.email ?? '',
      }));
    }
  }, [user]);

  const handleFileSelect = useCallback((file: File) => {
    const objectUrl = URL.createObjectURL(file);
    setAvatarPreview(objectUrl);
  }, []);

  const handleAvatarRemove = useCallback(() => {
    if (avatarPreview) {
      URL.revokeObjectURL(avatarPreview);
    }
    setAvatarPreview(null);
  }, [avatarPreview]);

  // Cleanup object URL on unmount
  useEffect(() => {
    return () => {
      if (avatarPreview) {
        URL.revokeObjectURL(avatarPreview);
      }
    };
  }, [avatarPreview]);

  const handleCancel = useCallback(() => {
    setForm(buildInitialState(user));
    if (avatarPreview) {
      URL.revokeObjectURL(avatarPreview);
    }
    setAvatarPreview(null);
  }, [user, avatarPreview]);

  const handleSave = useCallback(() => {
    toast.info('This feature is coming soon.');
  }, []);

  const updateField = useCallback(
    <K extends keyof ProfileFormState>(field: K, value: ProfileFormState[K]) => {
      setForm((s) => ({ ...s, [field]: value }));
    },
    [],
  );

  return {
    user,
    isLoading,
    isError,
    refetch,
    form,
    avatarPreview,
    handleFileSelect,
    handleAvatarRemove,
    handleCancel,
    handleSave,
    updateField,
  };
}
