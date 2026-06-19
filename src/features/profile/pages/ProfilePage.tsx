import { Save } from 'lucide-react';
import { Navigate } from 'react-router-dom';
import { Button } from '@/shared/components/ui/Button';
import { ROLES } from '@/shared/constants/role';
import {
  PasswordSecuritySection,
  PersonalInfoSection,
  ProfilePageError,
  ProfilePageSkeleton,
  ProfilePictureCard,
} from '../components';
import { useProfileForm } from '../hooks';

interface ProfilePageProps {
  /** When true, skip the role-based redirect (used inside AdminLayout) */
  isAdminRoute?: boolean;
}

export default function ProfilePage({ isAdminRoute = false }: ProfilePageProps) {
  const {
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
  } = useProfileForm();

  // Loading state
  if (isLoading) {
    return (
      <div className="max-w-5xl mx-auto">
        <ProfilePageSkeleton />
      </div>
    );
  }

  // Error state
  if (isError) {
    return (
      <div className="max-w-5xl mx-auto">
        <ProfilePageError onRetry={() => refetch()} />
      </div>
    );
  }

  // Role-based redirect: ADMIN users should not access /profile (user route)
  if (!isAdminRoute && user?.role === ROLES.ADMIN) {
    return <Navigate to="/admin/profile" replace />;
  }

  return (
    <div className="max-w-5xl mx-auto">
      {/* Page header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-foreground tracking-tight">Profile</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Update your personal info, password and notification settings.
        </p>
      </div>

      {/* Top row: Profile picture + Personal info */}
      <div className="grid grid-cols-1 lg:grid-cols-[2fr_3fr] gap-6 mb-6">
        <ProfilePictureCard
          fullName={user?.fullName}
          email={user?.email}
          role={user?.role}
          previewUrl={avatarPreview}
          onFileSelect={handleFileSelect}
          onRemove={handleAvatarRemove}
        />
        <PersonalInfoSection
          fullName={form.fullName}
          email={form.email}
          phone={form.phone}
          onFullNameChange={(v) => updateField('fullName', v)}
          onEmailChange={(v) => updateField('email', v)}
          onPhoneChange={(v) => updateField('phone', v)}
        />
      </div>

      {/* Password & Security */}
      <div className="mb-6">
        <PasswordSecuritySection
          currentPassword={form.currentPassword}
          newPassword={form.newPassword}
          confirmPassword={form.confirmPassword}
          onCurrentPasswordChange={(v) => updateField('currentPassword', v)}
          onNewPasswordChange={(v) => updateField('newPassword', v)}
          onConfirmPasswordChange={(v) => updateField('confirmPassword', v)}
        />
      </div>

      {/* Footer actions */}
      <div className="flex justify-end gap-3 pt-2 pb-8">
        <Button
          variant="outline"
          size="lg"
          onClick={handleCancel}
          type="button"
          className="cursor-pointer"
        >
          Cancel
        </Button>
        <Button size="lg" onClick={handleSave} type="button" className="cursor-pointer">
          <Save className="h-4 w-4" />
          Save changes
        </Button>
      </div>
    </div>
  );
}
