import type { JoinedCampaignResponse } from '@/features/campaign_member/types/types';
import { apiClient } from '@/lib/apiClient';
import type { ApiResponse, PageResponse } from '@/shared/types';

export interface GetJoinedCampaignsParams {
  page?: number;
  size?: number;
  keyword?: string;
  status?: string;
  priority?: string;
  categoryIds?: number[];
}

export async function getJoinedCampaigns({
  page = 0,
  size = 10,
  keyword,
  status,
  priority,
  categoryIds,
}: GetJoinedCampaignsParams): Promise<PageResponse<JoinedCampaignResponse>> {
  const response = await apiClient.get<ApiResponse<PageResponse<JoinedCampaignResponse>>>(
    'campaigns/joined',
    {
      params: {
        page,
        size,
        ...(keyword && keyword.trim() ? { keyword: keyword.trim() } : {}),
        ...(status && status !== 'ALL' ? { status } : {}),
        ...(priority && priority !== 'ALL' ? { priority } : {}),
        ...(categoryIds && categoryIds.length > 0 ? { categoryIds: categoryIds.join(',') } : {}),
      },
    },
  );
  return response.data.result;
}
