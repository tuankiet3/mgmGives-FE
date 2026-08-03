import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { Button } from './Button';

describe('Button', () => {
  it('forwards click interactions to its consumer', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();

    render(<Button onClick={onClick}>Save campaign</Button>);
    await user.click(screen.getByRole('button', { name: 'Save campaign' }));

    expect(onClick).toHaveBeenCalledOnce();
  });

  it('does not fire clicks while disabled', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();

    render(
      <Button disabled onClick={onClick}>
        Save campaign
      </Button>,
    );
    await user.click(screen.getByRole('button', { name: 'Save campaign' }));

    expect(onClick).not.toHaveBeenCalled();
  });
});
