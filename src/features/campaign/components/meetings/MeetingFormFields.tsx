import { CheckCircle2, Loader2, Users } from 'lucide-react';
import { Checkbox } from '@/shared/components/ui/Checkbox';
import { Input } from '@/shared/components/ui/Input';
import { Label } from '@/shared/components/ui/Label';
import { cn } from '@/shared/utils/cn';
import type { CampaignMeetingRecipient } from '../../types';
import {
  formatMeetingLabel,
  type MeetingForm,
  type MeetingFormErrors,
  type RecipientMode,
} from './meetingUtils';

export function RecipientChecklist({
  recipients,
  selectedIds,
  isLoading,
  onToggle,
}: {
  recipients: CampaignMeetingRecipient[];
  selectedIds: number[];
  isLoading: boolean;
  onToggle: (userId: number, checked: boolean) => void;
}) {
  if (isLoading) {
    return (
      <div className="flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-4 text-sm text-gray-500">
        <Loader2 className="h-4 w-4 animate-spin" />
        Loading members...
      </div>
    );
  }

  if (recipients.length === 0) {
    return (
      <div className="rounded-lg border border-gray-200 px-3 py-4 text-sm text-gray-500">
        No selectable members found.
      </div>
    );
  }

  return (
    <div className="max-h-56 space-y-2 overflow-y-auto rounded-lg border border-gray-200 p-3">
      {recipients.map((recipient) => (
        <div
          key={recipient.userId}
          className="rounded-lg border border-gray-100 bg-gray-50 px-3 py-2"
        >
          <Checkbox
            checked={selectedIds.includes(recipient.userId)}
            onChange={(event) => onToggle(recipient.userId, event.target.checked)}
            label={
              <span className="block">
                <span className="block font-medium text-gray-900">{recipient.fullName}</span>
                <span className="block text-xs text-gray-500">
                  {recipient.email} - {formatMeetingLabel(recipient.roleInCampaign, 'Member')}
                </span>
              </span>
            }
          />
        </div>
      ))}
    </div>
  );
}

export function MeetingRecipientModePicker({
  value,
  onChange,
}: {
  value: RecipientMode;
  onChange: (mode: RecipientMode) => void;
}) {
  return (
    <div>
      <Label required>Recipients</Label>
      <div className="grid gap-2 sm:grid-cols-2">
        {(['all', 'selected'] as const).map((mode) => (
          <button
            key={mode}
            type="button"
            onClick={() => onChange(mode)}
            className={cn(
              'flex items-center gap-3 rounded-lg border px-3 py-3 text-left text-sm transition-colors',
              value === mode
                ? 'border-primary bg-primary/5 text-gray-900'
                : 'border-gray-200 bg-white text-gray-600 hover:border-gray-300',
            )}
          >
            {mode === 'all' ? (
              <Users className="h-4 w-4 text-primary" />
            ) : (
              <CheckCircle2 className="h-4 w-4 text-primary" />
            )}
            <span className="font-medium">
              {mode === 'all' ? 'Invite all campaign members' : 'Select specific members'}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

export function MeetingFormFields({
  form,
  errors,
  timeRangeError,
  onChange,
}: {
  form: MeetingForm;
  errors?: MeetingFormErrors;
  timeRangeError?: string | null;
  onChange: (field: keyof MeetingForm, value: string) => void;
}) {
  return (
    <>
      <div>
        <Label htmlFor="meeting-title" required>
          Title
        </Label>
        <Input
          id="meeting-title"
          value={form.title}
          onChange={(event) => onChange('title', event.target.value)}
          placeholder="Campaign Kickoff"
          error={!!errors?.title}
        />
        {errors?.title && <p className="mt-1 text-xs font-medium text-red-600">{errors.title}</p>}
      </div>

      <div>
        <Label htmlFor="meeting-description">Description</Label>
        <textarea
          id="meeting-description"
          value={form.description}
          onChange={(event) => onChange('description', event.target.value)}
          rows={3}
          className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 transition-colors placeholder:text-gray-400 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
          placeholder="Discuss campaign plan"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="meeting-start" required>
            Start time
          </Label>
          <Input
            id="meeting-start"
            type="datetime-local"
            value={form.startTime}
            onChange={(event) => onChange('startTime', event.target.value)}
            error={!!errors?.startTime}
          />
          {errors?.startTime && (
            <p className="mt-1 text-xs font-medium text-red-600">{errors.startTime}</p>
          )}
        </div>
        <div>
          <Label htmlFor="meeting-end" required>
            End time
          </Label>
          <Input
            id="meeting-end"
            type="datetime-local"
            value={form.endTime}
            onChange={(event) => onChange('endTime', event.target.value)}
            error={!!errors?.endTime}
          />
          {errors?.endTime && (
            <p className="mt-1 text-xs font-medium text-red-600">{errors.endTime}</p>
          )}
        </div>
      </div>
      {timeRangeError && (
        <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
          {timeRangeError}
        </p>
      )}
    </>
  );
}
