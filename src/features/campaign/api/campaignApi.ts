import { apiClient } from '@/lib/apiClient';
import { API_ENDPOINTS } from '@/shared/constants/api';
import type { ApiResponse } from '@/shared/types';
import { getMediaUrl } from '@/shared/utils/media';
import type {
  CampaignMedia,
  CampaignMediaResponse,
  CampaignPriority,
  CampaignQueryParams,
  CampaignRequest,
  CampaignResponse,
  CampaignStatus,
} from '../types';

export interface PageResponse<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  size: number;
  number: number;
  empty: boolean;
}

export interface GetCampaignsParams {
  status?: CampaignStatus;
  priority?: CampaignPriority;
  categoryId?: number;
  userId?: number;
  keyword?: string;
  page?: number;
  size?: number;
  sort?: string;
}

export const createCampaign = async (payload: CampaignRequest): Promise<CampaignResponse> => {
  const response = await apiClient.post<ApiResponse<CampaignResponse>>(
    API_ENDPOINTS.CAMPAIGN.BASE,
    payload,
  );
  return response.data.result;
};

export const updateCampaign = async (
  id: number,
  payload: CampaignRequest,
): Promise<CampaignResponse> => {
  const response = await apiClient.put<ApiResponse<CampaignResponse>>(
    `${API_ENDPOINTS.CAMPAIGN.BASE}/${id}`,
    payload,
  );
  return response.data.result;
};

export const deleteCampaign = async (id: number): Promise<void> => {
  console.log('campaignApi.deleteCampaign called for ID:', id);
  const url = `${API_ENDPOINTS.CAMPAIGN.BASE}/${id}`;
  console.log('Sending DELETE request to:', url);
  await apiClient.delete<ApiResponse<void>>(url);
  console.log('apiClient.delete resolved successfully');
};

export const getCampaigns = async (
  params?: CampaignQueryParams,
): Promise<ApiResponse<PageResponse<CampaignResponse>>> => {
  const response = await apiClient.get<ApiResponse<PageResponse<CampaignResponse>>>(
    API_ENDPOINTS.CAMPAIGN.BASE,
    { params },
  );
  return response.data;
};

export const getCampaignById = async (id: number): Promise<CampaignResponse> => {
  const response = await apiClient.get<ApiResponse<CampaignResponse>>(
    `${API_ENDPOINTS.CAMPAIGN.BASE}/${id}`,
  );
  return response.data.result;
};

export const getCampaign = async (id: string | number): Promise<ApiResponse<CampaignResponse>> => {
  const response = await apiClient.get<ApiResponse<CampaignResponse>>(
    `${API_ENDPOINTS.CAMPAIGN.BASE}/${id}`,
  );
  return response.data;
};

export const getCampaignMedia = async (
  campaignId: number,
): Promise<ApiResponse<CampaignMediaResponse[]>> => {
  const response = await apiClient.get<ApiResponse<CampaignMediaResponse[]>>(
    `${API_ENDPOINTS.CAMPAIGN.MEDIA_CAMPAIGN}/${campaignId}`,
  );
  return response.data;
};

export const getCampaignCoverMedia = async (
  campaignId: number,
): Promise<ApiResponse<CampaignMediaResponse>> => {
  const response = await apiClient.get<ApiResponse<CampaignMediaResponse>>(
    `${API_ENDPOINTS.CAMPAIGN.MEDIA_COVER}/${campaignId}`,
  );
  return response.data;
};

export { getMediaUrl };

export const followCampaign = async (campaignId: number): Promise<void> => {
  await apiClient.post(`campaigns/followed/${campaignId}`);
};

export const unfollowCampaign = async (campaignId: number): Promise<void> => {
  await apiClient.delete(`campaigns/followed/${campaignId}`);
};

export const joinCampaign = async (campaignId: number): Promise<void> => {
  await apiClient.post(`${API_ENDPOINTS.CAMPAIGN.BASE}/${campaignId}/members`);
};

export const unjoinCampaign = async (campaignId: number): Promise<void> => {
  await apiClient.delete(`${API_ENDPOINTS.CAMPAIGN.BASE}/${campaignId}/members`);
};

export const uploadCampaignMedia = async (
  campaignId: number,
  file: File,
  isCover = false,
): Promise<CampaignMedia> => {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('campaignId', campaignId.toString());
  formData.append('isCover', isCover.toString());
  const response = await apiClient.post<ApiResponse<CampaignMedia>>(
    'media/upload/campaign',
    formData,
    {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    },
  );
  return response.data.result;
};

export const deleteCampaignMedia = async (mediaId: number): Promise<void> => {
  await apiClient.delete<ApiResponse<void>>(`media/${mediaId}/campaign`);
};

export const campaignApi = {
  createCampaign,
  updateCampaign,
  deleteCampaign,
  getCampaigns,
  getCampaignById,
  getCampaign,
  getCampaignMedia,
  getCampaignCoverMedia,
  getMediaUrl,
  followCampaign,
  unfollowCampaign,
  joinCampaign,
  unjoinCampaign,
  uploadCampaignMedia,
  deleteCampaignMedia,
};
