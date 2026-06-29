import type { Category } from '@/features/category';

export type CampaignStatus =
  | 'DRAFT'
  | 'PENDING'
  | 'APPROVED'
  | 'IN_PROGRESS'
  | 'REJECTED'
  | 'COMPLETED';

export interface Campaign {
  id: string;
  title: string;
  description: string;
  coverImage: string;
  category: string;
  goalAmount: number;
  raisedAmount: number;
  currentRaised?: number;
  status: CampaignStatus;
  priority?: CampaignPriority;
  createdAt: string;
  endDate: string;
  donorsCount: number;
}

export type CampaignPriority = 'LOW' | 'NORMAL' | 'HIGH' | 'URGENT';

export interface CampaignMedia {
  id: number;
  url: string;
  mediaType: string;
  isCover: boolean;
}

export interface CampaignResponse {
  id: number;
  title: string;
  description: string | null;
  goalAmount?: number;
  targetAmount?: number;
  target?: number;
  raisedAmount?: number;
  currentRaised?: number;
  currentAmount?: number;
  raised?: number;
  status: CampaignStatus;
  priority?: CampaignPriority;
  categoryId?: number;
  categoryName?: string;
  startDate: string | null;
  endDate: string | null;
  acceptsMoney: boolean;
  acceptsGoods: boolean;
  rejectionReason: string | null;
  creatorId: number;
  creatorName: string;
  categories: Category[];
  media?: CampaignMedia[];
  coverImageUrl: string | null;
  isEditable: boolean;
  createdAt: string;
  dueDate?: string;
  donorsCount?: number;
  isFollowed?: boolean;
  coverUrl?: string;
  coverImage?: string;
  imageUrl?: string;
  updatedAt?: string;
  medias?: CampaignMediaResponse[];
  slug?: string;
  shortDescription?: string;
}

export interface CampaignMediaResponse {
  id: number;
  campaignId: number;
  mediaUrl?: string;
  url?: string;
  mediaType?: 'IMAGE' | 'VIDEO';
  type?: string;
  isCover?: boolean;
  updatedAt: string;
}

export interface CampaignQueryParams {
  status?: CampaignStatus;
  priority?: CampaignPriority;
  categoryId?: number | string | number[];
  userId?: number;
  keyword?: string;
  page?: number;
  size?: number;
  sort?: string;
}

export interface ApiResponse<T> {
  success: boolean;
  code?: number;
  message?: string;
  result: T;
  timestamp?: string;
  path?: string;
}

export interface PageResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  last: boolean;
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
