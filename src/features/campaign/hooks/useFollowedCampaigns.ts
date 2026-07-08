import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  type GetFollowedCampaignsParams,
  getFollowedCampaigns,
  unfollowCampaign,
} from '../api/campaignApi';

export const followedCampaignsQueryKey = ['followed-campaigns'];

export function useFollowedCampaigns(params: GetFollowedCampaignsParams) {
  return useQuery({
    queryKey: [...followedCampaignsQueryKey, params],
    queryFn: () => getFollowedCampaigns(params),
    placeholderData: keepPreviousData,
  });
}

export function useUnfollowCampaign() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: unfollowCampaign,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: followedCampaignsQueryKey });
    },
  });
}
