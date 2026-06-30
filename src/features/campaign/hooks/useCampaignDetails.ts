import { useQuery } from '@tanstack/react-query';
import { campaignApi } from '../api/campaignApi';

export const useCampaignDetails = (id: string) => {
  return useQuery({
    queryKey: ['campaign', id],
    queryFn: () => campaignApi.getCampaign(id),
    enabled: !!id,
    retry: false,
  });
};
