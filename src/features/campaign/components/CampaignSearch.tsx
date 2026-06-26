import { Search } from 'lucide-react';
import { Input } from '@/shared/components/ui/Input';

interface CampaignSearchProps {
  value: string;
  onChange: (value: string) => void;
}

export function CampaignSearch({ value, onChange }: CampaignSearchProps) {
  return (
    <div className="relative w-full flex-1">
      <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
        <Search className="h-4 w-4 text-muted-foreground" />
      </div>
      <Input
        type="text"
        placeholder="Search by name, organizer, beneficiary..."
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full pl-9 bg-background"
      />
    </div>
  );
}
