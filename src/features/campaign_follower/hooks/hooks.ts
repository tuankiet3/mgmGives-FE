import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  type GetFollowedCampaignsParams,
  getFollowedCampaigns,
  unfollowCampaign,
} from '@/features/campaign_follower/api/api';

export const followedCampaignsQueryKey = ['followed-campaigns'];

export function useFollowedCampaigns(params: GetFollowedCampaignsParams) {
  return useQuery({
    queryKey: [...followedCampaignsQueryKey, params],
    queryFn: () => getFollowedCampaigns(params),
  });
}

export function useUnfollowCampaign() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: unfollowCampaign,
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: followedCampaignsQueryKey,
      });
    },
  });
}
