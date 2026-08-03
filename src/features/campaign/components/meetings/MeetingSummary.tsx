import { Eye, Link as LinkIcon, Loader2 } from 'lucide-react';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import type { CampaignMeeting, CampaignMeetingRecipient } from '../../types';
import {
  canJoinMeeting,
  formatMeetingDate,
  formatMeetingLabel,
  getInvitedText,
  getMeetingStatusBadgeVariant,
  getMemberInitials,
} from './meetingUtils';

export function MeetingCard({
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
            <Badge variant={getMeetingStatusBadgeVariant(meeting.displayStatus)}>
              {formatMeetingLabel(meeting.displayStatus)}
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

export function MeetingDetailRows({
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

export function InvitedMembersTab({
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
            {getMemberInitials(member.fullName) || '?'}
          </div>
          <div className="min-w-0">
            <div className="truncate text-sm font-semibold text-gray-900">{member.fullName}</div>
            <div className="truncate text-xs text-gray-500">{member.email}</div>
          </div>
          <Badge variant="secondary" className="ml-auto">
            {formatMeetingLabel(member.roleInCampaign, 'Member')}
          </Badge>
        </div>
      ))}
    </div>
  );
}
