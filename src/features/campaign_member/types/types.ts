import type { Category } from '@/features/category';

export interface UnjoinRequestResponse {
  userId: number;
  userName: string;
  userAvatarUrl: string | null;
  requestedAt: string;
  activeTaskCount: number;
}

export interface JoinedCampaignResponse {
  campaignId: number;
  title: string;
  description: string;
  status: string;
  startDate: string;
  endDate: string;
  target: number;
  currentRaised?: number;
  donorsCount?: number;
  volunteersCount?: number;
  priority: string;
  role: string;
  joinedAt: string;
  coverImageUrl?: string | null;
  categories?: Category[];
  hasPendingUnjoinRequest?: boolean;
}
