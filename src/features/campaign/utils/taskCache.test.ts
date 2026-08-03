import { describe, expect, it } from 'vitest';

import { buildTask, buildTaskInStatus } from '@/test/builders/task';

import {
  applyTaskChangedEvent,
  deduplicateTasks,
  getLatestTaskVersion,
  optimisticallyMoveTask,
  resolveTaskDropTarget,
  rollbackFailedTaskMove,
  syncTaskForView,
} from './taskCache';

describe('task cache reconciliation', () => {
  it('keeps the newest version while preserving task order', () => {
    const first = buildTask({ id: 1, title: 'Old', version: 1 });
    const second = buildTask({ id: 2, title: 'Second', version: 1 });
    const newest = buildTask({ id: 1, title: 'New', version: 3 });

    expect(deduplicateTasks([first, second, newest])).toEqual([newest, second]);
  });

  it('resolves a column drop without an explicit position', () => {
    const origin = buildTaskInStatus(1, 'TODO', 1);

    expect(resolveTaskDropTarget([origin], origin, 'DONE')).toEqual({ status: 'DONE' });
  });

  it('places a downward move after the target in the same column', () => {
    const origin = buildTaskInStatus(1, 'TODO', 1);
    const target = buildTaskInStatus(2, 'TODO', 4);

    expect(resolveTaskDropTarget([origin, target], origin, target.id)).toEqual({
      status: 'TODO',
      position: 5,
    });
  });

  it('places a cross-column move at the target position', () => {
    const origin = buildTaskInStatus(1, 'TODO', 1);
    const target = buildTaskInStatus(2, 'DONE', 4);

    expect(resolveTaskDropTarget([origin, target], origin, target.id)).toEqual({
      status: 'DONE',
      position: 4,
    });
  });

  it('returns null for an unknown drop target', () => {
    const origin = buildTaskInStatus(1, 'TODO', 1);

    expect(resolveTaskDropTarget([origin], origin, 'unknown')).toBeNull();
  });

  it('optimistically moves a task to the end of a column', () => {
    const origin = buildTaskInStatus(1, 'TODO', 1);
    const destination = buildTaskInStatus(2, 'DONE', 3);

    const result = optimisticallyMoveTask([origin, destination], origin.id, 'DONE');

    expect(result.find((task) => task.id === origin.id)).toMatchObject({
      status: 'DONE',
      position: 4,
    });
  });

  it('does not roll back over a newer websocket version', () => {
    const current = buildTask({ id: 1, version: 5, status: 'DONE' });
    const previous = buildTask({ id: 1, version: 3, status: 'TODO' });

    expect(rollbackFailedTaskMove([current], [previous], 1, 4)).toEqual([current]);
  });

  it('restores the previous cache when no newer update exists', () => {
    const current = buildTask({ id: 1, version: 4, status: 'DONE' });
    const previous = buildTask({ id: 1, version: 3, status: 'TODO' });

    expect(rollbackFailedTaskMove([current], [previous], 1, 4)).toEqual([previous]);
  });

  it('moves tasks between active and archived views', () => {
    const active = buildTask({ id: 1, isArchived: false });
    const archived = buildTask({ id: 1, isArchived: true, version: 2 });

    expect(syncTaskForView([active], archived, 'active')).toEqual([]);
    expect(syncTaskForView([], archived, 'archived')).toEqual([archived]);
  });

  it('removes permanently deleted tasks from the cache', () => {
    const task = buildTask({ id: 1 });

    const result = applyTaskChangedEvent(
      [task],
      {
        type: 'TASK_CHANGED',
        action: 'PERMANENTLY_DELETED',
        campaignId: task.campaignId,
        taskId: task.id,
        version: task.version + 1,
        task: null,
        updatedAt: task.updatedAt,
        updatedBy: 7,
      },
      'active',
    );

    expect(result).toEqual([]);
  });

  it('finds the newest task version across the ledger and caches', () => {
    const ledger = new Map([[1, 2]]);
    const firstCache = [buildTask({ id: 1, version: 4 })];
    const secondCache = [buildTask({ id: 1, version: 3 })];

    expect(getLatestTaskVersion(1, ledger, firstCache, secondCache)).toBe(4);
  });
});
