import DOMPurify from 'dompurify';
import { Loader2 } from 'lucide-react';
import { Button } from '@/shared/components/ui/Button';
import { RichTextEditor } from '@/shared/components/ui/RichTextEditor';
import type { CampaignMeetingNotes } from '../../types';
import { formatMeetingDate } from './meetingUtils';

export function MeetingNotesTab({
  notes,
  isLoading,
  content,
  onContentChange,
  onSave,
  isSaving,
  canEdit,
}: {
  notes?: CampaignMeetingNotes;
  isLoading: boolean;
  content: string;
  onContentChange: (value: string) => void;
  onSave: () => void;
  isSaving: boolean;
  canEdit: boolean;
}) {
  if (isLoading) {
    return (
      <div className="flex items-center gap-2 py-8 text-sm text-gray-500">
        <Loader2 className="h-4 w-4 animate-spin" />
        Loading notes...
      </div>
    );
  }

  if (!canEdit && !notes?.content?.trim()) {
    return (
      <div className="rounded-lg bg-gray-50 px-4 py-8 text-center text-sm text-gray-500">
        No notes have been added yet.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {canEdit ? (
        <>
          <RichTextEditor
            value={content}
            onChange={onContentChange}
            placeholder="Meeting summary and decisions..."
          />
          <div className="flex items-center justify-between gap-3">
            <div className="text-xs text-gray-500">
              {notes?.updatedAt && notes.updatedByName
                ? `Last updated by ${notes.updatedByName} at ${formatMeetingDate(notes.updatedAt)}`
                : 'Notes are editable for this meeting.'}
            </div>
            <Button type="button" size="sm" onClick={onSave} disabled={isSaving}>
              {isSaving && <Loader2 className="h-4 w-4 animate-spin" />}
              Save Notes
            </Button>
          </div>
        </>
      ) : (
        <div
          className="prose prose-sm max-w-none rounded-lg bg-gray-50 p-4 text-sm leading-6 text-gray-700"
          // biome-ignore lint/security/noDangerouslySetInnerHtml: Meeting notes are sanitized by DOMPurify before rendering.
          dangerouslySetInnerHTML={{
            __html: DOMPurify.sanitize(notes?.content || ''),
          }}
        />
      )}
    </div>
  );
}
