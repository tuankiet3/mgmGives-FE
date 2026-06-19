import { Input } from '@/shared/components/ui/Input';
import { Label } from '@/shared/components/ui/Label';

interface PersonalInfoSectionProps {
  fullName: string;
  email: string;
  phone: string;
  onFullNameChange: (value: string) => void;
  onEmailChange: (value: string) => void;
  onPhoneChange: (value: string) => void;
}

export default function PersonalInfoSection({
  fullName,
  email,
  phone,
  onFullNameChange,
  onEmailChange,
  onPhoneChange,
}: PersonalInfoSectionProps) {
  return (
    <div className="rounded-xl border border-border bg-card p-6">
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
          <Label htmlFor="profile-fullname">Full name</Label>
          <Input
            id="profile-fullname"
            type="text"
            value={fullName}
            onChange={(e) => onFullNameChange(e.target.value)}
            placeholder="Your full name"
          />
        </div>
        <div>
          <Label htmlFor="profile-email">Email</Label>
          <Input
            id="profile-email"
            type="email"
            value={email}
            onChange={(e) => onEmailChange(e.target.value)}
            placeholder="your.email@mgm-tp.com"
          />
        </div>
        <div>
          <Label htmlFor="profile-phone">Phone</Label>
          <Input
            id="profile-phone"
            type="tel"
            value={phone}
            onChange={(e) => onPhoneChange(e.target.value)}
            placeholder="+84 901 234 567"
          />
        </div>
      </div>
    </div>
  );
}
