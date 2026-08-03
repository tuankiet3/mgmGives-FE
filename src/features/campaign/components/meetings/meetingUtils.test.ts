import { describe, expect, it } from 'vitest';
import { CAMPAIGN_MEDIA_TYPE_ERROR } from '@/features/campaign/constants/media';
import type { CampaignMeeting } from '../../types';
import {
  canJoinMeeting,
  formatMeetingDate,
  formatMeetingLabel,
  getAttachmentFileName,
  getEmptyMeetingsText,
  getFirstMeetingFormError,
  getInvitedText,
  getMeetingAttachmentMediaUrl,
  getMeetingFormErrors,
  getMeetingStatusBadgeVariant,
  getMemberInitials,
  toBackendLocalDateTime,
  toDateTimeInputValue,
  validateMeetingAttachmentFile,
} from './meetingUtils';

const meeting = (overrides: Partial<CampaignMeeting> = {}): CampaignMeeting => ({
  id: 1,
  campaignId: 2,
  createdById: 3,
  createdByName: 'Ada Lovelace',
  webexMeetingId: 'webex-1',
  title: 'Planning',
  description: null,
  meetingUrl: 'https://meet.example.test/room',
  startTime: '2030-01-01T09:00:00',
  endTime: '2030-01-01T10:00:00',
  status: 'UPCOMING',
  notifyAll: true,
  invitedCount: 4,
  displayStatus: 'UPCOMING',
  canManage: true,
  canUpdate: true,
  canCancel: true,
  canEditNotes: true,
  createdAt: '2030-01-01T08:00:00',
  updatedAt: '2030-01-01T08:00:00',
  ...overrides,
});

const fileWithSize = (name: string, type: string, size: number) => {
  const file = new File([], name, { type });
  Object.defineProperty(file, 'size', { value: size });
  return file;
};

describe('meeting date and label utilities', () => {
  it('normalizes backend and input date-time values', () => {
    expect(toBackendLocalDateTime('2030-01-01T09:30')).toBe('2030-01-01T09:30:00');
    expect(toBackendLocalDateTime('2030-01-01T09:30:45')).toBe('2030-01-01T09:30:45');
    expect(toBackendLocalDateTime('')).toBe('');
    expect(toDateTimeInputValue('2030-01-01T09:30:45')).toBe('2030-01-01T09:30');
    expect(toDateTimeInputValue('')).toBe('');
  });

  it('formats labels, empty dates, and member initials', () => {
    expect(formatMeetingLabel('IN_PROGRESS')).toBe('IN PROGRESS');
    expect(formatMeetingLabel(null, 'Member')).toBe('Member');
    expect(formatMeetingDate('')).toBe('Not set');
    expect(getMemberInitials('  Ada   Lovelace Byron ')).toBe('AL');
  });
});

describe('meeting presentation utilities', () => {
  it('maps statuses and empty views to presentation text', () => {
    expect(getMeetingStatusBadgeVariant('UPCOMING')).toBe('default');
    expect(getMeetingStatusBadgeVariant('IN_PROGRESS')).toBe('success');
    expect(getMeetingStatusBadgeVariant('CANCELLED')).toBe('destructive');
    expect(getMeetingStatusBadgeVariant('EXPIRED')).toBe('warning');
    expect(getMeetingStatusBadgeVariant('UNKNOWN')).toBe('secondary');
    expect(getEmptyMeetingsText('in-progress')).toContain('in progress');
    expect(getEmptyMeetingsText('past')).toContain('past');
    expect(getEmptyMeetingsText('all')).toContain('created');
    expect(getEmptyMeetingsText('upcoming')).toContain('upcoming');
  });

  it('derives joinability and invitation summaries', () => {
    expect(canJoinMeeting(meeting())).toBe(true);
    expect(canJoinMeeting(meeting({ displayStatus: 'ENDED' }))).toBe(false);
    expect(canJoinMeeting(meeting({ meetingUrl: '' }))).toBe(false);
    expect(getInvitedText(meeting())).toBe('Invited: All members (4)');
    expect(getInvitedText(meeting({ notifyAll: false, invitedCount: 2 }))).toBe(
      'Invited: 2 selected',
    );
  });

  it('normalizes attachment URLs and file names', () => {
    expect(getMeetingAttachmentMediaUrl('https://cdn.example.test/image.png', '/api')).toBe(
      'https://cdn.example.test/image.png',
    );
    expect(getMeetingAttachmentMediaUrl('/api/media/image.png', '/api')).toBe(
      '/api/media/image.png',
    );
    expect(getMeetingAttachmentMediaUrl('/media/image.png', 'https://api.example.test/root')).toBe(
      'https://api.example.test/api/media/image.png',
    );
    expect(getMeetingAttachmentMediaUrl('/media/image.png', 'not a url')).toBe(
      '/api/media/image.png',
    );
    expect(getMeetingAttachmentMediaUrl('/media/image.png', '')).toBe('/api/media/image.png');
    expect(getAttachmentFileName('/media/image.png')).toBe('image.png');
    expect(getAttachmentFileName('')).toBe('meeting-attachment');
  });
});

describe('meeting validation utilities', () => {
  const now = new Date('2030-01-01T08:00:00').getTime();

  it('reports required and invalid form fields in display order', () => {
    const errors = getMeetingFormErrors(
      { title: ' ', description: '', startTime: '', endTime: '' },
      true,
      now,
    );

    expect(errors).toEqual({
      title: 'Title is required.',
      startTime: 'Start time is required.',
      endTime: 'End time is required.',
    });
    expect(getFirstMeetingFormError(errors)).toBe('Title is required.');
  });

  it('validates future order and minimum duration', () => {
    expect(
      getMeetingFormErrors(
        {
          title: 'Planning',
          description: '',
          startTime: '2030-01-01T07:00:00',
          endTime: '2030-01-01T07:30:00',
        },
        true,
        now,
      ).startTime,
    ).toBe('Start time must be in the future.');

    expect(
      getMeetingFormErrors(
        {
          title: 'Planning',
          description: '',
          startTime: '2030-01-01T09:00:00',
          endTime: '2030-01-01T08:59:00',
        },
        true,
        now,
      ).endTime,
    ).toBe('End time must be after start time.');

    expect(
      getMeetingFormErrors(
        {
          title: 'Planning',
          description: '',
          startTime: '2030-01-01T09:00:00',
          endTime: '2030-01-01T09:05:00',
        },
        true,
        now,
      ).endTime,
    ).toContain('at least 10 minutes');
  });

  it('accepts valid meeting forms and supported attachment limits', () => {
    expect(
      getMeetingFormErrors(
        {
          title: 'Planning',
          description: '',
          startTime: '2030-01-01T09:00:00',
          endTime: '2030-01-01T09:10:00',
        },
        true,
        now,
      ),
    ).toEqual({});
    expect(validateMeetingAttachmentFile(fileWithSize('photo.png', 'image/png', 15))).toBeNull();
    expect(validateMeetingAttachmentFile(fileWithSize('clip.mp4', 'video/mp4', 200))).toBeNull();
  });

  it('rejects unsupported and oversized attachments', () => {
    expect(validateMeetingAttachmentFile(fileWithSize('notes.pdf', 'application/pdf', 1))).toBe(
      CAMPAIGN_MEDIA_TYPE_ERROR,
    );
    expect(
      validateMeetingAttachmentFile(fileWithSize('photo.png', 'image/png', 15 * 1024 * 1024 + 1)),
    ).toBe('Images must be 15MB or smaller.');
    expect(
      validateMeetingAttachmentFile(fileWithSize('clip.mp4', 'video/mp4', 200 * 1024 * 1024 + 1)),
    ).toBe('Videos must be 200MB or smaller.');
  });
});
