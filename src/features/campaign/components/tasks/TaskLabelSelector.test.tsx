import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { BoardLabel } from '../../types/campaignTask';
import { LabelSelector } from './TaskLabelSelector';

const labels: BoardLabel[] = [
  { id: 1, title: 'Urgent', color: '#E25C5F' },
  { id: 2, title: 'Backend', color: '#5988D6' },
];

const defaultProps = {
  selectedIds: [1],
  onChange: vi.fn(),
  boardLabels: labels,
  isColorblindMode: false,
  onUpdateBoardLabel: vi.fn(),
  onDeleteBoardLabel: vi.fn(async () => undefined),
  onCreateBoardLabel: vi.fn(async () => ({ id: 3, title: 'CV ready', color: '#4DA379' })),
};

describe('LabelSelector', () => {
  it('filters and adds a label without losing existing selections', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<LabelSelector {...defaultProps} onChange={onChange} />);

    await user.click(screen.getByTitle('Select labels'));
    await user.type(screen.getByPlaceholderText('Search labels...'), 'back');
    await user.click(screen.getByRole('checkbox', { name: 'Add label Backend' }));

    expect(onChange).toHaveBeenCalledWith([1, 2]);
  });

  it('creates and immediately selects a new label', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const onCreateBoardLabel = vi.fn(async () => ({
      id: 3,
      title: 'CV ready',
      color: '#4DA379',
    }));
    render(
      <LabelSelector
        {...defaultProps}
        onChange={onChange}
        onCreateBoardLabel={onCreateBoardLabel}
      />,
    );

    await user.click(screen.getByTitle('Select labels'));
    await user.click(screen.getByRole('button', { name: 'Create a new label' }));
    await user.type(screen.getByPlaceholderText('Enter label title...'), 'CV ready');
    await user.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() => {
      expect(onCreateBoardLabel).toHaveBeenCalledWith({ title: 'CV ready', color: '#4DA379' });
      expect(onChange).toHaveBeenCalledWith([1, 3]);
    });
  });

  it('edits an existing label', async () => {
    const user = userEvent.setup();
    const onUpdateBoardLabel = vi.fn();
    render(<LabelSelector {...defaultProps} onUpdateBoardLabel={onUpdateBoardLabel} />);

    await user.click(screen.getByTitle('Select labels'));
    await user.click(screen.getByRole('button', { name: 'Edit label Urgent' }));
    const titleInput = screen.getByPlaceholderText('Enter label title...');
    await user.clear(titleInput);
    await user.type(titleInput, 'Critical');
    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(onUpdateBoardLabel).toHaveBeenCalledWith({
      id: 1,
      title: 'Critical',
      color: '#E25C5F',
    });
  });

  it('dismisses the uncontrolled picker with Escape', async () => {
    const user = userEvent.setup();
    render(<LabelSelector {...defaultProps} />);

    await user.click(screen.getByTitle('Select labels'));
    expect(screen.getByText('Labels')).toBeInTheDocument();

    await user.keyboard('{Escape}');

    expect(screen.queryByText('Labels')).not.toBeInTheDocument();
  });

  it('delegates close behavior when open state is controlled', async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    render(<LabelSelector {...defaultProps} isOpen onOpenChange={onOpenChange} />);

    await user.click(screen.getByRole('button', { name: 'Close label selector' }));

    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});
