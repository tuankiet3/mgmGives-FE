import type { Category } from '@/features/category/types';

export type CampaignStatus =
  | 'DRAFT'
  | 'PENDING'
  | 'APPROVED'
  | 'IN_PROGRESS'
  | 'REJECTED'
  | 'COMPLETED';
export type CampaignPriority = 'LOW' | 'NORMAL' | 'HIGH' | 'URGENT';

export interface CampaignResponse {
  id: number;
  title: string;
  description: string | null;
  status: CampaignStatus;
  startDate: string | null;
  endDate: string | null;
  target: number | null;
  priority: CampaignPriority;
  acceptsMoney: boolean;
  acceptsGoods: boolean;
  rejectionReason: string | null;
  creatorId: number;
  creatorName: string;
  categories: Category[];
  createdAt: string;
  updatedAt: string;
}

export interface CampaignRequest {
  title: string;
  description?: string | null;
  categories?: number[] | null;
  acceptsMoney?: boolean;
  acceptsGoods?: boolean;
  target?: number | null;
  startDate?: string | null;
  endDate?: string | null;
  status?: CampaignStatus;
  priority?: CampaignPriority;
}
