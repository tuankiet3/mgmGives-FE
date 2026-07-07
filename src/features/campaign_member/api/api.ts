import type { JoinedCampaignResponse } from '@/features/campaign_member/types/types';
import { apiClient } from '@/lib/apiClient';
import type { ApiResponse, PageResponse } from '@/shared/types';

export interface GetJoinedCampaignsParams {
  page?: number;
  size?: number;
}

export async function getJoinedCampaigns({
  page = 0,
  size = 10,
}: GetJoinedCampaignsParams): Promise<PageResponse<JoinedCampaignResponse>> {
  const response = await apiClient.get<ApiResponse<PageResponse<JoinedCampaignResponse>>>(
    'campaigns/joined',
    { params: { page, size } },
  );
  return response.data.result;
}
