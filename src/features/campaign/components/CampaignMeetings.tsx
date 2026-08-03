import {
  CalendarClock,
  CheckCircle2,
  Copy,
  ExternalLink,
  Link as LinkIcon,
  Loader2,
  Pencil,
  Plus,
  XCircle,
} from 'lucide-react';
import { type FormEvent, useEffect, useMemo, useState } from 'react';
import { useLocation } from 'react-router';
import { toast } from 'sonner';
import { useConnectWebex, useWebexStatus } from '@/features/integrations/useWebexIntegration.ts';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { Dialog } from '@/shared/components/ui/Dialog';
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
import type { CampaignMeeting, CampaignMeetingView } from '../types';
import { MeetingAttachmentsTab } from './meetings/MeetingAttachmentsTab';
import {
  MeetingFormFields,
  MeetingRecipientModePicker,
  RecipientChecklist,
} from './meetings/MeetingFormFields';
import { MeetingNotesTab } from './meetings/MeetingNotesTab';
import { InvitedMembersTab, MeetingCard, MeetingDetailRows } from './meetings/MeetingSummary';
import {
  canJoinMeeting,
  formatMeetingLabel,
  getEmptyMeetingsText,
  getFirstMeetingFormError,
  getMeetingFormErrors,
  getMeetingStatusBadgeVariant,
  INITIAL_MEETING_FORM,
  MEETING_DETAIL_TABS,
  MEETING_TABS,
  type MeetingDetailTab,
  type MeetingForm,
  type RecipientMode,
  toBackendLocalDateTime,
  toDateTimeInputValue,
  validateMeetingAttachmentFile,
  WEBEX_SIGNUP_URL,
} from './meetings/meetingUtils';

interface CampaignMeetingsProps {
  campaignId: number;
  canManageMeetings: boolean;
  campaignName?: string;
}

export function CampaignMeetings({
  campaignId,
  canManageMeetings,
  campaignName,
}: CampaignMeetingsProps) {
  const location = useLocation();
  const [activeView, setActiveView] = useState<CampaignMeetingView>('upcoming');
  const [showAllMeetings, setShowAllMeetings] = useState(false);
  const [activeDetailTab, setActiveDetailTab] = useState<MeetingDetailTab>('overview');
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [selectedMeetingId, setSelectedMeetingId] = useState<number | null>(null);
  const [notesContent, setNotesContent] = useState('');
  const [createForm, setCreateForm] = useState(INITIAL_MEETING_FORM);
  const [editForm, setEditForm] = useState(INITIAL_MEETING_FORM);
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
    setCreateForm(INITIAL_MEETING_FORM);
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
      toast.error('Please connect your Webex account before creating a meeting.');
      return;
    }

    const validationError = getFirstMeetingFormError(getMeetingFormErrors(createForm, true));
    if (validationError) {
      toast.error(validationError);
      return;
    }
    if (recipientMode === 'selected' && selectedRecipientIds.length === 0) {
      toast.error('Select at least one recipient.');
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

  const handleOpenCreateMeeting = () => {
    webexStatus.refetch();
    setIsCreateOpen(true);
  };

  const handleUploadAttachment = async (files: File[]) => {
    const invalidFile = files
      .map((file) => ({ file, error: validateMeetingAttachmentFile(file) }))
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
    if (!window.confirm('Delete this attachment?')) return;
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
          Campaign Meetings
        </div>
        {canManageMeetings && (
          <Button onClick={handleOpenCreateMeeting} size="sm" className="rounded-xl shadow-xs">
            <Plus className="h-4 w-4" />
            Create Meeting
          </Button>
        )}
      </div>

      <div className="sticky top-0 z-20 mb-4 flex overflow-x-auto rounded-lg bg-gray-100 p-1 text-sm font-medium shadow-sm">
        {MEETING_TABS.map((tab) => (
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
        <div className="flex items-center gap-2 rounded-2xl bg-slate-50/50 px-4 py-4 text-xs text-gray-500">
          <Loader2 className="h-4 w-4 animate-spin" />
          Loading meetings...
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
          {webexStatus.isLoading ? (
            <div className="flex items-center gap-2 rounded-lg border border-gray-200 bg-gray-50 px-3 py-3 text-sm text-gray-600">
              <Loader2 className="h-4 w-4 animate-spin" />
              Checking Webex connection...
            </div>
          ) : webexStatus.data?.connected ? (
            <div className="flex items-center gap-2 text-sm text-emerald-700">
              <CheckCircle2 className="h-4 w-4" />
              <span className="font-medium">Host:</span>
              <span className="truncate">{webexStatus.data.webexEmail}</span>
            </div>
          ) : (
            <div className="space-y-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-4 text-sm text-amber-950">
              <div className="space-y-2">
                <div className="font-semibold">Connect Webex before creating meetings</div>
                <div>
                  mgmGives uses your connected Webex account as the host for meetings you create.
                </div>
                <div>
                  If you already have a Webex account, connect it now. If you do not have one yet,
                  create a free Webex account first, then return here and connect it.
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  size="sm"
                  onClick={() => connectWebex.mutate({ returnTo: webexReturnTo })}
                  disabled={connectWebex.isPending}
                >
                  {connectWebex.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                  Connect Webex
                </Button>
                <Button asChild type="button" size="sm" variant="outline">
                  <a href={WEBEX_SIGNUP_URL} target="_blank" rel="noreferrer">
                    <ExternalLink className="h-4 w-4" />
                    Create Webex account
                  </a>
                </Button>
              </div>
              <div className="text-xs text-amber-800">
                After signing up, come back to this modal and click Connect Webex.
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
            />

            <MeetingRecipientModePicker value={recipientMode} onChange={setRecipientMode} />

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
            <Button type="button" variant="outline" onClick={() => setIsCreateOpen(false)}>
              Close
            </Button>
            <Button
              type="submit"
              disabled={
                createMeeting.isPending ||
                webexStatus.isLoading ||
                !webexStatus.data?.connected ||
                !!getFirstMeetingFormError(createFormErrors)
              }
            >
              {createMeeting.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              Create Meeting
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
                <Badge variant={getMeetingStatusBadgeVariant(selectedMeeting.displayStatus)}>
                  {formatMeetingLabel(selectedMeeting.displayStatus)}
                </Badge>
              </div>
              {selectedMeeting.description && (
                <p className="text-sm leading-6 text-gray-600">{selectedMeeting.description}</p>
              )}
            </div>

            <div className="flex overflow-x-auto rounded-lg bg-gray-100 p-1 text-sm font-medium">
              {MEETING_DETAIL_TABS.map((tab) => (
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
              <MeetingNotesTab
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
              <MeetingAttachmentsTab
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
