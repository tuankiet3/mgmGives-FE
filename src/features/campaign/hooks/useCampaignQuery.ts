import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { getCampaignCoverMedia, getCampaignMedia, getCampaigns } from '../api';
import type {
  Campaign,
  CampaignMediaResponse,
  CampaignQueryParams,
  CampaignResponse,
} from '../types';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080/api';

export const mapCampaignResponseToCampaign = (res: CampaignResponse): Campaign => {
  return {
    id: String(res.id),
    title: res.title || '',
    description: res.description || '',
    coverImage: (() => {
      const coverMedia = res.medias?.find((m) => m.isCover);
      const fileName = coverMedia?.url || res.coverImageUrl;
      return fileName ? `${API_URL}/media/${fileName}` : '';
    })(),
    categories: res.categories,
    target: res.target ?? 0,
    currentRaised: res.currentRaised ?? 0,
    status: res.status || 'APPROVED',
    priority: res.priority,
    createdAt: res.createdAt,
    endDate: res.endDate ?? res.dueDate ?? new Date().toISOString(),
    donorsCount: res.donorsCount ?? 0,
    volunteersCount: res.volunteersCount ?? 0,
    creatorId: res.creatorId,
  };
};

export const useCampaignQuery = (params?: CampaignQueryParams) => {
  return useQuery({
    queryKey: ['campaigns', params],
    queryFn: async () => {
      const response = await getCampaigns(params);
      if (response.success && response.result) {
        const mappedContent = response.result.content.map(mapCampaignResponseToCampaign);
        return {
          ...response.result,
          content: mappedContent,
        };
      }
      throw new Error(response.message || 'Failed to fetch campaigns');
    },
    placeholderData: keepPreviousData,
  });
};

export const useCampaignMedia = (campaignId: number, enabled = true) => {
  return useQuery<CampaignMediaResponse[], Error>({
    queryKey: ['campaign-media', campaignId],
    queryFn: async () => {
      const response = await getCampaignMedia(campaignId);
      if (response.success && response.result) {
        return response.result;
      }
      throw new Error(response.message || 'Failed to fetch campaign media');
    },
    enabled: !!campaignId && enabled,
  });
};

export const useCampaignCoverMedia = (campaignId: number, enabled = true) => {
  return useQuery<CampaignMediaResponse, Error>({
    queryKey: ['campaign-cover-media', campaignId],
    queryFn: async () => {
      const response = await getCampaignCoverMedia(campaignId);
      if (response.success && response.result) {
        return response.result;
      }
      throw new Error(response.message || 'Failed to fetch campaign cover media');
    },
    enabled: !!campaignId && enabled,
  });
};
