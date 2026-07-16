import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  createCampaignTask,
  getCampaignTaskLabels,
  getCampaignTasks,
  getTaskAssignableMembers,
  updateCampaignTask,
} from '../api/campaignTaskApi';
import { campaignTaskQueryKeys } from '../constants/taskQueryKeys';
import type { CreateCampaignTaskRequest, Task, TaskStatus, TaskView } from '../types/campaignTask';

export const useCampaignTasks = (campaignId: number, view: TaskView, enabled = true) =>
  useQuery({
    queryKey: campaignTaskQueryKeys.list(campaignId, view),
    queryFn: () => getCampaignTasks(campaignId, view),
    enabled: enabled && campaignId > 0,
  });

export const useCampaignTaskLabels = (campaignId: number, enabled = true) =>
  useQuery({
    queryKey: campaignTaskQueryKeys.labels(campaignId),
    queryFn: () => getCampaignTaskLabels(campaignId),
    enabled: enabled && campaignId > 0,
  });

export const useTaskAssignableMembers = (campaignId: number, enabled = true) =>
  useQuery({
    queryKey: campaignTaskQueryKeys.members(campaignId),
    queryFn: () => getTaskAssignableMembers(campaignId),
    enabled: enabled && campaignId > 0,
  });

export const useCreateCampaignTask = (campaignId: number) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (request: CreateCampaignTaskRequest) => createCampaignTask(campaignId, request),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: campaignTaskQueryKeys.campaign(campaignId) }),
  });
};

export const useTaskStatusMutation = (campaignId: number, view: TaskView) => {
  const queryClient = useQueryClient();
  const queryKey = campaignTaskQueryKeys.list(campaignId, view);
  return useMutation({
    mutationFn: ({
      taskId,
      status,
      version,
    }: {
      taskId: number;
      status: TaskStatus;
      version: number;
    }) => updateCampaignTask(taskId, { status, version }),
    onMutate: ({ taskId, status }) => {
      void queryClient.cancelQueries({ queryKey });
      const previous = queryClient.getQueryData<Task[]>(queryKey);
      queryClient.setQueryData<Task[]>(queryKey, (tasks = []) => {
        const movedTask = tasks.find((task) => task.id === taskId);
        if (!movedTask) return tasks;
        return [...tasks.filter((task) => task.id !== taskId), { ...movedTask, status }];
      });
      return { previous };
    },
    onSuccess: (updatedTask) => {
      queryClient.setQueryData<Task[]>(queryKey, (tasks = []) =>
        tasks.map((task) => (task.id === updatedTask.id ? updatedTask : task)),
      );
    },
    onError: (_error, _variables, context) => queryClient.setQueryData(queryKey, context?.previous),
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: campaignTaskQueryKeys.campaign(campaignId) }),
  });
};
