import { describe, expect, it } from 'vitest';
import { buildTask, buildTaskInStatus } from '@/test/builders/task';
import {
  getColorblindStorageKey,
  groupVisibleTasksByStatus,
  isTaskUpdateConflict,
  sortColumnTasks,
} from './taskBoard';

describe('task-board sorting', () => {
  it('sorts by board position without mutating the source array', () => {
    const source = [buildTask({ id: 2, position: 2 }), buildTask({ id: 1, position: 1 })];

    expect(sortColumnTasks(source).map((task) => task.id)).toEqual([1, 2]);
    expect(source.map((task) => task.id)).toEqual([2, 1]);
  });

  it('uses the task id as a stable fallback for duplicate positions', () => {
    const source = [buildTask({ id: 2, position: 1 }), buildTask({ id: 1, position: 1 })];

    expect(sortColumnTasks(source).map((task) => task.id)).toEqual([1, 2]);
  });

  it('sorts earliest due dates first and leaves tasks without due dates last', () => {
    const source = [
      buildTask({ id: 1, dueDate: '', position: 1 }),
      buildTask({ id: 2, dueDate: '2026-08-20', position: 2 }),
      buildTask({ id: 3, dueDate: '2026-08-10', position: 3 }),
    ];

    expect(sortColumnTasks(source, { sortBy: 'date-newest' }).map((task) => task.id)).toEqual([
      3, 2, 1,
    ]);
  });

  it('sorts latest due dates first and leaves tasks without due dates last', () => {
    const source = [
      buildTask({ id: 1, dueDate: '', position: 1 }),
      buildTask({ id: 2, dueDate: '2026-08-10', position: 2 }),
      buildTask({ id: 3, dueDate: '2026-08-20', position: 3 }),
    ];

    expect(sortColumnTasks(source, { sortBy: 'date-oldest' }).map((task) => task.id)).toEqual([
      3, 2, 1,
    ]);
  });

  it('prioritizes a selected label and preserves board order within each group', () => {
    const source = [
      buildTask({ id: 1, labels: [], position: 1 }),
      buildTask({ id: 2, labels: [7], position: 3 }),
      buildTask({ id: 3, labels: [7], position: 2 }),
    ];

    expect(
      sortColumnTasks(source, { sortBy: 'label', priorityLabelId: 7 }).map((task) => task.id),
    ).toEqual([3, 2, 1]);
  });

  it('falls back to board order when label sorting has no selected label', () => {
    const source = [buildTask({ id: 2, position: 2 }), buildTask({ id: 1, position: 1 })];

    expect(sortColumnTasks(source, { sortBy: 'label' }).map((task) => task.id)).toEqual([1, 2]);
  });

  it('groups all visible tasks and applies each column sort independently', () => {
    const tasks = [
      buildTaskInStatus(1, 'TODO', 2),
      buildTaskInStatus(2, 'TODO', 1),
      buildTaskInStatus(3, 'DONE', 1),
    ];

    const grouped = groupVisibleTasksByStatus(tasks, ['TODO', 'IN_PROGRESS', 'DONE'], {});

    expect(grouped.TODO.map((task) => task.id)).toEqual([2, 1]);
    expect(grouped.IN_PROGRESS).toEqual([]);
    expect(grouped.DONE.map((task) => task.id)).toEqual([3]);
  });
});

describe('task-board utility guards', () => {
  it('scopes the accessibility preference by user and supports signed-out visitors', () => {
    expect(getColorblindStorageKey(42)).toBe('campaign-task-colorblind-mode:42');
    expect(getColorblindStorageKey()).toBe('campaign-task-colorblind-mode:anonymous');
  });

  it.each([
    { code: 5014 },
    { response: { status: 409 } },
    { response: { data: { code: 5014 } } },
  ])('recognizes supported optimistic-lock conflict shapes', (error) => {
    expect(isTaskUpdateConflict(error)).toBe(true);
  });

  it.each([
    null,
    undefined,
    'conflict',
    {},
    { code: 5000 },
    { response: { status: 400 } },
  ])('does not classify unrelated errors as update conflicts', (error) => {
    expect(isTaskUpdateConflict(error)).toBe(false);
  });
});
