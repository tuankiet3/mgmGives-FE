import { useQuery } from '@tanstack/react-query';
import { campaignApi } from '../api/campaignApi';
import { campaignQueryKeys } from '../constants/queryKeys';

export const useCampaignDetails = (id: string) => {
  return useQuery({
    queryKey: campaignQueryKeys.detail(id),
    queryFn: () => campaignApi.getCampaign(id),
    enabled: !!id,
    retry: false,
  });
};
