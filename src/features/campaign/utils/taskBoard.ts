import type { Task, TaskStatus } from '../types/campaignTask';

export type TaskSortOption = 'date-newest' | 'date-oldest' | 'label';

export interface ColumnSort {
  sortBy: TaskSortOption;
  priorityLabelId?: number;
}

export const getColorblindStorageKey = (userId?: number) =>
  `campaign-task-colorblind-mode:${userId ?? 'anonymous'}`;

export const sortColumnTasks = (tasks: Task[], sort?: ColumnSort): Task[] => {
  const byBoardPosition = (first: Task, second: Task) =>
    first.position - second.position || first.id - second.id;

  return [...tasks].sort((first, second) => {
    if (!sort) return byBoardPosition(first, second);

    if (sort.sortBy === 'date-newest') {
      const firstDueDate = first.dueDate
        ? new Date(first.dueDate).getTime()
        : Number.MAX_SAFE_INTEGER;
      const secondDueDate = second.dueDate
        ? new Date(second.dueDate).getTime()
        : Number.MAX_SAFE_INTEGER;
      return firstDueDate - secondDueDate || byBoardPosition(first, second);
    }

    if (sort.sortBy === 'date-oldest') {
      const firstDueDate = first.dueDate ? new Date(first.dueDate).getTime() : 0;
      const secondDueDate = second.dueDate ? new Date(second.dueDate).getTime() : 0;
      return secondDueDate - firstDueDate || byBoardPosition(first, second);
    }

    if (sort.sortBy === 'label' && sort.priorityLabelId) {
      const firstHasLabel = first.labels.includes(sort.priorityLabelId);
      const secondHasLabel = second.labels.includes(sort.priorityLabelId);
      return firstHasLabel === secondHasLabel
        ? byBoardPosition(first, second)
        : firstHasLabel
          ? -1
          : 1;
    }

    return byBoardPosition(first, second);
  });
};

export const groupVisibleTasksByStatus = (
  tasks: Task[],
  statuses: TaskStatus[],
  columnSorts: Partial<Record<TaskStatus, ColumnSort>>,
): Record<TaskStatus, Task[]> => {
  const groupedTasks = Object.fromEntries(
    statuses.map((status) => [
      status,
      sortColumnTasks(
        tasks.filter((task) => task.status === status),
        columnSorts[status],
      ),
    ]),
  );

  return groupedTasks as Record<TaskStatus, Task[]>;
};

export const isTaskUpdateConflict = (error: unknown): boolean => {
  if (!error || typeof error !== 'object') return false;

  const payload = error as {
    code?: number;
    response?: { status?: number; data?: { code?: number } };
  };

  return (
    payload.code === 5014 ||
    payload.response?.status === 409 ||
    payload.response?.data?.code === 5014
  );
};
