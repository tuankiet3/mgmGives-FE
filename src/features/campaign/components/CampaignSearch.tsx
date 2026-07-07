import { Search } from 'lucide-react';
import { Input } from '@/shared/components/ui/Input';

interface CampaignSearchProps {
  value: string;
  onChange: (value: string) => void;
}

export function CampaignSearch({ value, onChange }: CampaignSearchProps) {
  return (
    <Input
      type="text"
      placeholder="Which campaign are you looking for..."
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="bg-background"
      startAdornment={<Search className="h-4 w-4 text-muted-foreground" />}
    />
  );
}
