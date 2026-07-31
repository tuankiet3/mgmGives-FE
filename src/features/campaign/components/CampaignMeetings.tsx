import DOMPurify from 'dompurify';
import {
  CalendarClock,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Eye,
  FileVideo,
  Link as LinkIcon,
  Loader2,
  Pencil,
  Plus,
  Trash2,
  Upload,
  Users,
  XCircle,
} from 'lucide-react';
import { type ChangeEvent, type FormEvent, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation } from 'react-router-dom';
import { toast } from 'sonner';
import {
  CAMPAIGN_IMAGE_TYPES,
  CAMPAIGN_MEDIA_ACCEPT,
  CAMPAIGN_MEDIA_TYPE_ERROR,
  CAMPAIGN_VIDEO_TYPES,
} from '@/features/campaign/constants/media';
import { useConnectWebex, useWebexStatus } from '@/features/integrations/useWebexIntegration.ts';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { Checkbox } from '@/shared/components/ui/Checkbox';
import { Dialog } from '@/shared/components/ui/Dialog';
import { Input } from '@/shared/components/ui/Input';
import { Label } from '@/shared/components/ui/Label';
import { RichTextEditor } from '@/shared/components/ui/RichTextEditor';
import { API_URL } from '@/shared/env';
import { cn } from '@/shared/utils/cn';
import {
  isMeetingTimeConflictError,
  MEETING_TIME_CONFLICT_MESSAGE,
  useCampaignMeeting,
  useCampaignMeetingAttachments,
  useCampaignMeetingInvitedMembers,
  useCampaignMeetingNotes,
  useCampaignMeetingRecipients,
  useCampaignMeetings,
  useCancelCampaignMeeting,
  useCreateCampaignMeeting,
  useDeleteCampaignMeetingAttachment,
  useUpdateCampaignMeeting,
  useUpdateCampaignMeetingNotes,
  useUploadCampaignMeetingAttachment,
} from '../hooks';
import type {
  CampaignMeeting,
  CampaignMeetingAttachment,
  CampaignMeetingNotes,
  CampaignMeetingRecipient,
  CampaignMeetingView,
} from '../types';

type RecipientMode = 'all' | 'selected';
type MeetingDetailTab = 'overview' | 'invited' | 'notes' | 'attachments';
type MeetingForm = {
  title: string;
  description: string;
  startTime: string;
  endTime: string;
};
type MeetingFormErrors = Partial<Record<keyof MeetingForm, string>>;

interface CampaignMeetingsProps {
  campaignId: number;
  canManageMeetings: boolean;
  campaignName?: string;
}

const initialForm: MeetingForm = {
  title: '',
  description: '',
  startTime: '',
  endTime: '',
};

const detailTabs: Array<{ label: string; value: MeetingDetailTab }> = [
  { label: 'Overview', value: 'overview' },
  { label: 'Invited Members', value: 'invited' },
  { label: 'Notes', value: 'notes' },
  { label: 'Attachments', value: 'attachments' },
];

const WEBEX_SIGNUP_URL = 'https://signup.webex.com/sign-up';
const MIN_MEETING_DURATION_MINUTES = 10;

const toBackendLocalDateTime = (value: string) => {
  if (!value) return value;
  return value.length === 16 ? `${value}:00` : value;
};

const toDateTimeInputValue = (value: string) => {
  if (!value) return '';
  return value.slice(0, 16);
};

const formatMeetingDate = (value: string) => {
  if (!value) return 'Not set';
  return new Date(value).toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const formatLabel = (value?: string | null, fallback = 'Unknown') =>
  value ? value.replaceAll('_', ' ') : fallback;

const formatStatus = (status?: string | null) => formatLabel(status);

const getStatusBadgeVariant = (status: string) => {
  switch (status) {
    case 'UPCOMING':
      return 'default';
    case 'IN_PROGRESS':
      return 'success';
    case 'ENDED':
      return 'secondary';
    case 'CANCELLED':
      return 'destructive';
    case 'EXPIRED':
      return 'warning';
    default:
      return 'secondary';
  }
};

const canJoinMeeting = (meeting: CampaignMeeting) =>
  !!meeting.meetingUrl && ['UPCOMING', 'LIVE', 'IN_PROGRESS'].includes(meeting.displayStatus);

const getInvitedText = (meeting: CampaignMeeting) =>
  meeting.notifyAll
    ? `Invited: All members (${meeting.invitedCount})`
    : `Invited: ${meeting.invitedCount} selected`;

const getEmptyMeetingsText = (view: CampaignMeetingView) => {
  switch (view) {
    case 'in-progress':
      return 'No meetings are in progress.';
    case 'past':
      return 'No past meetings yet.';
    case 'all':
      return 'No meetings created yet.';
    default:
      return 'No upcoming meetings scheduled.';
  }
};

const getMeetingAttachmentMediaUrl = (url: string) => {
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('blob:')) {
    return url;
  }

  const mediaPath = url
    .replace(/^\/+/, '')
    .replace(/^api\/media\//, '')
    .replace(/^media\//, '');
  const apiUrl = API_URL;

  if (apiUrl.endsWith('/api')) {
    return `${apiUrl}/media/${mediaPath}`;
  }

  if (apiUrl) {
    try {
      const parsedUrl = new URL(apiUrl);
      return `${parsedUrl.origin}/api/media/${mediaPath}`;
    } catch {
      return `/api/media/${mediaPath}`;
    }
  }

  return `/api/media/${mediaPath}`;
};

const getAttachmentFileName = (url: string) => {
  return url.split('/').pop() || 'meeting-attachment';
};

const getMeetingFormErrors = (form: MeetingForm, showRequired = false): MeetingFormErrors => {
  const errors: MeetingFormErrors = {};
  const now = Date.now();
  const startTime = form.startTime ? new Date(form.startTime).getTime() : null;
  const endTime = form.endTime ? new Date(form.endTime).getTime() : null;

  if (showRequired && !form.title.trim()) {
    errors.title = 'Title is required.';
  }

  if (showRequired && !form.startTime) {
    errors.startTime = 'Start time is required.';
  } else if (form.startTime && Number.isNaN(startTime)) {
    errors.startTime = 'Start time is invalid.';
  } else if (startTime !== null && startTime <= now) {
    errors.startTime = 'Start time must be in the future.';
  }

  if (showRequired && !form.endTime) {
    errors.endTime = 'End time is required.';
  } else if (form.endTime && Number.isNaN(endTime)) {
    errors.endTime = 'End time is invalid.';
  }

  if (
    startTime !== null &&
    endTime !== null &&
    !Number.isNaN(startTime) &&
    !Number.isNaN(endTime)
  ) {
    const durationMinutes = (endTime - startTime) / (1000 * 60);
    if (endTime <= startTime) {
      errors.endTime = 'End time must be after start time.';
    } else if (durationMinutes < MIN_MEETING_DURATION_MINUTES) {
      errors.endTime = `Meeting must be at least ${MIN_MEETING_DURATION_MINUTES} minutes long.`;
    }
  }

  return errors;
};

const getFirstMeetingFormError = (errors: MeetingFormErrors) => {
  return errors.title || errors.startTime || errors.endTime || null;
};

const validateAttachmentFile = (file: File) => {
  const isImage = CAMPAIGN_IMAGE_TYPES.has(file.type);
  const isVideo = CAMPAIGN_VIDEO_TYPES.has(file.type);

  if (!isImage && !isVideo) {
    return CAMPAIGN_MEDIA_TYPE_ERROR;
  }

  if (isImage && file.size > 15 * 1024 * 1024) {
    return 'Images must be 15MB or smaller.';
  }

  if (isVideo && file.size > 200 * 1024 * 1024) {
    return 'Videos must be 200MB or smaller.';
  }

  return null;
};

function RecipientChecklist({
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
                  {recipient.email} - {formatLabel(recipient.roleInCampaign, 'Member')}
                </span>
              </span>
            }
          />
        </div>
      ))}
    </div>
  );
}

function MeetingFormFields({
  form,
  errors,
  timeRangeError,
  onChange,
  currentLang = 'en',
}: {
  form: MeetingForm;
  errors?: MeetingFormErrors;
  timeRangeError?: string | null;
  onChange: (field: keyof MeetingForm, value: string) => void;
  currentLang?: string;
}) {
  return (
    <>
      <div>
        <Label htmlFor="meeting-title" required>
          {currentLang === 'vi' ? 'Tiêu đề' : 'Title'}
        </Label>
        <Input
          id="meeting-title"
          value={form.title}
          onChange={(event) => onChange('title', event.target.value)}
          placeholder={currentLang === 'vi' ? 'Họp khởi động chiến dịch' : 'Campaign Kickoff'}
          error={!!errors?.title}
        />
        {errors?.title && <p className="mt-1 text-xs font-medium text-red-600">{errors.title}</p>}
      </div>

      <div>
        <Label htmlFor="meeting-description">
          {currentLang === 'vi' ? 'Mô tả' : 'Description'}
        </Label>
        <textarea
          id="meeting-description"
          value={form.description}
          onChange={(event) => onChange('description', event.target.value)}
          rows={3}
          className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 transition-colors placeholder:text-gray-400 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
          placeholder={
            currentLang === 'vi' ? 'Thảo luận kế hoạch chiến dịch' : 'Discuss campaign plan'
          }
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="meeting-start" required>
            {currentLang === 'vi' ? 'Thời gian bắt đầu' : 'Start time'}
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
            {currentLang === 'vi' ? 'Thời gian kết thúc' : 'End time'}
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

function MeetingCard({
  meeting,
  onView,
}: {
  meeting: CampaignMeeting;
  onView: (meetingId: number) => void;
}) {
  return (
    <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-xs transition-all duration-300 hover:border-gray-200/80 hover:bg-slate-50/50 hover:shadow-sm">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="break-words text-base font-semibold text-gray-900">{meeting.title}</h3>
            <Badge variant={getStatusBadgeVariant(meeting.displayStatus)}>
              {formatStatus(meeting.displayStatus)}
            </Badge>
          </div>
          {meeting.description && (
            <p className="break-words text-sm leading-6 text-gray-600">{meeting.description}</p>
          )}
          <div className="grid gap-1 text-sm text-gray-600">
            <span>Start: {formatMeetingDate(meeting.startTime)}</span>
            <span>End: {formatMeetingDate(meeting.endTime)}</span>
            <span>Created by: {meeting.createdByName || 'Unknown'}</span>
            <span>{getInvitedText(meeting)}</span>
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap gap-2">
          {canJoinMeeting(meeting) && (
            <Button asChild size="sm" variant="outline">
              <a href={meeting.meetingUrl} target="_blank" rel="noreferrer">
                <LinkIcon className="h-4 w-4" />
                Join
              </a>
            </Button>
          )}
          <Button size="sm" variant="outline" onClick={() => onView(meeting.id)}>
            <Eye className="h-4 w-4" />
            Detail
          </Button>
        </div>
      </div>
    </div>
  );
}

function MeetingDetailRows({
  meeting,
  campaignName,
}: {
  meeting: CampaignMeeting;
  campaignName?: string;
}) {
  return (
    <div className="grid gap-2 rounded-lg bg-gray-50 p-4 text-sm text-gray-700">
      {campaignName && <div>Campaign: {campaignName}</div>}
      <div>Start: {formatMeetingDate(meeting.startTime)}</div>
      <div>End: {formatMeetingDate(meeting.endTime)}</div>
      <div>Created by: {meeting.createdByName || 'Unknown'}</div>
      <div>{getInvitedText(meeting)}</div>
      {meeting.meetingUrl && (
        <div className="break-all">
          Meeting URL:{' '}
          <a
            href={meeting.meetingUrl}
            target="_blank"
            rel="noreferrer"
            className="text-primary hover:underline"
          >
            {meeting.meetingUrl}
          </a>
        </div>
      )}
      <div>Created: {formatMeetingDate(meeting.createdAt)}</div>
      <div>Updated: {formatMeetingDate(meeting.updatedAt)}</div>
    </div>
  );
}

const getInitials = (name: string) =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');

function InvitedMembersTab({
  members,
  isLoading,
}: {
  members: CampaignMeetingRecipient[];
  isLoading: boolean;
}) {
  if (isLoading) {
    return (
      <div className="flex items-center gap-2 py-8 text-sm text-gray-500">
        <Loader2 className="h-4 w-4 animate-spin" />
        Loading invited members...
      </div>
    );
  }

  if (members.length === 0) {
    return (
      <div className="rounded-lg bg-gray-50 px-4 py-8 text-center text-sm text-gray-500">
        No invited members found.
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {members.map((member) => (
        <div
          key={member.userId}
          className="flex items-center gap-3 rounded-lg border border-gray-100 bg-white p-3"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
            {getInitials(member.fullName) || '?'}
          </div>
          <div className="min-w-0">
            <div className="truncate text-sm font-semibold text-gray-900">{member.fullName}</div>
            <div className="truncate text-xs text-gray-500">{member.email}</div>
          </div>
          <Badge variant="secondary" className="ml-auto">
            {formatLabel(member.roleInCampaign, 'Member')}
          </Badge>
        </div>
      ))}
    </div>
  );
}

function NotesTab({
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

function AttachmentsTab({
  attachments,
  isLoading,
  isError,
  canManage,
  isUploading,
  deletingAttachmentId,
  onUpload,
  onDelete,
}: {
  attachments: CampaignMeetingAttachment[];
  isLoading: boolean;
  isError: boolean;
  canManage: boolean;
  isUploading: boolean;
  deletingAttachmentId?: number;
  onUpload: (files: File[]) => void;
  onDelete: (attachmentId: number) => void;
}) {
  const [downloadingAttachmentId, setDownloadingAttachmentId] = useState<number | null>(null);
  const [previewImage, setPreviewImage] = useState<{
    url: string;
    fileName: string;
  } | null>(null);

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    event.target.value = '';
    if (files.length === 0) return;
    onUpload(files);
  };

  const handleDownload = async (attachment: CampaignMeetingAttachment, mediaUrl: string) => {
    setDownloadingAttachmentId(attachment.id);
    try {
      const response = await fetch(mediaUrl, { credentials: 'include' });
      if (!response.ok) {
        throw new Error('Download failed');
      }

      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = objectUrl;
      link.download = getAttachmentFileName(attachment.url);
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(objectUrl);
    } catch {
      toast.error('Unable to download attachment.');
    } finally {
      setDownloadingAttachmentId(null);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center gap-2 py-8 text-sm text-gray-500">
        <Loader2 className="h-4 w-4 animate-spin" />
        Loading attachments...
      </div>
    );
  }

  if (isError) {
    return (
      <div className="rounded-lg bg-red-50 px-4 py-8 text-center text-sm text-red-600">
        Unable to load attachments.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {canManage && (
        <label className="flex cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-gray-300 bg-gray-50 px-4 py-6 text-center transition-colors hover:border-primary hover:bg-primary/5">
          <input
            type="file"
            className="sr-only"
            accept={CAMPAIGN_MEDIA_ACCEPT}
            multiple
            onChange={handleFileChange}
            disabled={isUploading}
          />
          {isUploading ? (
            <Loader2 className="mb-2 h-5 w-5 animate-spin text-primary" />
          ) : (
            <Upload className="mb-2 h-5 w-5 text-primary" />
          )}
          <span className="text-sm font-medium text-gray-900">
            {isUploading ? 'Uploading attachments...' : 'Upload images or videos'}
          </span>
          <span className="mt-1 text-xs text-gray-500">Images up to 15MB. Videos up to 200MB.</span>
        </label>
      )}

      {attachments.length === 0 ? (
        <div className="rounded-lg bg-gray-50 px-4 py-8 text-center text-sm text-gray-500">
          No attachments yet.
        </div>
      ) : (
        <div className="max-h-[420px] overflow-y-auto pr-1">
          <div className="grid gap-3 sm:grid-cols-2">
            {attachments.map((attachment) => {
              const mediaUrl = getMeetingAttachmentMediaUrl(attachment.url);
              const isImage = attachment.mediaType === 'IMAGE';

              return (
                <div
                  key={attachment.id}
                  className="overflow-hidden rounded-lg border border-gray-100 bg-white shadow-sm"
                >
                  <button
                    type="button"
                    onClick={() => {
                      if (isImage) {
                        setPreviewImage({
                          url: mediaUrl,
                          fileName: getAttachmentFileName(attachment.url),
                        });
                        return;
                      }
                      window.open(mediaUrl, '_blank', 'noopener,noreferrer');
                    }}
                    className="flex aspect-video items-center justify-center bg-gray-100"
                    title="Open attachment"
                  >
                    {isImage ? (
                      <img
                        src={mediaUrl}
                        alt="Meeting attachment"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex flex-col items-center gap-2 text-gray-500">
                        <FileVideo className="h-8 w-8" />
                        <span className="text-xs font-medium">{attachment.mediaType}</span>
                      </div>
                    )}
                  </button>
                  <div className="flex items-center justify-between gap-2 p-3">
                    <Badge variant="secondary">{attachment.mediaType}</Badge>
                    <div className="flex gap-2">
                      <Button asChild size="icon" variant="outline" title="Open attachment">
                        <a href={mediaUrl} target="_blank" rel="noreferrer">
                          <ExternalLink className="h-4 w-4" />
                        </a>
                      </Button>
                      <Button
                        type="button"
                        size="icon"
                        variant="outline"
                        title="Download attachment"
                        disabled={downloadingAttachmentId === attachment.id}
                        onClick={() => handleDownload(attachment, mediaUrl)}
                      >
                        {downloadingAttachmentId === attachment.id ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Download className="h-4 w-4" />
                        )}
                      </Button>
                      {canManage && (
                        <Button
                          type="button"
                          size="icon"
                          variant="destructive"
                          title="Delete attachment"
                          disabled={deletingAttachmentId === attachment.id}
                          onClick={() => onDelete(attachment.id)}
                        >
                          {deletingAttachmentId === attachment.id ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Trash2 className="h-4 w-4" />
                          )}
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <Dialog
        isOpen={!!previewImage}
        onClose={() => setPreviewImage(null)}
        title={previewImage?.fileName || 'Attachment preview'}
        className="max-w-4xl"
      >
        {previewImage && (
          <div className="space-y-4">
            <div className="max-h-[75vh] overflow-auto rounded-lg bg-gray-950 p-2">
              <img
                src={previewImage.url}
                alt={previewImage.fileName}
                className="mx-auto max-h-[70vh] w-auto max-w-full object-contain"
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button asChild variant="outline">
                <a href={previewImage.url} target="_blank" rel="noreferrer">
                  <ExternalLink className="h-4 w-4" />
                  Open in new tab
                </a>
              </Button>
            </div>
          </div>
        )}
      </Dialog>
    </div>
  );
}

export function CampaignMeetings({
  campaignId,
  canManageMeetings,
  campaignName,
}: CampaignMeetingsProps) {
  const { i18n } = useTranslation(['campaign', 'common']);
  const currentLang = i18n.language;
  const location = useLocation();
  const [activeView, setActiveView] = useState<CampaignMeetingView>('upcoming');
  const [showAllMeetings, setShowAllMeetings] = useState(false);
  const [activeDetailTab, setActiveDetailTab] = useState<MeetingDetailTab>('overview');
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [selectedMeetingId, setSelectedMeetingId] = useState<number | null>(null);
  const [notesContent, setNotesContent] = useState('');
  const [createForm, setCreateForm] = useState(initialForm);
  const [editForm, setEditForm] = useState(initialForm);
  const [createSubmitted, setCreateSubmitted] = useState(false);
  const [editSubmitted, setEditSubmitted] = useState(false);
  const [createConflictError, setCreateConflictError] = useState<string | null>(null);
  const [editConflictError, setEditConflictError] = useState<string | null>(null);
  const [recipientMode, setRecipientMode] = useState<RecipientMode>('all');
  const [selectedRecipientIds, setSelectedRecipientIds] = useState<number[]>([]);
  const meetingsQuery = useCampaignMeetings(campaignId, activeView);
  const meetingDetailQuery = useCampaignMeeting(campaignId, selectedMeetingId, !!selectedMeetingId);
  const invitedMembersQuery = useCampaignMeetingInvitedMembers(
    campaignId,
    selectedMeetingId,
    activeDetailTab === 'invited',
  );
  const notesQuery = useCampaignMeetingNotes(
    campaignId,
    selectedMeetingId,
    activeDetailTab === 'notes',
  );
  const attachmentsQuery = useCampaignMeetingAttachments(
    campaignId,
    selectedMeetingId,
    activeDetailTab === 'attachments',
  );
  const webexStatus = useWebexStatus(canManageMeetings);
  const recipientsQuery = useCampaignMeetingRecipients(campaignId, isCreateOpen);
  const createMeeting = useCreateCampaignMeeting(campaignId);
  const updateMeeting = useUpdateCampaignMeeting(campaignId);
  const cancelMeeting = useCancelCampaignMeeting(campaignId);
  const updateNotes = useUpdateCampaignMeetingNotes(campaignId, selectedMeetingId ?? 0);
  const uploadAttachment = useUploadCampaignMeetingAttachment(campaignId, selectedMeetingId ?? 0);
  const deleteAttachment = useDeleteCampaignMeetingAttachment(campaignId, selectedMeetingId ?? 0);
  const connectWebex = useConnectWebex();

  const selectedMeeting = meetingDetailQuery.data;
  const recipients = recipientsQuery.data ?? [];
  const meetings = useMemo(() => meetingsQuery.data ?? [], [meetingsQuery.data]);
  const webexReturnTo = useMemo(() => {
    const searchParams = new URLSearchParams(location.search);
    searchParams.set('tab', 'meetings');
    const search = searchParams.toString();

    return `${location.pathname}${search ? `?${search}` : ''}${location.hash}`;
  }, [location.hash, location.pathname, location.search]);
  const visibleMeetings = showAllMeetings ? meetings : meetings.slice(0, 2);
  const hasMoreMeetings = meetings.length > 2;
  const isBusy = cancelMeeting.isPending || updateMeeting.isPending;
  const createFormErrors = useMemo(
    () => getMeetingFormErrors(createForm, createSubmitted),
    [createForm, createSubmitted],
  );
  const editFormErrors = useMemo(
    () => getMeetingFormErrors(editForm, editSubmitted),
    [editForm, editSubmitted],
  );

  const handleOpenDetail = (meetingId: number) => {
    setActiveDetailTab('overview');
    setSelectedMeetingId(meetingId);
    setIsDetailOpen(true);
  };

  const handleCloseDetail = () => {
    setIsDetailOpen(false);
    setIsEditOpen(false);
  };

  useEffect(() => {
    if (!isCreateOpen) return;
    setCreateForm(initialForm);
    setCreateSubmitted(false);
    setCreateConflictError(null);
    setRecipientMode('all');
    setSelectedRecipientIds([]);
  }, [isCreateOpen]);

  useEffect(() => {
    if (isDetailOpen || !selectedMeetingId) return;

    const timeoutId = window.setTimeout(() => {
      setSelectedMeetingId(null);
      setActiveDetailTab('overview');
    }, 200);

    return () => window.clearTimeout(timeoutId);
  }, [isDetailOpen, selectedMeetingId]);

  useEffect(() => {
    if (!notesQuery.data) return;
    setNotesContent(notesQuery.data.content ?? '');
  }, [notesQuery.data]);

  useEffect(() => {
    if (!selectedMeeting || !isEditOpen) return;
    setEditForm({
      title: selectedMeeting.title,
      description: selectedMeeting.description ?? '',
      startTime: toDateTimeInputValue(selectedMeeting.startTime),
      endTime: toDateTimeInputValue(selectedMeeting.endTime),
    });
    setEditSubmitted(false);
    setEditConflictError(null);
  }, [selectedMeeting, isEditOpen]);

  const handleCreateFormChange = (field: keyof MeetingForm, value: string) => {
    if (field === 'startTime' || field === 'endTime') {
      setCreateConflictError(null);
    }
    setCreateForm((current) => ({ ...current, [field]: value }));
  };

  const handleEditFormChange = (field: keyof MeetingForm, value: string) => {
    if (field === 'startTime' || field === 'endTime') {
      setEditConflictError(null);
    }
    setEditForm((current) => ({ ...current, [field]: value }));
  };

  const toggleRecipient = (userId: number, checked: boolean) => {
    setSelectedRecipientIds((current) =>
      checked ? [...current, userId] : current.filter((id) => id !== userId),
    );
  };

  const handleCreateSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setCreateSubmitted(true);
    if (!webexStatus.data?.connected) {
      toast.error(
        currentLang === 'vi'
          ? 'Vui lòng kết nối tài khoản Webex trước khi tạo cuộc họp.'
          : 'Please connect your Webex account before creating a meeting.',
      );
      return;
    }

    const validationError = getFirstMeetingFormError(getMeetingFormErrors(createForm, true));
    if (validationError) {
      toast.error(validationError);
      return;
    }
    if (recipientMode === 'selected' && selectedRecipientIds.length === 0) {
      toast.error(
        currentLang === 'vi'
          ? 'Vui lòng chọn ít nhất một thành viên.'
          : 'Select at least one member.',
      );
      return;
    }
    setCreateConflictError(null);

    try {
      await createMeeting.mutateAsync({
        title: createForm.title.trim(),
        description: createForm.description.trim() || null,
        startTime: toBackendLocalDateTime(createForm.startTime),
        endTime: toBackendLocalDateTime(createForm.endTime),
        notifyAll: recipientMode === 'all',
        recipientUserIds: recipientMode === 'all' ? [] : selectedRecipientIds,
      });
      setActiveView('upcoming');
      setCreateSubmitted(false);
      setIsCreateOpen(false);
    } catch (error) {
      if (isMeetingTimeConflictError(error)) {
        setCreateConflictError(MEETING_TIME_CONFLICT_MESSAGE);
      }
      return;
    }
  };

  const handleEditSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setEditSubmitted(true);
    if (!selectedMeeting?.canUpdate) return;

    const validationError = getFirstMeetingFormError(getMeetingFormErrors(editForm, true));
    if (validationError) {
      toast.error(validationError);
      return;
    }
    setEditConflictError(null);

    try {
      await updateMeeting.mutateAsync({
        meetingId: selectedMeeting.id,
        payload: {
          title: editForm.title.trim(),
          description: editForm.description.trim() || null,
          startTime: toBackendLocalDateTime(editForm.startTime),
          endTime: toBackendLocalDateTime(editForm.endTime),
        },
      });
      setEditSubmitted(false);
      setIsEditOpen(false);
    } catch (error) {
      if (isMeetingTimeConflictError(error)) {
        setEditConflictError(MEETING_TIME_CONFLICT_MESSAGE);
      }
      return;
    }
  };

  const handleCancel = async (meeting: CampaignMeeting) => {
    if (!window.confirm(currentLang === 'vi' ? 'Hủy cuộc họp này?' : 'Cancel this meeting?'))
      return;
    try {
      await cancelMeeting.mutateAsync(meeting.id);
    } catch {
      return;
    }
  };

  const handleCopyLink = async (meetingUrl: string) => {
    try {
      await navigator.clipboard.writeText(meetingUrl);
      toast.success(
        currentLang === 'vi' ? 'Đã sao chép liên kết cuộc họp.' : 'Meeting link copied.',
      );
    } catch {
      toast.error(
        currentLang === 'vi'
          ? 'Không thể sao chép liên kết cuộc họp.'
          : 'Unable to copy meeting link.',
      );
    }
  };

  const handleSaveNotes = async () => {
    if (!selectedMeetingId) return;
    try {
      await updateNotes.mutateAsync({ content: notesContent });
    } catch {
      return;
    }
  };

  const handleOpenCreateMeeting = () => {
    webexStatus.refetch();
    setIsCreateOpen(true);
  };

  const handleUploadAttachment = async (files: File[]) => {
    const invalidFile = files
      .map((file) => ({ file, error: validateAttachmentFile(file) }))
      .find(({ error }) => !!error);

    if (invalidFile?.error) {
      toast.error(`${invalidFile.file.name}: ${invalidFile.error}`);
      return;
    }

    try {
      await uploadAttachment.mutateAsync(files);
    } catch {
      return;
    }
  };

  const handleDeleteAttachment = async (attachmentId: number) => {
    if (
      !window.confirm(
        currentLang === 'vi' ? 'Xóa tập tin đính kèm này?' : 'Delete this attachment?',
      )
    )
      return;
    try {
      await deleteAttachment.mutateAsync(attachmentId);
    } catch {
      return;
    }
  };

  return (
    <div className="space-y-6">
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2 text-lg font-bold text-gray-900 font-display">
          <CalendarClock className="h-5 w-5 text-primary" />
          {currentLang === 'vi' ? 'Cuộc họp chiến dịch' : 'Campaign Meetings'}
        </div>
        {canManageMeetings && (
          <Button
            onClick={handleOpenCreateMeeting}
            size="sm"
            className="rounded-xl shadow-xs cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            {currentLang === 'vi' ? 'Tạo cuộc họp' : 'Create Meeting'}
          </Button>
        )}
      </div>

      <div className="sticky top-0 z-20 mb-4 flex overflow-x-auto rounded-lg bg-gray-100 p-1 text-sm font-medium shadow-sm">
        {[
          { label: currentLang === 'vi' ? 'Sắp diễn ra' : 'Upcoming', value: 'upcoming' },
          { label: currentLang === 'vi' ? 'Đang diễn ra' : 'In Progress', value: 'in-progress' },
          { label: currentLang === 'vi' ? 'Đã diễn ra' : 'Past', value: 'past' },
          { label: currentLang === 'vi' ? 'Tất cả' : 'All', value: 'all' },
        ].map((tab) => (
          <button
            key={tab.value}
            type="button"
            onClick={() => {
              setActiveView(tab.value as CampaignMeetingView);
              setShowAllMeetings(false);
            }}
            className={cn(
              'min-w-fit rounded-md px-3 py-2 transition-colors cursor-pointer',
              activeView === tab.value
                ? 'bg-white text-gray-900 shadow-sm'
                : 'text-gray-500 hover:text-gray-900',
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {meetingsQuery.isLoading ? (
        <div className="flex items-center gap-2 rounded-2xl bg-slate-50/50 px-4 py-4 text-xs text-gray-500">
          <Loader2 className="h-4 w-4 animate-spin" />
          {currentLang === 'vi' ? 'Đang tải danh sách cuộc họp...' : 'Loading meetings...'}
        </div>
      ) : meetings.length === 0 ? (
        <div className="rounded-2xl bg-slate-50/50 px-4 py-4 text-center text-xs font-semibold text-gray-400 border border-slate-100/30">
          {getEmptyMeetingsText(activeView)}
        </div>
      ) : (
        <div className="space-y-3">
          {visibleMeetings.map((meeting) => (
            <MeetingCard key={meeting.id} meeting={meeting} onView={handleOpenDetail} />
          ))}
          {hasMoreMeetings && (
            <div className="flex justify-center pt-1">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setShowAllMeetings((current) => !current)}
                className="cursor-pointer"
              >
                {showAllMeetings
                  ? currentLang === 'vi'
                    ? 'Thu gọn danh sách'
                    : 'Show fewer meetings'
                  : currentLang === 'vi'
                    ? 'Xem tất cả cuộc họp'
                    : 'View all meetings'}
              </Button>
            </div>
          )}
        </div>
      )}

      <Dialog
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        title={currentLang === 'vi' ? 'Tạo cuộc họp' : 'Create Meeting'}
        className="max-w-2xl"
      >
        <form onSubmit={handleCreateSubmit} className="space-y-4">
          {webexStatus.isLoading ? (
            <div className="flex items-center gap-2 rounded-lg border border-gray-200 bg-gray-50 px-3 py-3 text-sm text-gray-600">
              <Loader2 className="h-4 w-4 animate-spin" />
              {currentLang === 'vi'
                ? 'Đang kiểm tra kết nối Webex...'
                : 'Checking Webex connection...'}
            </div>
          ) : webexStatus.data?.connected ? (
            <div className="flex items-center gap-2 text-sm text-emerald-700">
              <CheckCircle2 className="h-4 w-4" />
              <span className="font-medium">{currentLang === 'vi' ? 'Chủ trì:' : 'Host:'}</span>
              <span className="truncate">{webexStatus.data.webexEmail}</span>
            </div>
          ) : (
            <div className="space-y-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-4 text-sm text-amber-950">
              <div className="space-y-2">
                <div className="font-semibold">
                  {currentLang === 'vi'
                    ? 'Kết nối Webex trước khi tạo cuộc họp'
                    : 'Connect Webex before creating meetings'}
                </div>
                <div>
                  {currentLang === 'vi'
                    ? 'mgmGives sử dụng tài khoản Webex đã kết nối của bạn làm chủ trì cho các cuộc họp được tạo.'
                    : 'mgmGives uses your connected Webex account as the host for meetings you create.'}
                </div>
                <div>
                  {currentLang === 'vi'
                    ? 'Nếu bạn đã có tài khoản Webex, hãy kết nối ngay. Nếu chưa có, vui lòng tạo tài khoản Webex miễn phí trước, sau đó quay lại đây để kết nối.'
                    : 'If you already have a Webex account, connect it now. If you do not have one yet, create a free Webex account first, then return here and connect it.'}
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  size="sm"
                  onClick={() => connectWebex.mutate({ returnTo: webexReturnTo })}
                  disabled={connectWebex.isPending}
                  className="cursor-pointer"
                >
                  {connectWebex.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                  {currentLang === 'vi' ? 'Kết nối Webex' : 'Connect Webex'}
                </Button>
                <Button
                  asChild
                  type="button"
                  size="sm"
                  variant="outline"
                  className="cursor-pointer"
                >
                  <a href={WEBEX_SIGNUP_URL} target="_blank" rel="noreferrer">
                    <ExternalLink className="h-4 w-4" />
                    {currentLang === 'vi' ? 'Tạo tài khoản Webex' : 'Create Webex account'}
                  </a>
                </Button>
              </div>
              <div className="text-xs text-amber-800">
                {currentLang === 'vi'
                  ? 'Sau khi đăng ký xong, hãy quay lại hộp thoại này và nhấn Kết nối Webex.'
                  : 'After signing up, come back to this modal and click Connect Webex.'}
              </div>
            </div>
          )}

          <fieldset
            disabled={webexStatus.isLoading || !webexStatus.data?.connected}
            className={cn(
              'space-y-4',
              (webexStatus.isLoading || !webexStatus.data?.connected) &&
                'pointer-events-none opacity-60',
            )}
          >
            <MeetingFormFields
              form={createForm}
              errors={createFormErrors}
              timeRangeError={createConflictError}
              onChange={handleCreateFormChange}
              currentLang={currentLang}
            />

            <div>
              <Label required>{currentLang === 'vi' ? 'Người nhận thông báo' : 'Recipients'}</Label>
              <div className="grid gap-2 sm:grid-cols-2">
                {(['all', 'selected'] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setRecipientMode(mode)}
                    className={cn(
                      'flex items-center gap-3 rounded-lg border px-3 py-3 text-left text-sm transition-colors cursor-pointer',
                      recipientMode === mode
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
                      {mode === 'all'
                        ? currentLang === 'vi'
                          ? 'Mời tất cả thành viên'
                          : 'Invite all campaign members'
                        : currentLang === 'vi'
                          ? 'Chọn thành viên cụ thể'
                          : 'Select specific members'}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {recipientMode === 'selected' && (
              <RecipientChecklist
                recipients={recipients}
                selectedIds={selectedRecipientIds}
                isLoading={recipientsQuery.isLoading}
                onToggle={toggleRecipient}
              />
            )}
          </fieldset>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsCreateOpen(false)}
              className="cursor-pointer"
            >
              {currentLang === 'vi' ? 'Đóng' : 'Close'}
            </Button>
            <Button
              type="submit"
              disabled={
                createMeeting.isPending ||
                webexStatus.isLoading ||
                !webexStatus.data?.connected ||
                !!getFirstMeetingFormError(createFormErrors)
              }
              className="cursor-pointer"
            >
              {createMeeting.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              {currentLang === 'vi' ? 'Tạo cuộc họp' : 'Create Meeting'}
            </Button>
          </div>
        </form>
      </Dialog>

      <Dialog
        isOpen={isDetailOpen}
        onClose={handleCloseDetail}
        title="Meeting Detail"
        className="max-w-2xl"
      >
        {meetingDetailQuery.isLoading || !selectedMeeting ? (
          <div className="flex items-center gap-2 py-8 text-sm text-gray-500">
            <Loader2 className="h-4 w-4 animate-spin" />
            Loading meeting...
          </div>
        ) : (
          <div className="space-y-4">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-lg font-semibold text-gray-900">{selectedMeeting.title}</h3>
                <Badge variant={getStatusBadgeVariant(selectedMeeting.displayStatus)}>
                  {formatStatus(selectedMeeting.displayStatus)}
                </Badge>
              </div>
              {selectedMeeting.description && (
                <p className="text-sm leading-6 text-gray-600">{selectedMeeting.description}</p>
              )}
            </div>

            <div className="flex overflow-x-auto rounded-lg bg-gray-100 p-1 text-sm font-medium">
              {detailTabs.map((tab) => (
                <button
                  key={tab.value}
                  type="button"
                  onClick={() => setActiveDetailTab(tab.value)}
                  className={cn(
                    'min-w-fit rounded-md px-3 py-2 transition-colors',
                    activeDetailTab === tab.value
                      ? 'bg-white text-gray-900 shadow-sm'
                      : 'text-gray-500 hover:text-gray-900',
                  )}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {activeDetailTab === 'overview' && (
              <div className="space-y-4">
                <MeetingDetailRows meeting={selectedMeeting} campaignName={campaignName} />

                <div className="flex flex-wrap justify-end gap-2">
                  {selectedMeeting.meetingUrl && (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => handleCopyLink(selectedMeeting.meetingUrl)}
                    >
                      <Copy className="h-4 w-4" />
                      Copy Link
                    </Button>
                  )}
                  {canJoinMeeting(selectedMeeting) && (
                    <Button asChild variant="outline">
                      <a href={selectedMeeting.meetingUrl} target="_blank" rel="noreferrer">
                        <LinkIcon className="h-4 w-4" />
                        Join Meeting
                      </a>
                    </Button>
                  )}
                  {selectedMeeting.canUpdate && (
                    <Button variant="outline" onClick={() => setIsEditOpen(true)} disabled={isBusy}>
                      <Pencil className="h-4 w-4" />
                      Edit Meeting
                    </Button>
                  )}
                  {selectedMeeting.canCancel && (
                    <Button
                      variant="destructive"
                      onClick={() => handleCancel(selectedMeeting)}
                      disabled={isBusy}
                    >
                      {cancelMeeting.isPending ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <XCircle className="h-4 w-4" />
                      )}
                      Cancel Meeting
                    </Button>
                  )}
                </div>
              </div>
            )}

            {activeDetailTab === 'invited' && (
              <InvitedMembersTab
                members={invitedMembersQuery.data ?? []}
                isLoading={invitedMembersQuery.isLoading}
              />
            )}

            {activeDetailTab === 'notes' && (
              <NotesTab
                notes={notesQuery.data}
                isLoading={notesQuery.isLoading}
                content={notesContent}
                onContentChange={setNotesContent}
                onSave={handleSaveNotes}
                isSaving={updateNotes.isPending}
                canEdit={!!notesQuery.data?.canEdit && !!selectedMeeting.canEditNotes}
              />
            )}

            {activeDetailTab === 'attachments' && (
              <AttachmentsTab
                attachments={attachmentsQuery.data ?? []}
                isLoading={attachmentsQuery.isLoading}
                isError={attachmentsQuery.isError}
                canManage={!!selectedMeeting.canManage}
                isUploading={uploadAttachment.isPending}
                deletingAttachmentId={deleteAttachment.variables}
                onUpload={handleUploadAttachment}
                onDelete={handleDeleteAttachment}
              />
            )}
          </div>
        )}
      </Dialog>

      <Dialog
        isOpen={isEditOpen}
        onClose={() => setIsEditOpen(false)}
        title="Edit Meeting"
        className="max-w-2xl"
      >
        <form onSubmit={handleEditSubmit} className="space-y-4">
          <MeetingFormFields
            form={editForm}
            errors={editFormErrors}
            timeRangeError={editConflictError}
            onChange={handleEditFormChange}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setIsEditOpen(false)}>
              Close
            </Button>
            <Button
              type="submit"
              disabled={updateMeeting.isPending || !!getFirstMeetingFormError(editFormErrors)}
            >
              {updateMeeting.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              Save Changes
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
