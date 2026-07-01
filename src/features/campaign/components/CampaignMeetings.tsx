import {
  CalendarClock,
  CheckCircle2,
  Copy,
  Download,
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
import { toast } from 'sonner';
import { getMediaUrl } from '@/features/campaign/api';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { Checkbox } from '@/shared/components/ui/Checkbox';
import { Dialog } from '@/shared/components/ui/Dialog';
import { Input } from '@/shared/components/ui/Input';
import { Label } from '@/shared/components/ui/Label';
import { cn } from '@/shared/utils/cn';
import {
  useCampaignMeeting,
  useCampaignMeetingActivity,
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
  CampaignMeetingActivity,
  CampaignMeetingAttachment,
  CampaignMeetingNotes,
  CampaignMeetingRecipient,
  CampaignMeetingView,
} from '../types';

type RecipientMode = 'all' | 'selected';
type MeetingDetailTab = 'overview' | 'invited' | 'notes' | 'attachments' | 'activity';
type MeetingForm = {
  title: string;
  description: string;
  startTime: string;
  endTime: string;
};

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

const meetingTabs: Array<{ label: string; value: CampaignMeetingView }> = [
  { label: 'Upcoming', value: 'upcoming' },
  { label: 'Past', value: 'past' },
  { label: 'All', value: 'all' },
];

const detailTabs: Array<{ label: string; value: MeetingDetailTab }> = [
  { label: 'Overview', value: 'overview' },
  { label: 'Invited Members', value: 'invited' },
  { label: 'Notes', value: 'notes' },
  { label: 'Attachments', value: 'attachments' },
  { label: 'Activity', value: 'activity' },
];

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

const formatStatus = (status: string) => status.replaceAll('_', ' ');

const getStatusBadgeVariant = (status: string) => {
  switch (status) {
    case 'UPCOMING':
    case 'LIVE':
      return 'success';
    case 'CANCELLED':
      return 'warning';
    default:
      return 'secondary';
  }
};

const canJoinMeeting = (meeting: CampaignMeeting) =>
  !!meeting.meetingUrl && ['UPCOMING', 'LIVE'].includes(meeting.displayStatus);

const getInvitedText = (meeting: CampaignMeeting) =>
  meeting.notifyAll
    ? `Invited: All members (${meeting.invitedCount})`
    : `Invited: ${meeting.invitedCount} selected`;

const validateMeetingForm = (form: MeetingForm) => {
  if (!form.title.trim()) return 'Title is required.';
  if (!form.startTime) return 'Start time is required.';
  if (!form.endTime) return 'End time is required.';
  if (new Date(form.endTime).getTime() <= new Date(form.startTime).getTime()) {
    return 'End time must be after start time.';
  }
  return null;
};

const validateAttachmentFile = (file: File) => {
  const imageTypes = ['image/jpeg', 'image/png', 'image/webp'];
  const videoTypes = ['video/mp4', 'video/quicktime', 'video/x-msvideo', 'video/webm'];
  const isImage = imageTypes.includes(file.type);
  const isVideo = videoTypes.includes(file.type);

  if (!isImage && !isVideo) {
    return 'Only JPEG, PNG, WebP images and MP4, QuickTime, AVI, WebM videos are supported.';
  }

  if (isImage && file.size > 5 * 1024 * 1024) {
    return 'Images must be 5MB or smaller.';
  }

  if (isVideo && file.size > 50 * 1024 * 1024) {
    return 'Videos must be 50MB or smaller.';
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
                  {recipient.email} - {recipient.roleInCampaign.replaceAll('_', ' ')}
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
  onChange,
}: {
  form: MeetingForm;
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
        />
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
          />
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
          />
        </div>
      </div>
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
    <div className="rounded-xl border border-gray-100 bg-white p-4 shadow-sm transition-colors hover:border-gray-200 hover:bg-gray-50">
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
            {member.roleInCampaign.replaceAll('_', ' ')}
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
          <textarea
            value={content}
            onChange={(event) => onContentChange(event.target.value)}
            rows={7}
            className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 transition-colors placeholder:text-gray-400 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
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
        <div className="whitespace-pre-wrap rounded-lg bg-gray-50 p-4 text-sm leading-6 text-gray-700">
          {notes?.content}
        </div>
      )}
    </div>
  );
}

function ActivityTab({
  activities,
  isLoading,
}: {
  activities: CampaignMeetingActivity[];
  isLoading: boolean;
}) {
  if (isLoading) {
    return (
      <div className="flex items-center gap-2 py-8 text-sm text-gray-500">
        <Loader2 className="h-4 w-4 animate-spin" />
        Loading activity...
      </div>
    );
  }

  if (activities.length === 0) {
    return (
      <div className="rounded-lg bg-gray-50 px-4 py-8 text-center text-sm text-gray-500">
        No activity recorded yet.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {activities.map((activity) => (
        <div
          key={`${activity.type}-${activity.timestamp}-${activity.actorId ?? activity.actorName ?? activity.message}`}
          className="flex gap-3"
        >
          <div className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full bg-primary" />
          <div className="min-w-0">
            <div className="text-sm font-medium text-gray-900">{activity.message}</div>
            <div className="text-xs text-gray-500">
              {activity.actorName || 'System'} - {formatMeetingDate(activity.timestamp)}
            </div>
          </div>
        </div>
      ))}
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
  onUpload: (file: File) => void;
  onDelete: (attachmentId: number) => void;
}) {
  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    onUpload(file);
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
            accept="image/jpeg,image/png,image/webp,video/mp4,video/quicktime,video/x-msvideo,video/webm"
            onChange={handleFileChange}
            disabled={isUploading}
          />
          {isUploading ? (
            <Loader2 className="mb-2 h-5 w-5 animate-spin text-primary" />
          ) : (
            <Upload className="mb-2 h-5 w-5 text-primary" />
          )}
          <span className="text-sm font-medium text-gray-900">
            {isUploading ? 'Uploading attachment...' : 'Upload image or video'}
          </span>
          <span className="mt-1 text-xs text-gray-500">Images up to 5MB. Videos up to 50MB.</span>
        </label>
      )}

      {attachments.length === 0 ? (
        <div className="rounded-lg bg-gray-50 px-4 py-8 text-center text-sm text-gray-500">
          No attachments yet.
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {attachments.map((attachment) => {
            const mediaUrl = getMediaUrl(attachment.url.split('/').pop() || attachment.url);
            const isImage = attachment.mediaType === 'IMAGE';

            return (
              <div
                key={attachment.id}
                className="overflow-hidden rounded-lg border border-gray-100 bg-white shadow-sm"
              >
                <div className="flex aspect-video items-center justify-center bg-gray-100">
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
                </div>
                <div className="flex items-center justify-between gap-2 p-3">
                  <Badge variant="secondary">{attachment.mediaType}</Badge>
                  <div className="flex gap-2">
                    <Button asChild size="icon" variant="outline" title="Open attachment">
                      <a href={mediaUrl} target="_blank" rel="noreferrer">
                        <Download className="h-4 w-4" />
                      </a>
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
      )}
    </div>
  );
}

export function CampaignMeetings({
  campaignId,
  canManageMeetings,
  campaignName,
}: CampaignMeetingsProps) {
  const [activeView, setActiveView] = useState<CampaignMeetingView>('upcoming');
  const [showAllMeetings, setShowAllMeetings] = useState(false);
  const [activeDetailTab, setActiveDetailTab] = useState<MeetingDetailTab>('overview');
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [selectedMeetingId, setSelectedMeetingId] = useState<number | null>(null);
  const [notesContent, setNotesContent] = useState('');
  const [createForm, setCreateForm] = useState(initialForm);
  const [editForm, setEditForm] = useState(initialForm);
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
  const activityQuery = useCampaignMeetingActivity(
    campaignId,
    selectedMeetingId,
    activeDetailTab === 'activity',
  );
  const attachmentsQuery = useCampaignMeetingAttachments(
    campaignId,
    selectedMeetingId,
    activeDetailTab === 'attachments',
  );
  const recipientsQuery = useCampaignMeetingRecipients(campaignId, isCreateOpen);
  const createMeeting = useCreateCampaignMeeting(campaignId);
  const updateMeeting = useUpdateCampaignMeeting(campaignId);
  const cancelMeeting = useCancelCampaignMeeting(campaignId);
  const updateNotes = useUpdateCampaignMeetingNotes(campaignId, selectedMeetingId ?? 0);
  const uploadAttachment = useUploadCampaignMeetingAttachment(campaignId, selectedMeetingId ?? 0);
  const deleteAttachment = useDeleteCampaignMeetingAttachment(campaignId, selectedMeetingId ?? 0);

  const selectedMeeting = meetingDetailQuery.data;
  const recipients = recipientsQuery.data ?? [];
  const meetings = useMemo(() => meetingsQuery.data ?? [], [meetingsQuery.data]);
  const visibleMeetings = showAllMeetings ? meetings : meetings.slice(0, 2);
  const hasMoreMeetings = meetings.length > 2;
  const isBusy = cancelMeeting.isPending || updateMeeting.isPending;

  useEffect(() => {
    if (!isCreateOpen) return;
    setCreateForm(initialForm);
    setRecipientMode('all');
    setSelectedRecipientIds([]);
  }, [isCreateOpen]);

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
  }, [selectedMeeting, isEditOpen]);

  const toggleRecipient = (userId: number, checked: boolean) => {
    setSelectedRecipientIds((current) =>
      checked ? [...current, userId] : current.filter((id) => id !== userId),
    );
  };

  const handleCreateSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const validationError = validateMeetingForm(createForm);
    if (validationError) {
      toast.error(validationError);
      return;
    }
    if (recipientMode === 'selected' && selectedRecipientIds.length === 0) {
      toast.error('Select at least one recipient.');
      return;
    }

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
      setIsCreateOpen(false);
    } catch {
      return;
    }
  };

  const handleEditSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedMeeting?.canUpdate) return;

    const validationError = validateMeetingForm(editForm);
    if (validationError) {
      toast.error(validationError);
      return;
    }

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
      setIsEditOpen(false);
    } catch {
      return;
    }
  };

  const handleCancel = async (meeting: CampaignMeeting) => {
    if (!window.confirm('Cancel this meeting?')) return;
    try {
      await cancelMeeting.mutateAsync(meeting.id);
    } catch {
      return;
    }
  };

  const handleCopyLink = async (meetingUrl: string) => {
    try {
      await navigator.clipboard.writeText(meetingUrl);
      toast.success('Meeting link copied.');
    } catch {
      toast.error('Unable to copy meeting link.');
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

  const handleUploadAttachment = async (file: File) => {
    const validationError = validateAttachmentFile(file);
    if (validationError) {
      toast.error(validationError);
      return;
    }

    try {
      await uploadAttachment.mutateAsync(file);
    } catch {
      return;
    }
  };

  const handleDeleteAttachment = async (attachmentId: number) => {
    if (!window.confirm('Delete this attachment?')) return;
    try {
      await deleteAttachment.mutateAsync(attachmentId);
    } catch {
      return;
    }
  };

  return (
    <section className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="flex items-center gap-2 text-lg font-bold text-gray-900">
          <CalendarClock className="h-5 w-5 text-primary" />
          Meetings
        </h2>
        {canManageMeetings && (
          <Button onClick={() => setIsCreateOpen(true)} size="sm">
            <Plus className="h-4 w-4" />
            Create Meeting
          </Button>
        )}
      </div>

      <div className="mb-4 flex overflow-x-auto rounded-lg bg-gray-100 p-1 text-sm font-medium">
        {meetingTabs.map((tab) => (
          <button
            key={tab.value}
            type="button"
            onClick={() => {
              setActiveView(tab.value);
              setShowAllMeetings(false);
            }}
            className={cn(
              'min-w-fit rounded-md px-3 py-2 transition-colors',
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
        <div className="flex items-center gap-2 rounded-lg bg-gray-50 px-4 py-8 text-sm text-gray-500">
          <Loader2 className="h-4 w-4 animate-spin" />
          Loading meetings...
        </div>
      ) : meetings.length === 0 ? (
        <div className="rounded-lg bg-gray-50 px-4 py-8 text-center text-sm text-gray-500">
          No meetings found.
        </div>
      ) : (
        <div className="space-y-3">
          {visibleMeetings.map((meeting) => (
            <MeetingCard
              key={meeting.id}
              meeting={meeting}
              onView={(meetingId) => {
                setActiveDetailTab('overview');
                setSelectedMeetingId(meetingId);
              }}
            />
          ))}
          {hasMoreMeetings && (
            <div className="flex justify-center pt-1">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setShowAllMeetings((current) => !current)}
              >
                {showAllMeetings ? 'Show fewer meetings' : 'View all meetings'}
              </Button>
            </div>
          )}
        </div>
      )}

      <Dialog
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        title="Create Meeting"
        className="max-w-2xl"
      >
        <form onSubmit={handleCreateSubmit} className="space-y-4">
          <MeetingFormFields
            form={createForm}
            onChange={(field, value) =>
              setCreateForm((current) => ({ ...current, [field]: value }))
            }
          />

          <div>
            <Label required>Recipients</Label>
            <div className="grid gap-2 sm:grid-cols-2">
              {(['all', 'selected'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setRecipientMode(mode)}
                  className={cn(
                    'flex items-center gap-3 rounded-lg border px-3 py-3 text-left text-sm transition-colors',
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
                    {mode === 'all' ? 'Invite all campaign members' : 'Select specific members'}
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

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setIsCreateOpen(false)}>
              Close
            </Button>
            <Button type="submit" disabled={createMeeting.isPending}>
              {createMeeting.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              Create Meeting
            </Button>
          </div>
        </form>
      </Dialog>

      <Dialog
        isOpen={!!selectedMeetingId}
        onClose={() => {
          setSelectedMeetingId(null);
          setIsEditOpen(false);
        }}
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

            {activeDetailTab === 'activity' && (
              <ActivityTab
                activities={activityQuery.data ?? []}
                isLoading={activityQuery.isLoading}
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
            onChange={(field, value) => setEditForm((current) => ({ ...current, [field]: value }))}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setIsEditOpen(false)}>
              Close
            </Button>
            <Button type="submit" disabled={updateMeeting.isPending}>
              {updateMeeting.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              Save Changes
            </Button>
          </div>
        </form>
      </Dialog>
    </section>
  );
}
