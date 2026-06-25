import { apiClient } from '@/lib/apiClient';
import { API_ENDPOINTS } from '@/shared/constants/api';
import type { ApiResponse } from '@/shared/types';
import type { CampaignPriority, CampaignRequest, CampaignResponse, CampaignStatus } from '../types';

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
  await apiClient.delete<ApiResponse<void>>(`${API_ENDPOINTS.CAMPAIGN.BASE}/${id}`);
};

export const getCampaigns = async (
  params?: GetCampaignsParams,
): Promise<PageResponse<CampaignResponse>> => {
  const response = await apiClient.get<ApiResponse<PageResponse<CampaignResponse>>>(
    API_ENDPOINTS.CAMPAIGN.BASE,
    { params },
  );
  return response.data.result;
};

export const getCampaignById = async (id: number): Promise<CampaignResponse> => {
  const response = await apiClient.get<ApiResponse<CampaignResponse>>(
    `${API_ENDPOINTS.CAMPAIGN.BASE}/${id}`,
  );
  return response.data.result;
};

export const campaignApi = {
  createCampaign,
  updateCampaign,
  deleteCampaign,
  getCampaigns,
  getCampaignById,
};
