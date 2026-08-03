import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { TaskUser } from '../../types/campaignTask';
import { MemberSelector } from './TaskMemberSelector';

const members: TaskUser[] = [
  {
    id: 1,
    fullName: 'Alice Admin',
    email: 'alice@example.test',
    role: 'CAMPAIGN_ADMIN',
  },
  {
    id: 2,
    fullName: 'Bob Volunteer',
    email: 'bob@example.test',
    role: 'VOLUNTEER',
  },
  {
    id: 3,
    fullName: 'Carla Volunteer',
    email: 'carla@example.test',
    role: 'VOLUNTEER',
  },
];

describe('MemberSelector', () => {
  it('adds a filtered board member without losing existing selections', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<MemberSelector selectedIds={[1]} onChange={onChange} members={members} />);

    await user.click(screen.getByTitle('Select members'));
    await user.type(screen.getByPlaceholderText('Search members...'), 'bob');

    expect(screen.queryByText('Carla Volunteer')).not.toBeInTheDocument();
    await user.click(screen.getByRole('option', { name: /Bob Volunteer/ }));

    expect(onChange).toHaveBeenCalledWith([1, 2]);
  });

  it('removes a selected member from the avatar control', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<MemberSelector selectedIds={[1, 2]} onChange={onChange} members={members} />);

    await user.click(screen.getByTitle('Remove Alice Admin'));

    expect(onChange).toHaveBeenCalledWith([2]);
  });

  it('supports keyboard selection for board members', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<MemberSelector selectedIds={[]} onChange={onChange} members={members} />);

    await user.click(screen.getByTitle('Select members'));
    screen.getByRole('option', { name: /Carla Volunteer/ }).focus();
    await user.keyboard('{Enter}');

    expect(onChange).toHaveBeenCalledWith([3]);
  });

  it('dismisses the uncontrolled picker with Escape', async () => {
    const user = userEvent.setup();
    render(<MemberSelector selectedIds={[]} onChange={vi.fn()} members={members} />);

    await user.click(screen.getByTitle('Select members'));
    expect(screen.getByText('Members')).toBeInTheDocument();

    await user.keyboard('{Escape}');

    expect(screen.queryByText('Members')).not.toBeInTheDocument();
  });

  it('delegates close behavior when open state is controlled', async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    render(
      <MemberSelector
        selectedIds={[]}
        onChange={vi.fn()}
        members={members}
        isOpen
        onOpenChange={onOpenChange}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Close member selector' }));

    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});
