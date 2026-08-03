import { describe, expect, it } from 'vitest';

import { buildTask } from '@/test/builders/task';

import { getTaskDragPermissionState } from './taskDragPermissions';

describe('getTaskDragPermissionState', () => {
  it('allows a campaign admin to move a completed task', () => {
    const state = getTaskDragPermissionState({
      task: buildTask({ status: 'DONE' }),
      currentUserId: 99,
      isCampaignAdmin: true,
      dragDisabled: false,
      isPending: false,
    });

    expect(state).toEqual({
      hasDragPermission: true,
      canMoveFromStatus: true,
      canDrag: true,
    });
  });

  it('allows an assignee to move an active task', () => {
    const state = getTaskDragPermissionState({
      task: buildTask({ assignees: [{ id: 7, fullName: 'Volunteer', email: 'user@example.com' }] }),
      currentUserId: 7,
      isCampaignAdmin: false,
      dragDisabled: false,
      isPending: false,
    });

    expect(state.canDrag).toBe(true);
  });

  it('prevents a non-admin assignee from moving a completed task', () => {
    const state = getTaskDragPermissionState({
      task: buildTask({
        status: 'DONE',
        assignees: [{ id: 7, fullName: 'Volunteer', email: 'user@example.com' }],
      }),
      currentUserId: 7,
      isCampaignAdmin: false,
      dragDisabled: false,
      isPending: false,
    });

    expect(state.hasDragPermission).toBe(true);
    expect(state.canMoveFromStatus).toBe(false);
    expect(state.canDrag).toBe(false);
  });

  it.each([
    { dragDisabled: true, isPending: false },
    { dragDisabled: false, isPending: true },
  ])('prevents dragging while the board is locked or a move is pending', (flags) => {
    const state = getTaskDragPermissionState({
      task: buildTask(),
      currentUserId: 7,
      isCampaignAdmin: true,
      ...flags,
    });

    expect(state.canDrag).toBe(false);
  });

  it('denies users who are neither an admin nor an assignee', () => {
    const state = getTaskDragPermissionState({
      task: buildTask(),
      currentUserId: 7,
      isCampaignAdmin: false,
      dragDisabled: false,
      isPending: false,
    });

    expect(state.hasDragPermission).toBe(false);
    expect(state.canDrag).toBe(false);
  });
});
