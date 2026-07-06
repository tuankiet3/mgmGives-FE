import { type FormEvent, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { uploadCampaignMedia } from '@/features/campaign/api/campaignApi';
import { Button } from '@/shared/components/ui/Button';
import { Checkbox } from '@/shared/components/ui/Checkbox';
import { Dialog } from '@/shared/components/ui/Dialog';
import { Input } from '@/shared/components/ui/Input';
import { Label } from '@/shared/components/ui/Label';
import { RichTextEditor } from '@/shared/components/ui/RichTextEditor';
import { htmlToText, sanitizeAnnouncementContent } from '@/shared/utils/html';
import { getMediaUrl } from '@/shared/utils/media';
import type { Announcement, AudienceFilter } from '../types';

export type AnnouncementForm = {
  title: string;
  content: string;
  audienceMode: 'all' | 'custom';
  audienceFilter: AudienceFilter;
};

const ANNOUNCEMENT_TITLE_LIMIT = 100;

const emptyForm: AnnouncementForm = {
  title: '',
  content: '',
  audienceMode: 'all',
  audienceFilter: {
    includeMembers: true,
    includeFollowers: true,
    includeDonors: true,
  },
};

interface AnnouncementEditorDialogProps {
  isOpen: boolean;
  campaignId: number;
  campaignName: string;
  initialAnnouncement: Announcement | null;
  isSaving: boolean;
  onClose: () => void;
  onSubmit: (form: {
    title: string;
    content: string;
    audienceFilter?: AudienceFilter | null;
  }) => Promise<void>;
}

export function AnnouncementEditorDialog({
  isOpen,
  campaignId,
  campaignName,
  initialAnnouncement,
  isSaving,
  onClose,
  onSubmit,
}: AnnouncementEditorDialogProps) {
  const [form, setForm] = useState<AnnouncementForm>(emptyForm);
  const isEditing = !!initialAnnouncement;
  const plainContent = useMemo(() => htmlToText(form.content), [form.content]);

  useEffect(() => {
    if (!isOpen) return;
    setForm(
      initialAnnouncement
        ? {
            title: initialAnnouncement.title,
            content: initialAnnouncement.content,
            audienceMode: 'all',
            audienceFilter: emptyForm.audienceFilter,
          }
        : emptyForm,
    );
  }, [initialAnnouncement, isOpen]);

  const updateAudience = (field: keyof AudienceFilter, checked: boolean) => {
    setForm((current) => ({
      ...current,
      audienceFilter: {
        ...current.audienceFilter,
        [field]: checked,
      },
    }));
  };

  const handleImageUpload = async (file: File) => {
    const uploaded = await uploadCampaignMedia(campaignId, file, false);
    return getMediaUrl(uploaded.url);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const title = form.title.trim();

    if (!title) {
      toast.error('Announcement title is required.');
      return;
    }
    if (title.length > ANNOUNCEMENT_TITLE_LIMIT) {
      toast.error(`Announcement title must be ${ANNOUNCEMENT_TITLE_LIMIT} characters or fewer.`);
      return;
    }
    if (!plainContent) {
      toast.error('Announcement content is required.');
      return;
    }
    if (form.content.length > 5000) {
      toast.error('Announcement content must be 5000 characters or fewer.');
      return;
    }
    if (
      !isEditing &&
      form.audienceMode === 'custom' &&
      !Object.values(form.audienceFilter).some(Boolean)
    ) {
      toast.error('Select at least one audience group.');
      return;
    }

    await onSubmit({
      title,
      content: sanitizeAnnouncementContent(form.content),
      audienceFilter: !isEditing && form.audienceMode === 'custom' ? form.audienceFilter : null,
    });
  };

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? 'Edit Announcement' : 'Post Announcement'}
      className="max-w-3xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="rounded-lg border border-orange-100 bg-orange-50 px-4 py-3 text-sm text-orange-900">
          {isEditing
            ? `Updating an announcement for ${campaignName}.`
            : `Posting an announcement to ${campaignName}.`}
        </div>

        <div>
          <Label htmlFor="announcement-title" required>
            Title
          </Label>
          <Input
            id="announcement-title"
            type="text"
            placeholder="Important update..."
            value={form.title}
            onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))}
            maxLength={ANNOUNCEMENT_TITLE_LIMIT}
            disabled={isSaving}
          />
        </div>

        <div>
          <Label htmlFor="announcement-content" required>
            Content
          </Label>
          <div className="mt-1">
            <RichTextEditor
              value={form.content}
              onChange={(value) => setForm((current) => ({ ...current, content: value }))}
              placeholder="Write announcement content..."
              onImageUpload={handleImageUpload}
              disabled={isSaving}
            />
          </div>
        </div>

        {!isEditing && (
          <div className="space-y-3 rounded-lg border border-gray-100 p-4">
            <div>
              <Label className="text-sm font-semibold text-gray-900">Target Audience</Label>
              <p className="text-xs text-gray-500">
                Choose who will receive notifications for this announcement.
              </p>
            </div>

            <div className="flex gap-4">
              <label className="flex items-center gap-2 text-sm text-gray-700">
                <input
                  type="radio"
                  name="audienceMode"
                  checked={form.audienceMode === 'all'}
                  onChange={() => setForm((current) => ({ ...current, audienceMode: 'all' }))}
                  className="h-4 w-4 border-gray-300 text-primary focus:ring-primary"
                  disabled={isSaving}
                />
                Everyone
              </label>
              <label className="flex items-center gap-2 text-sm text-gray-700">
                <input
                  type="radio"
                  name="audienceMode"
                  checked={form.audienceMode === 'custom'}
                  onChange={() => setForm((current) => ({ ...current, audienceMode: 'custom' }))}
                  className="h-4 w-4 border-gray-300 text-primary focus:ring-primary"
                  disabled={isSaving}
                />
                Custom Groups
              </label>
            </div>

            {form.audienceMode === 'custom' && (
              <div className="flex flex-col gap-2 pl-6 pt-1">
                <Checkbox
                  checked={form.audienceFilter.includeMembers}
                  onChange={(event) => updateAudience('includeMembers', event.target.checked)}
                  label="Campaign Members"
                  disabled={isSaving}
                />
                <Checkbox
                  checked={form.audienceFilter.includeFollowers}
                  onChange={(event) => updateAudience('includeFollowers', event.target.checked)}
                  label="Followers"
                  disabled={isSaving}
                />
                <Checkbox
                  checked={form.audienceFilter.includeDonors}
                  onChange={(event) => updateAudience('includeDonors', event.target.checked)}
                  label="Donors"
                  disabled={isSaving}
                />
              </div>
            )}
          </div>
        )}

        <div className="flex justify-end gap-2 border-t border-gray-100 pt-4">
          <Button type="button" variant="outline" onClick={onClose} disabled={isSaving}>
            Cancel
          </Button>
          <Button type="submit" disabled={isSaving}>
            {isSaving ? 'Saving...' : isEditing ? 'Save Changes' : 'Post Announcement'}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
