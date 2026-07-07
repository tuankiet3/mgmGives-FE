import type { FollowedCampaignResponse } from '@/features/campaign_follower/types/types';
import { apiClient } from '@/lib/apiClient';
import type { ApiResponse, PageResponse } from '@/shared/types';

export interface GetFollowedCampaignsParams {
  page?: number;
  size?: number;
}

export async function getFollowedCampaigns({
  page = 0,
  size = 10,
}: GetFollowedCampaignsParams): Promise<PageResponse<FollowedCampaignResponse>> {
  const response = await apiClient.get<ApiResponse<PageResponse<FollowedCampaignResponse>>>(
    'campaigns/followed',
    {
      params: {
        page,
        size,
      },
    },
  );

  return response.data.result;
}

export async function unfollowCampaign(campaignId: number): Promise<void> {
  await apiClient.delete(`campaigns/followed/${campaignId}`);
}
