import {
  keepPreviousData,
  type UseMutationOptions,
  type UseQueryOptions,
  useMutation,
  useQuery,
} from '@tanstack/react-query';
import { campaignApi, type GetCampaignsParams, type PageResponse } from '../api/campaignApi';
import type { CampaignRequest, CampaignResponse } from '../types';

export const useCampaignsQuery = (
  params?: GetCampaignsParams,
  options?: Omit<UseQueryOptions<PageResponse<CampaignResponse>, Error>, 'queryKey' | 'queryFn'>,
) => {
  return useQuery<PageResponse<CampaignResponse>, Error>({
    queryKey: ['campaigns', params],
    queryFn: async () => {
      const res = await campaignApi.getCampaigns(params);
      return res.result;
    },
    placeholderData: keepPreviousData,
    ...options,
  });
};

export const useCampaignQuery = (
  id: number,
  options?: Omit<UseQueryOptions<CampaignResponse, Error>, 'queryKey' | 'queryFn'>,
) => {
  return useQuery<CampaignResponse, Error>({
    queryKey: ['campaign', id],
    queryFn: () => campaignApi.getCampaignById(id),
    enabled: !!id,
    ...options,
  });
};

export const useCreateCampaignMutation = (
  options?: UseMutationOptions<CampaignResponse, Error, CampaignRequest>,
) => {
  return useMutation<CampaignResponse, Error, CampaignRequest>({
    mutationFn: (data: CampaignRequest) => campaignApi.createCampaign(data),
    ...options,
  });
};

export const useUpdateCampaignMutation = (
  options?: UseMutationOptions<CampaignResponse, Error, { id: number; data: CampaignRequest }>,
) => {
  return useMutation<CampaignResponse, Error, { id: number; data: CampaignRequest }>({
    mutationFn: ({ id, data }) => campaignApi.updateCampaign(id, data),
    ...options,
  });
};

export const useDeleteCampaignMutation = (options?: UseMutationOptions<void, Error, number>) => {
  return useMutation<void, Error, number>({
    mutationFn: (id: number) => campaignApi.deleteCampaign(id),
    ...options,
  });
};
