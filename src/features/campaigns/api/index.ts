import type { PaginatedResponse, StandardApiResponse } from '@/features/donations/types/types.ts';
import apiClient from '@/lib/apiClient';

export interface Category {
  id: number;
  name: string;
  description?: string;
}

export interface Campaign {
  id: number;
  title: string;
  description: string;
  status: 'PENDING' | 'APPROVED' | 'IN_PROGRESS' | 'REJECTED' | 'COMPLETED';
  startDate: string;
  endDate: string;
  target: number; // in VND
  currentRaised: number; // in VND
  priority: 'LOW' | 'NORMAL' | 'HIGH' | 'URGENT';
  creatorId: number;
  creatorName: string;
  categories: Category[];
  createdAt: string;
  updatedAt: string;
}

export async function getCampaigns(params?: {
  status?: string;
  keyword?: string;
  page?: number;
  size?: number;
}): Promise<PaginatedResponse<Campaign>> {
  const response = await apiClient.get<PaginatedResponse<Campaign>>('/campaigns', {
    params,
  });
  return response.data;
}

export async function getCampaign(id: number): Promise<StandardApiResponse<Campaign>> {
  const response = await apiClient.get<StandardApiResponse<Campaign>>(`/campaigns/${id}`);
  return response.data;
}
