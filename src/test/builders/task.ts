import type { Task, TaskStatus } from '@/features/campaign/types/campaignTask';

export const buildTask = (overrides: Partial<Task> = {}): Task => ({
  id: 1,
  campaignId: 10,
  title: 'Prepare campaign materials',
  description: '',
  dueDate: '',
  position: 1,
  version: 1,
  labels: [],
  status: 'TODO',
  assignees: [],
  createdBy: null,
  attachments: [],
  isArchived: false,
  deletedAt: null,
  createdAt: '2026-08-01T00:00:00Z',
  updatedAt: '2026-08-01T00:00:00Z',
  ...overrides,
});

export const buildTaskInStatus = (
  id: number,
  status: TaskStatus,
  position: number,
  version = 1,
): Task => buildTask({ id, status, position, version });
