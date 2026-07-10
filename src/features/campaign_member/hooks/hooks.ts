import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { unjoinCampaign } from '@/features/campaign/api';
import {
  type GetJoinedCampaignsParams,
  getJoinedCampaigns,
} from '@/features/campaign_member/api/api';

export const joinedCampaignsQueryKey = ['joined-campaigns'];

export function useJoinedCampaigns(params: GetJoinedCampaignsParams) {
  return useQuery({
    queryKey: [...joinedCampaignsQueryKey, params],
    queryFn: () => getJoinedCampaigns(params),
    placeholderData: keepPreviousData,
  });
}

export function useUnjoinCampaign() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (campaignId: number) => unjoinCampaign(campaignId),
    onSuccess: (_, campaignId) => {
      queryClient.invalidateQueries({ queryKey: joinedCampaignsQueryKey });
      queryClient.invalidateQueries({ queryKey: ['campaign', String(campaignId)] });
    },
  });
}
