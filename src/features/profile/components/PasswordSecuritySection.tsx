import { Eye, EyeOff } from 'lucide-react';
import { useState } from 'react';
import { Input } from '@/shared/components/ui/Input';
import { Label } from '@/shared/components/ui/Label';

interface PasswordSecuritySectionProps {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
  onCurrentPasswordChange: (value: string) => void;
  onNewPasswordChange: (value: string) => void;
  onConfirmPasswordChange: (value: string) => void;
}

export default function PasswordSecuritySection({
  currentPassword,
  newPassword,
  confirmPassword,
  onCurrentPasswordChange,
  onNewPasswordChange,
  onConfirmPasswordChange,
}: PasswordSecuritySectionProps) {
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const EyeToggle = ({ show, onToggle }: { show: boolean; onToggle: () => void }) => (
    <button
      type="button"
      onClick={onToggle}
      className="text-gray-400 hover:text-gray-600 transition-colors cursor-pointer"
      tabIndex={-1}
    >
      {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
    </button>
  );

  return (
    <div className="rounded-xl border border-border bg-card p-6">
      {/* Section header */}
      <div className="mb-6">
        <h2 className="text-base font-semibold text-foreground">Password & security</h2>
      </div>

      {/* Password fields */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <Label htmlFor="profile-current-password">Current password</Label>
          <Input
            id="profile-current-password"
            type={showCurrent ? 'text' : 'password'}
            value={currentPassword}
            onChange={(e) => onCurrentPasswordChange(e.target.value)}
            placeholder="••••••••"
            endAdornment={
              <EyeToggle show={showCurrent} onToggle={() => setShowCurrent(!showCurrent)} />
            }
          />
        </div>
        <div>
          <Label htmlFor="profile-new-password">New password</Label>
          <Input
            id="profile-new-password"
            type={showNew ? 'text' : 'password'}
            value={newPassword}
            onChange={(e) => onNewPasswordChange(e.target.value)}
            placeholder="••••••••"
            endAdornment={<EyeToggle show={showNew} onToggle={() => setShowNew(!showNew)} />}
          />
        </div>
        <div>
          <Label htmlFor="profile-confirm-password">Confirm</Label>
          <Input
            id="profile-confirm-password"
            type={showConfirm ? 'text' : 'password'}
            value={confirmPassword}
            onChange={(e) => onConfirmPasswordChange(e.target.value)}
            placeholder="••••••••"
            endAdornment={
              <EyeToggle show={showConfirm} onToggle={() => setShowConfirm(!showConfirm)} />
            }
          />
        </div>
      </div>
    </div>
  );
}
