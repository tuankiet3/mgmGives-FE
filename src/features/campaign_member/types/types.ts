import type { Category } from '@/features/category';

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
}
