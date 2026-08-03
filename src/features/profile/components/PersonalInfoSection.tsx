import { Save } from 'lucide-react';
import type { FieldErrors, UseFormRegister } from 'react-hook-form';
import { Button } from '@/shared/components/ui/Button';
import { Input } from '@/shared/components/ui/Input';
import { Label } from '@/shared/components/ui/Label';
import type { UpdateProfileInput } from '@/shared/utils/validate';

interface PersonalInfoSectionProps {
  register: UseFormRegister<UpdateProfileInput>;
  errors: FieldErrors<UpdateProfileInput>;
  email: string;
  onSave: () => void;
  onCancel: () => void;
  isSaving: boolean;
  isModified: boolean;
}

export default function PersonalInfoSection({
  register,
  errors,
  email,
  onSave,
  onCancel,
  isSaving,
  isModified,
}: PersonalInfoSectionProps) {
  return (
    <form
      onSubmit={onSave}
      className="rounded-xl border border-border bg-card p-6 flex flex-col justify-between"
    >
      <div>
        {/* Section header */}
        <div className="mb-6">
          <h2 className="text-base font-semibold text-foreground">Personal information</h2>
          <p className="text-sm text-muted-foreground mt-0.5">
            Update your name and contact details.
          </p>
        </div>

        {/* Form fields */}
        <div className="space-y-5">
          <div>
            <Label htmlFor="profile-fullname" required>
              Full name
            </Label>
            <Input
              id="profile-fullname"
              type="text"
              error={!!errors.fullName}
              placeholder="Your full name"
              {...register('fullName')}
            />
            {errors.fullName && (
              <p className="text-xs text-red-500 font-medium mt-1">{errors.fullName.message}</p>
            )}
          </div>
          <div>
            <Label htmlFor="profile-email">Email</Label>
            <Input
              id="profile-email"
              type="email"
              value={email}
              disabled
              placeholder="your.email@example.com"
            />
          </div>
          <div>
            <Label htmlFor="profile-phone">Phone</Label>
            <Input
              id="profile-phone"
              type="tel"
              error={!!errors.phone}
              placeholder="+84 901 234 567"
              {...register('phone')}
            />
            {errors.phone && (
              <p className="text-xs text-red-500 font-medium mt-1">{errors.phone.message}</p>
            )}
          </div>
        </div>
      </div>

      {/* Section Actions */}
      <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-border">
        <Button
          variant="outline"
          size="default"
          onClick={onCancel}
          type="button"
          disabled={isSaving || !isModified}
          className="cursor-pointer"
        >
          Cancel
        </Button>
        <Button
          size="default"
          type="submit"
          disabled={isSaving || !isModified}
          className="cursor-pointer"
        >
          <Save className="h-4 w-4" />
          {isSaving ? 'Saving...' : 'Save changes'}
        </Button>
      </div>
    </form>
  );
}
