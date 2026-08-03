import {
  CAMPAIGN_IMAGE_TYPES,
  CAMPAIGN_MEDIA_TYPE_ERROR,
  CAMPAIGN_VIDEO_TYPES,
} from '@/features/campaign/constants/media';
import { API_URL } from '@/shared/env';
import type { CampaignMeeting, CampaignMeetingView } from '../../types';

export type RecipientMode = 'all' | 'selected';
export type MeetingDetailTab = 'overview' | 'invited' | 'notes' | 'attachments';

export type MeetingForm = {
  title: string;
  description: string;
  startTime: string;
  endTime: string;
};

export type MeetingFormErrors = Partial<Record<keyof MeetingForm, string>>;

export const INITIAL_MEETING_FORM: MeetingForm = {
  title: '',
  description: '',
  startTime: '',
  endTime: '',
};

export const MEETING_TABS: Array<{ label: string; value: CampaignMeetingView }> = [
  { label: 'Upcoming', value: 'upcoming' },
  { label: 'In Progress', value: 'in-progress' },
  { label: 'Past', value: 'past' },
  { label: 'All', value: 'all' },
];

export const MEETING_DETAIL_TABS: Array<{ label: string; value: MeetingDetailTab }> = [
  { label: 'Overview', value: 'overview' },
  { label: 'Invited Members', value: 'invited' },
  { label: 'Notes', value: 'notes' },
  { label: 'Attachments', value: 'attachments' },
];

export const WEBEX_SIGNUP_URL = 'https://signup.webex.com/sign-up';
export const MIN_MEETING_DURATION_MINUTES = 10;

export const toBackendLocalDateTime = (value: string) => {
  if (!value) return value;
  return value.length === 16 ? `${value}:00` : value;
};

export const toDateTimeInputValue = (value: string) => {
  if (!value) return '';
  return value.slice(0, 16);
};

export const formatMeetingDate = (value: string) => {
  if (!value) return 'Not set';
  return new Date(value).toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const formatMeetingLabel = (value?: string | null, fallback = 'Unknown') =>
  value ? value.replaceAll('_', ' ') : fallback;

export const getMeetingStatusBadgeVariant = (status: string) => {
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

export const canJoinMeeting = (meeting: CampaignMeeting) =>
  !!meeting.meetingUrl && ['UPCOMING', 'LIVE', 'IN_PROGRESS'].includes(meeting.displayStatus);

export const getInvitedText = (meeting: CampaignMeeting) =>
  meeting.notifyAll
    ? `Invited: All members (${meeting.invitedCount})`
    : `Invited: ${meeting.invitedCount} selected`;

export const getEmptyMeetingsText = (view: CampaignMeetingView) => {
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

export const getMeetingAttachmentMediaUrl = (url: string, apiUrl = API_URL) => {
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('blob:')) {
    return url;
  }

  const mediaPath = url
    .replace(/^\/+/, '')
    .replace(/^api\/media\//, '')
    .replace(/^media\//, '');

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

export const getAttachmentFileName = (url: string) => url.split('/').pop() || 'meeting-attachment';

export const getMeetingFormErrors = (
  form: MeetingForm,
  showRequired = false,
  now = Date.now(),
): MeetingFormErrors => {
  const errors: MeetingFormErrors = {};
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

export const getFirstMeetingFormError = (errors: MeetingFormErrors) =>
  errors.title || errors.startTime || errors.endTime || null;

export const validateMeetingAttachmentFile = (file: File) => {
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

export const getMemberInitials = (name: string) =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');
