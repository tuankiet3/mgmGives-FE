import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { CampaignMeeting } from '../../types';
import { InvitedMembersTab, MeetingCard } from './MeetingSummary';

const meeting: CampaignMeeting = {
  id: 11,
  campaignId: 2,
  createdById: 3,
  createdByName: 'Ada Lovelace',
  webexMeetingId: 'webex-11',
  title: 'Campaign planning',
  description: 'Define the launch plan',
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
};

describe('MeetingCard', () => {
  it('renders a joinable meeting and delegates detail selection', async () => {
    const user = userEvent.setup();
    const onView = vi.fn();
    render(<MeetingCard meeting={meeting} onView={onView} />);

    expect(screen.getByRole('link', { name: 'Join' })).toHaveAttribute('href', meeting.meetingUrl);
    expect(screen.getByText('Campaign planning')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Detail' }));

    expect(onView).toHaveBeenCalledWith(11);
  });

  it('hides the join action for ended meetings', () => {
    render(<MeetingCard meeting={{ ...meeting, displayStatus: 'ENDED' }} onView={vi.fn()} />);

    expect(screen.queryByRole('link', { name: 'Join' })).not.toBeInTheDocument();
  });
});

describe('InvitedMembersTab', () => {
  it('renders loading, empty, and member states', () => {
    const { rerender } = render(<InvitedMembersTab members={[]} isLoading />);
    expect(screen.getByText('Loading invited members...')).toBeInTheDocument();

    rerender(<InvitedMembersTab members={[]} isLoading={false} />);
    expect(screen.getByText('No invited members found.')).toBeInTheDocument();

    rerender(
      <InvitedMembersTab
        isLoading={false}
        members={[
          {
            userId: 9,
            fullName: 'Grace Hopper',
            email: 'grace@example.test',
            roleInCampaign: 'CAMPAIGN_MEMBER',
          },
        ]}
      />,
    );
    expect(screen.getByText('GH')).toBeInTheDocument();
    expect(screen.getByText('CAMPAIGN MEMBER')).toBeInTheDocument();
  });
});
